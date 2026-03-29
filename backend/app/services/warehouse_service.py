from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, normalize_role
from app.models.user import User, UserWarehouseAccess
from app.models.warehouse import Warehouse
from app.schemas.warehouse import WarehouseCreate, WarehouseOut, WarehouseUpdate


class WarehouseService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: User) -> list[WarehouseOut]:
        query = self.db.query(Warehouse).options(joinedload(Warehouse.locations))
        if normalize_role(user.role) != ROLE_ADMIN:
            query = (
                query.join(UserWarehouseAccess)
                .filter(UserWarehouseAccess.user_id == user.id)
                .distinct()
            )

        warehouses = query.all()
        return [
            WarehouseOut(
                id=warehouse.id,
                name=warehouse.name,
                code=warehouse.code,
                city=warehouse.city,
                total_locations=len(warehouse.locations),
            )
            for warehouse in warehouses
        ]

    def create(self, user: User, payload: WarehouseCreate) -> WarehouseOut:
        warehouse = Warehouse(name=payload.name, code=payload.code, city=payload.city)
        self.db.add(warehouse)
        if normalize_role(user.role) != ROLE_ADMIN:
            user.warehouses.append(warehouse)
        self.db.commit()
        self.db.refresh(warehouse)
        return WarehouseOut(
            id=warehouse.id,
            name=warehouse.name,
            code=warehouse.code,
            city=warehouse.city,
            total_locations=len(warehouse.locations),
        )

    def update(self, user: User, warehouse_id: int, payload: WarehouseUpdate) -> WarehouseOut:
        warehouse = self._get_warehouse_for_user(user, warehouse_id)
        if payload.name is not None:
            warehouse.name = payload.name
        if payload.code is not None:
            warehouse.code = payload.code
        if payload.city is not None:
            warehouse.city = payload.city

        self.db.commit()
        self.db.refresh(warehouse)
        return WarehouseOut(
            id=warehouse.id,
            name=warehouse.name,
            code=warehouse.code,
            city=warehouse.city,
            total_locations=len(warehouse.locations),
        )

    def delete(self, user: User, warehouse_id: int) -> None:
        warehouse = self._get_warehouse_for_user(user, warehouse_id)
        self.db.delete(warehouse)
        self.db.commit()

    def _get_warehouse_for_user(self, user: User, warehouse_id: int) -> Warehouse:
        query = self.db.query(Warehouse).filter(Warehouse.id == warehouse_id)
        if normalize_role(user.role) != ROLE_ADMIN:
            query = query.join(UserWarehouseAccess).filter(UserWarehouseAccess.user_id == user.id)

        warehouse = query.first()
        if not warehouse:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Warehouse not found",
            )
        return warehouse
