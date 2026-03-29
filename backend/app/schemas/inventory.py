from typing import Optional

from pydantic import BaseModel


class InventoryBase(BaseModel):
    sku: str
    product_name: str
    category: str
    quantity: int
    reorder_level: int
    location_id: int


class InventoryCreate(InventoryBase):
    pass


class InventoryUpdate(BaseModel):
    sku: Optional[str] = None
    product_name: Optional[str] = None
    category: Optional[str] = None
    quantity: Optional[int] = None
    reorder_level: Optional[int] = None
    location_id: Optional[int] = None


class InventoryOut(BaseModel):
    id: int
    sku: str
    product_name: str
    category: str
    quantity: int
    reorder_level: int
    location_id: int
    location_name: str
    warehouse_name: str
