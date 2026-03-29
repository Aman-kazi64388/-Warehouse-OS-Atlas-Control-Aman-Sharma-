from typing import Optional

from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    full_name: str
    email: str
    password: str
    role: Optional[str] = None
    assigned_warehouse_ids: list[int] = Field(default_factory=list)
    is_active: bool = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None
    assigned_warehouse_ids: Optional[list[int]] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    permissions: list[str]
    assigned_warehouses: list[str]
    assigned_warehouse_ids: list[int]
    avatar_url: str
