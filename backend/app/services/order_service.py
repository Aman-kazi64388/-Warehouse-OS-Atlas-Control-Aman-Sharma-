from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, ROLE_MANAGER, normalize_role
from app.models.inventory import InventoryItem
from app.models.location import Location
from app.models.order import Order, OrderItem
from app.models.user import User
from app.models.warehouse import Warehouse
from app.schemas.order import OrderCreate, OrderOut, OrderUpdate


class OrderService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: User) -> list[OrderOut]:
        query = self._base_query()
        role = normalize_role(user.role)
        if role == ROLE_ADMIN:
            orders = query.all()
            return [self._to_out(order) for order in orders]

        if role == ROLE_MANAGER:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            if warehouse_ids:
                query = query.filter(Order.warehouse_id.in_(warehouse_ids))
            else:
                return []
            orders = query.all()
            return [self._to_out(order) for order in orders]

        orders = query.filter(Order.created_by_id == user.id).all()
        return [self._to_out(order) for order in orders]

    def create(self, user: User, payload: OrderCreate) -> OrderOut:
        if not payload.items:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order items are required")

        items, warehouse = self._build_items(user, payload.items)
        total_amount = sum(item.quantity * item.unit_price for item in items)

        next_index = (self.db.query(func.max(Order.id)).scalar() or 0) + 1
        order = Order(
            order_number=f"ORD-{next_index:04d}",
            customer_name=payload.customer_name,
            payment_method=payload.payment_method,
            status="pending",
            total_amount=total_amount,
            created_by_id=user.id,
            warehouse_id=warehouse.id,
            created_at=datetime.utcnow(),
        )
        order.items = items

        for item in items:
            inventory = item.inventory_item
            inventory.quantity -= item.quantity

        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)
        return self._to_out(order)

    def update(self, user: User, order_id: int, payload: OrderUpdate) -> OrderOut:
        order = self._get_for_manage(user, order_id)
        previous_status = order.status

        if payload.status:
            order.status = payload.status
        if payload.payment_method:
            order.payment_method = payload.payment_method

        if previous_status != "cancelled" and order.status == "cancelled":
            self._restore_inventory(order)

        self.db.commit()
        self.db.refresh(order)
        return self._to_out(order)

    def delete(self, user: User, order_id: int) -> None:
        order = self._get_for_manage(user, order_id)
        if order.status != "cancelled":
            self._restore_inventory(order)
        self.db.delete(order)
        self.db.commit()

    def _build_items(self, user: User, items_payload) -> tuple[list[OrderItem], Warehouse]:
        items: list[OrderItem] = []
        warehouse: Warehouse | None = None
        for payload in items_payload:
            inventory = self._get_inventory_for_user(user, payload.inventory_item_id)
            if inventory.quantity < payload.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Not enough stock for {inventory.product_name}",
                )
            item_warehouse = inventory.location.warehouse
            if warehouse is None:
                warehouse = item_warehouse
            elif warehouse.id != item_warehouse.id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="All order items must be from the same warehouse",
                )
            items.append(
                OrderItem(
                    inventory_item_id=inventory.id,
                    quantity=payload.quantity,
                    unit_price=payload.unit_price,
                    inventory_item=inventory,
                )
            )

        if not warehouse:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unable to resolve warehouse")
        return items, warehouse

    def _restore_inventory(self, order: Order) -> None:
        for item in order.items:
            inventory = self.db.query(InventoryItem).filter(InventoryItem.id == item.inventory_item_id).first()
            if inventory:
                inventory.quantity += item.quantity

    def _base_query(self):
        return (
            self.db.query(Order)
            .options(
                joinedload(Order.items)
                .joinedload(OrderItem.inventory_item)
                .joinedload(InventoryItem.location)
                .joinedload(Location.warehouse),
                joinedload(Order.created_by),
                joinedload(Order.warehouse),
            )
            .order_by(Order.created_at.desc())
        )

    def _get_for_manage(self, user: User, order_id: int) -> Order:
        role = normalize_role(user.role)
        query = self._base_query().filter(Order.id == order_id)
        if role == ROLE_ADMIN:
            order = query.first()
        elif role == ROLE_MANAGER:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.filter(Order.warehouse_id.in_(warehouse_ids))
            order = query.first()
        else:
            order = query.filter(Order.created_by_id == user.id).first()

        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        if role not in (ROLE_ADMIN, ROLE_MANAGER):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot manage this order")
        return order

    def _get_inventory_for_user(self, user: User, item_id: int) -> InventoryItem:
        query = (
            self.db.query(InventoryItem)
            .options(joinedload(InventoryItem.location).joinedload(Location.warehouse))
            .filter(InventoryItem.id == item_id)
        )
        role = normalize_role(user.role)
        if role != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.join(Location).filter(Location.warehouse_id.in_(warehouse_ids))
        inventory = query.first()
        if not inventory:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
        return inventory

    def _to_out(self, order: Order) -> OrderOut:
        return OrderOut(
            id=order.id,
            order_number=order.order_number,
            customer_name=order.customer_name,
            payment_method=order.payment_method,
            status=order.status,
            total_amount=order.total_amount,
            created_at=order.created_at,
            created_by=order.created_by.full_name if order.created_by else "Unknown",
            warehouse_name=order.warehouse.name if order.warehouse else "Unknown",
            items=[
                {
                    "id": item.id,
                    "inventory_item_id": item.inventory_item_id,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "sku": item.inventory_item.sku,
                    "product_name": item.inventory_item.product_name,
                    "category": item.inventory_item.category,
                }
                for item in order.items
            ],
        )
