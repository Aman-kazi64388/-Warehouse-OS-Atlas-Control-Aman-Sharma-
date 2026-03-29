from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.order import OrderCreate, OrderOut, OrderUpdate
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("", response_model=list[OrderOut])
def list_orders(
    current_user: User = Depends(require_permissions("orders:view")),
    db: Session = Depends(get_db),
):
    service = OrderService(db)
    return service.list_for_user(current_user)


@router.post("", response_model=OrderOut)
def create_order(
    payload: OrderCreate,
    current_user: User = Depends(require_permissions("orders:create")),
    db: Session = Depends(get_db),
):
    service = OrderService(db)
    return service.create(current_user, payload)


@router.put("/{order_id}", response_model=OrderOut)
def update_order(
    order_id: int,
    payload: OrderUpdate,
    current_user: User = Depends(require_permissions("orders:manage")),
    db: Session = Depends(get_db),
):
    service = OrderService(db)
    return service.update(current_user, order_id, payload)


@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    current_user: User = Depends(require_permissions("orders:manage")),
    db: Session = Depends(get_db),
):
    service = OrderService(db)
    service.delete(current_user, order_id)
    return {"status": "ok"}
