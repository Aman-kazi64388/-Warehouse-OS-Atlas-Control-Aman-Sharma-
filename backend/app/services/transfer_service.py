from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, ROLE_MANAGER, normalize_role
from app.models.inventory import InventoryItem
from app.models.location import Location
from app.models.transfer import Transfer
from app.models.user import User
from app.schemas.transfer import TransferCreate, TransferOut, TransferUpdate


class TransferService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: User) -> list[TransferOut]:
        query = self._base_query()
        role = normalize_role(user.role)
        if role == ROLE_ADMIN:
            transfers = query.all()
            return [self._to_out(transfer) for transfer in transfers]

        if role == ROLE_MANAGER:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            if not warehouse_ids:
                return []
            query = query.join(Location, Transfer.from_location_id == Location.id).filter(
                Location.warehouse_id.in_(warehouse_ids)
            )
            transfers = query.all()
            return [self._to_out(transfer) for transfer in transfers]

        transfers = query.filter(Transfer.created_by_id == user.id).all()
        return [self._to_out(transfer) for transfer in transfers]

    def create(self, user: User, payload: TransferCreate) -> TransferOut:
        source_item = self._get_inventory_for_user(user, payload.inventory_item_id)
        if source_item.quantity < payload.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Not enough stock for {source_item.product_name}",
            )

        destination = self._get_location_for_user(user, payload.to_location_id)
        if destination.id == source_item.location_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Destination location must be different from the source",
            )

        destination_item = (
            self.db.query(InventoryItem)
            .filter(
                InventoryItem.location_id == destination.id,
                InventoryItem.sku == source_item.sku,
            )
            .first()
        )

        if destination_item:
            destination_item.quantity += payload.quantity
        else:
            destination_item = InventoryItem(
                sku=source_item.sku,
                product_name=source_item.product_name,
                category=source_item.category,
                quantity=payload.quantity,
                reorder_level=source_item.reorder_level,
                location_id=destination.id,
            )
            self.db.add(destination_item)

        source_item.quantity -= payload.quantity
        status_value = "completed" if normalize_role(user.role) == ROLE_ADMIN else "pending"

        next_index = (self.db.query(func.max(Transfer.id)).scalar() or 0) + 1
        transfer = Transfer(
            transfer_number=f"TRF-{next_index:04d}",
            inventory_item=source_item,
            destination_inventory=destination_item,
            from_location_id=source_item.location_id,
            to_location_id=destination.id,
            quantity=payload.quantity,
            status=status_value,
            note=payload.note,
            created_by_id=user.id,
            created_at=datetime.utcnow(),
        )
        self.db.add(transfer)
        self.db.commit()
        self.db.refresh(transfer)
        return self._to_out(transfer)

    def update(self, user: User, transfer_id: int, payload: TransferUpdate) -> TransferOut:
        transfer = self._get_for_manage(user, transfer_id)
        previous_status = transfer.status

        if payload.status:
            transfer.status = payload.status
        if payload.note is not None:
            transfer.note = payload.note

        if previous_status != "cancelled" and transfer.status == "cancelled":
            self._reverse_transfer(transfer)

        self.db.commit()
        self.db.refresh(transfer)
        return self._to_out(transfer)

    def delete(self, user: User, transfer_id: int) -> None:
        transfer = self._get_for_manage(user, transfer_id)
        if transfer.status != "cancelled":
            self._reverse_transfer(transfer)
        self.db.delete(transfer)
        self.db.commit()

    def _reverse_transfer(self, transfer: Transfer) -> None:
        source_item = self.db.query(InventoryItem).filter(InventoryItem.id == transfer.inventory_item_id).first()
        destination_item = None
        if transfer.destination_inventory_id:
            destination_item = (
                self.db.query(InventoryItem)
                .filter(InventoryItem.id == transfer.destination_inventory_id)
                .first()
            )
        if not destination_item:
            destination_item = (
                self.db.query(InventoryItem)
                .filter(
                    InventoryItem.location_id == transfer.to_location_id,
                    InventoryItem.sku == transfer.inventory_item.sku,
                )
                .first()
            )

        if source_item:
            source_item.quantity += transfer.quantity
        if destination_item:
            destination_item.quantity = max(0, destination_item.quantity - transfer.quantity)
            if destination_item.quantity == 0:
                self.db.delete(destination_item)

    def _get_for_manage(self, user: User, transfer_id: int) -> Transfer:
        role = normalize_role(user.role)
        query = self._base_query().filter(Transfer.id == transfer_id)
        if role == ROLE_ADMIN:
            transfer = query.first()
        elif role == ROLE_MANAGER:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.join(Location, Transfer.from_location_id == Location.id).filter(
                Location.warehouse_id.in_(warehouse_ids)
            )
            transfer = query.first()
        else:
            transfer = query.filter(Transfer.created_by_id == user.id).first()

        if not transfer:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transfer not found")
        if role not in (ROLE_ADMIN, ROLE_MANAGER):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot manage this transfer")
        return transfer

    def _get_inventory_for_user(self, user: User, item_id: int) -> InventoryItem:
        query = (
            self.db.query(InventoryItem)
            .options(joinedload(InventoryItem.location).joinedload(Location.warehouse))
            .filter(InventoryItem.id == item_id)
        )
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.join(Location).filter(Location.warehouse_id.in_(warehouse_ids))
        inventory = query.first()
        if not inventory:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
        return inventory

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
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
        return location

    def _base_query(self):
        return (
            self.db.query(Transfer)
            .options(
                joinedload(Transfer.inventory_item)
                .joinedload(InventoryItem.location)
                .joinedload(Location.warehouse),
                joinedload(Transfer.destination_inventory)
                .joinedload(InventoryItem.location)
                .joinedload(Location.warehouse),
                joinedload(Transfer.from_location).joinedload(Location.warehouse),
                joinedload(Transfer.to_location).joinedload(Location.warehouse),
                joinedload(Transfer.created_by),
            )
            .order_by(Transfer.created_at.desc())
        )

    def _to_out(self, transfer: Transfer) -> TransferOut:
        source_location = transfer.from_location or transfer.inventory_item.location
        destination_location = transfer.to_location or (
            transfer.destination_inventory.location if transfer.destination_inventory else None
        )
        return TransferOut(
            id=transfer.id,
            transfer_number=transfer.transfer_number,
            sku=transfer.inventory_item.sku,
            product_name=transfer.inventory_item.product_name,
            category=transfer.inventory_item.category,
            quantity=transfer.quantity,
            status=transfer.status,
            note=transfer.note,
            created_at=transfer.created_at,
            created_by=transfer.created_by.full_name if transfer.created_by else "Unknown",
            from_location_name=source_location.name if source_location else "Unknown",
            from_warehouse_name=source_location.warehouse.name if source_location and source_location.warehouse else "Unknown",
            to_location_name=destination_location.name if destination_location else "Unknown",
            to_warehouse_name=destination_location.warehouse.name if destination_location and destination_location.warehouse else "Unknown",
        )
