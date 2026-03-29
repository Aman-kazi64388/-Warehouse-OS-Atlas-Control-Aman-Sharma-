from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, can_assign_role, normalize_role, permissions_for_role
from app.core.security import get_password_hash
from app.models.user import User
from app.models.warehouse import Warehouse
from app.schemas.user_admin import UserCreate, UserOut, UserUpdate


class UserService:
    def __init__(self, db: Session):
        self.db = db

    def list_users(self) -> list[UserOut]:
        users = self.db.query(User).options(joinedload(User.warehouses)).all()
        return [self._to_out(user) for user in users]

    def get_user(self, user_id: int) -> UserOut:
        user = self._get_user(user_id)
        return self._to_out(user)

    def create_user(self, actor: User, payload: UserCreate) -> UserOut:
        normalized_email = payload.email.strip().lower()
        if self.db.query(User).filter(User.email == normalized_email).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is already registered",
            )

        role = normalize_role(payload.role)
        self._ensure_assignable_role(actor, role)

        warehouses = self._resolve_warehouses(role, payload.assigned_warehouse_ids)
        user = User(
            full_name=payload.full_name,
            email=normalized_email,
            password_hash=get_password_hash(payload.password),
            role=role,
            is_active=payload.is_active,
            warehouses=warehouses,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return self._to_out(user)

    def update_user(self, actor: User, user_id: int, payload: UserUpdate) -> UserOut:
        user = self._get_user(user_id)
        self._ensure_target_editable(actor, user)

        updates = payload.model_dump(exclude_unset=True)
        if "email" in updates:
            normalized_email = updates["email"].strip().lower()
            existing_user = self.db.query(User).filter(User.email == normalized_email, User.id != user_id).first()
            if existing_user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email is already registered",
                )
            updates["email"] = normalized_email

        if "role" in updates:
            role = normalize_role(updates["role"])
            self._ensure_assignable_role(actor, role)
            if actor.id == user.id and role != normalize_role(actor.role):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You cannot change your own role",
                )
            user.role = role

        if "full_name" in updates:
            user.full_name = updates["full_name"]
        if "email" in updates:
            user.email = updates["email"]
        if "password" in updates and updates["password"]:
            user.password_hash = get_password_hash(updates["password"])
        if "is_active" in updates:
            if actor.id == user.id and not updates["is_active"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You cannot deactivate your own account",
                )
            user.is_active = updates["is_active"]
        if "assigned_warehouse_ids" in updates:
            role = normalize_role(user.role)
            user.warehouses = self._resolve_warehouses(role, updates["assigned_warehouse_ids"])

        self.db.commit()
        self.db.refresh(user)
        return self._to_out(user)

    def delete_user(self, actor: User, user_id: int) -> None:
        user = self._get_user(user_id)
        self._ensure_target_editable(actor, user)
        if actor.id == user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot delete your own account",
            )
        self.db.delete(user)
        self.db.commit()

    def _to_out(self, user: User) -> UserOut:
        normalized_role = normalize_role(user.role)
        return UserOut(
            id=user.id,
            full_name=user.full_name,
            email=user.email,
            role=normalized_role,
            is_active=user.is_active,
            permissions=permissions_for_role(normalized_role),
            assigned_warehouses=[warehouse.name for warehouse in user.warehouses],
            assigned_warehouse_ids=[warehouse.id for warehouse in user.warehouses],
            avatar_url=f"https://i.pravatar.cc/100?img={(user.id % 70) + 1}",
        )

    def _get_user(self, user_id: int) -> User:
        user = self.db.query(User).options(joinedload(User.warehouses)).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        return user

    def _resolve_warehouses(self, role: str, warehouse_ids: list[int] | None) -> list[Warehouse]:
        if normalize_role(role) == ROLE_ADMIN:
            return self.db.query(Warehouse).all()

        selected_ids = warehouse_ids or []
        if not selected_ids:
            return self.db.query(Warehouse).all()

        warehouses = self.db.query(Warehouse).filter(Warehouse.id.in_(selected_ids)).all()
        if len(warehouses) != len(set(selected_ids)):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more assigned warehouses were not found",
            )
        return warehouses

    def _ensure_assignable_role(self, actor: User, role: str) -> None:
        if not can_assign_role(actor, role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot assign that role",
            )

    def _ensure_target_editable(self, actor: User, user: User) -> None:
        if normalize_role(actor.role) != ROLE_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin access required",
            )
