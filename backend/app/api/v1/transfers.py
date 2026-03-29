from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.transfer import TransferCreate, TransferOut, TransferUpdate
from app.services.transfer_service import TransferService

router = APIRouter(prefix="/transfers", tags=["Transfers"])


@router.get("", response_model=list[TransferOut])
def list_transfers(
    current_user: User = Depends(require_permissions("transfers:view")),
    db: Session = Depends(get_db),
):
    service = TransferService(db)
    return service.list_for_user(current_user)


@router.post("", response_model=TransferOut, status_code=status.HTTP_201_CREATED)
def create_transfer(
    payload: TransferCreate,
    current_user: User = Depends(require_permissions("transfers:manage")),
    db: Session = Depends(get_db),
):
    service = TransferService(db)
    return service.create(current_user, payload)


@router.put("/{transfer_id}", response_model=TransferOut)
def update_transfer(
    transfer_id: int,
    payload: TransferUpdate,
    current_user: User = Depends(require_permissions("transfers:manage")),
    db: Session = Depends(get_db),
):
    service = TransferService(db)
    return service.update(current_user, transfer_id, payload)


@router.delete("/{transfer_id}")
def delete_transfer(
    transfer_id: int,
    current_user: User = Depends(require_permissions("transfers:manage")),
    db: Session = Depends(get_db),
):
    service = TransferService(db)
    service.delete(current_user, transfer_id)
    return {"status": "deleted"}
