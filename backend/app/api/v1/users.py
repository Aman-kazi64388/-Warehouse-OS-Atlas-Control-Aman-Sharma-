from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.user_admin import UserCreate, UserOut, UserUpdate
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("", response_model=list[UserOut])
def list_users(
    current_user: User = Depends(require_permissions("users:view")),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.list_users()


@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    current_user: User = Depends(require_permissions("users:view")),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.get_user(user_id)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    current_user: User = Depends(require_permissions("users:create")),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.create_user(current_user, payload)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    current_user: User = Depends(require_permissions("users:update")),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.update_user(current_user, user_id, payload)


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    current_user: User = Depends(require_permissions("users:delete")),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    service.delete_user(current_user, user_id)
    return {"status": "deleted"}
