from typing import Optional

from pydantic import BaseModel


class WarehouseBase(BaseModel):
    name: str
    code: str
    city: str


class WarehouseCreate(WarehouseBase):
    pass


class WarehouseUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    city: Optional[str] = None


class WarehouseOut(WarehouseBase):
    id: int
    total_locations: int
