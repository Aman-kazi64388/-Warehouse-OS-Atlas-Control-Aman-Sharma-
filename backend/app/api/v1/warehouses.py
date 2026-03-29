from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.warehouse import WarehouseCreate, WarehouseOut, WarehouseUpdate
from app.services.warehouse_service import WarehouseService

router = APIRouter(prefix="/warehouses", tags=["Warehouses"])


@router.get("", response_model=list[WarehouseOut])
def list_warehouses(
    current_user: User = Depends(require_permissions("warehouses:view")),
    db: Session = Depends(get_db),
):
    service = WarehouseService(db)
    return service.list_for_user(current_user)


@router.post("", response_model=WarehouseOut)
def create_warehouse(
    payload: WarehouseCreate,
    current_user: User = Depends(require_permissions("warehouses:manage")),
    db: Session = Depends(get_db),
):
    service = WarehouseService(db)
    return service.create(current_user, payload)


@router.put("/{warehouse_id}", response_model=WarehouseOut)
def update_warehouse(
    warehouse_id: int,
    payload: WarehouseUpdate,
    current_user: User = Depends(require_permissions("warehouses:manage")),
    db: Session = Depends(get_db),
):
    service = WarehouseService(db)
    return service.update(current_user, warehouse_id, payload)


@router.delete("/{warehouse_id}")
def delete_warehouse(
    warehouse_id: int,
    current_user: User = Depends(require_permissions("warehouses:manage")),
    db: Session = Depends(get_db),
):
    service = WarehouseService(db)
    service.delete(current_user, warehouse_id)
    return {"status": "deleted"}
