from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.rbac import ROLE_USER, normalize_role, permissions_for_role
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user import User
from app.models.warehouse import Warehouse
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthenticatedUser, TokenResponse


class AuthService:
    def __init__(self, db: Session, user_repository: UserRepository):
        self.db = db
        self.user_repository = user_repository

    def login(self, email: str, password: str) -> tuple[TokenResponse, AuthenticatedUser]:
        user = self.user_repository.get_by_email(email.strip().lower())
        if not user or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive",
            )

        token = create_access_token(str(user.id))
        return (TokenResponse(access_token=token), self._to_authenticated_user(user))

    def register(
        self, full_name: str, email: str, password: str, role: Optional[str] = None
    ) -> tuple[TokenResponse, AuthenticatedUser]:
        normalized_email = email.strip().lower()
        if self.user_repository.get_by_email(normalized_email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is already registered",
            )

        warehouses = self.db.query(Warehouse).all()
        new_user = User(
            full_name=full_name,
            email=normalized_email,
            password_hash=get_password_hash(password),
            role=ROLE_USER,
            warehouses=warehouses,
        )
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)

        token = create_access_token(str(new_user.id))
        return (TokenResponse(access_token=token), self._to_authenticated_user(new_user))

    def _to_authenticated_user(self, user: User) -> AuthenticatedUser:
        normalized_role = normalize_role(user.role)
        return AuthenticatedUser(
            id=user.id,
            full_name=user.full_name,
            email=user.email,
            role=normalized_role,
            permissions=permissions_for_role(normalized_role),
            assigned_warehouses=[warehouse.name for warehouse in user.warehouses],
            avatar_url=f"https://i.pravatar.cc/100?img={(user.id % 70) + 1}",
        )
