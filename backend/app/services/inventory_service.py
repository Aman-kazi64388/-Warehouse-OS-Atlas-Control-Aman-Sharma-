from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, normalize_role
from app.models.inventory import InventoryItem
from app.models.location import Location
from app.models.user import User
from app.schemas.inventory import InventoryCreate, InventoryOut, InventoryUpdate


class InventoryService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: User) -> list[InventoryOut]:
        query = self.db.query(InventoryItem).options(
            joinedload(InventoryItem.location).joinedload(Location.warehouse)
        )
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            if not warehouse_ids:
                return []
            query = query.join(Location).filter(Location.warehouse_id.in_(warehouse_ids))

        items = query.all()
        return [self._to_out(item) for item in items]

    def create(self, user: User, payload: InventoryCreate) -> InventoryOut:
        location = self._get_location_for_user(user, payload.location_id)
        item = InventoryItem(
            sku=payload.sku,
            product_name=payload.product_name,
            category=payload.category,
            quantity=payload.quantity,
            reorder_level=payload.reorder_level,
            location_id=payload.location_id,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        item.location = location
        return self._to_out(item)

    def update(self, user: User, item_id: int, payload: InventoryUpdate) -> InventoryOut:
        item = self._get_item_for_user(user, item_id)
        if payload.sku is not None:
            item.sku = payload.sku
        if payload.product_name is not None:
            item.product_name = payload.product_name
        if payload.category is not None:
            item.category = payload.category
        if payload.quantity is not None:
            item.quantity = payload.quantity
        if payload.reorder_level is not None:
            item.reorder_level = payload.reorder_level
        if payload.location_id is not None:
            location = self._get_location_for_user(user, payload.location_id)
            item.location_id = location.id
            item.location = location

        self.db.commit()
        self.db.refresh(item)
        return self._to_out(item)

    def delete(self, user: User, item_id: int) -> None:
        item = self._get_item_for_user(user, item_id)
        self.db.delete(item)
        self.db.commit()

    def _get_location_for_user(self, user: User, location_id: int) -> Location:
        query = (
            self.db.query(Location)
            .options(joinedload(Location.warehouse))
            .filter(Location.id == location_id)
        )
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.filter(Location.warehouse_id.in_(warehouse_ids))
        location = query.first()
        if not location:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Location not found",
            )
        return location

    def _get_item_for_user(self, user: User, item_id: int) -> InventoryItem:
        query = (
            self.db.query(InventoryItem)
            .options(joinedload(InventoryItem.location).joinedload(Location.warehouse))
            .filter(InventoryItem.id == item_id)
        )
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.join(Location).filter(Location.warehouse_id.in_(warehouse_ids))
        item = query.first()
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory item not found",
            )
        return item

    def _to_out(self, item: InventoryItem) -> InventoryOut:
        return InventoryOut(
            id=item.id,
            sku=item.sku,
            product_name=item.product_name,
            category=item.category,
            quantity=item.quantity,
            reorder_level=item.reorder_level,
            location_id=item.location_id,
            location_name=item.location.name,
            warehouse_name=item.location.warehouse.name,
        )
