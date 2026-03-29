from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.inventory import InventoryCreate, InventoryOut, InventoryUpdate
from app.services.inventory_service import InventoryService

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=list[InventoryOut])
def list_inventory(
    current_user: User = Depends(require_permissions("inventory:view")),
    db: Session = Depends(get_db),
):
    service = InventoryService(db)
    return service.list_for_user(current_user)


@router.post("", response_model=InventoryOut)
def create_inventory(
    payload: InventoryCreate,
    current_user: User = Depends(require_permissions("inventory:manage")),
    db: Session = Depends(get_db),
):
    service = InventoryService(db)
    return service.create(current_user, payload)


@router.put("/{item_id}", response_model=InventoryOut)
def update_inventory(
    item_id: int,
    payload: InventoryUpdate,
    current_user: User = Depends(require_permissions("inventory:manage")),
    db: Session = Depends(get_db),
):
    service = InventoryService(db)
    return service.update(current_user, item_id, payload)


@router.delete("/{item_id}")
def delete_inventory(
    item_id: int,
    current_user: User = Depends(require_permissions("inventory:manage")),
    db: Session = Depends(get_db),
):
    service = InventoryService(db)
    service.delete(current_user, item_id)
    return {"status": "deleted"}
