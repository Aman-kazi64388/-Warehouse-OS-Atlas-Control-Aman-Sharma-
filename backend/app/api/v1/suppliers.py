from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.supplier import SupplierCreate, SupplierOut, SupplierUpdate
from app.services.supplier_service import SupplierService

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.get("", response_model=list[SupplierOut])
def list_suppliers(
    current_user: User = Depends(require_permissions("suppliers:view")),
    db: Session = Depends(get_db),
):
    _ = current_user
    service = SupplierService(db)
    return service.list_suppliers()


@router.post("", response_model=SupplierOut, status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierCreate,
    current_user: User = Depends(require_permissions("suppliers:manage")),
    db: Session = Depends(get_db),
):
    _ = current_user
    service = SupplierService(db)
    return service.create_supplier(payload)


@router.put("/{supplier_id}", response_model=SupplierOut)
def update_supplier(
    supplier_id: int,
    payload: SupplierUpdate,
    current_user: User = Depends(require_permissions("suppliers:manage")),
    db: Session = Depends(get_db),
):
    _ = current_user
    service = SupplierService(db)
    return service.update_supplier(supplier_id, payload)


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    current_user: User = Depends(require_permissions("suppliers:manage")),
    db: Session = Depends(get_db),
):
    _ = current_user
    service = SupplierService(db)
    service.delete_supplier(supplier_id)
    return {"status": "deleted"}
