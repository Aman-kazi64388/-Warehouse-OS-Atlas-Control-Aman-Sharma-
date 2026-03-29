from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class TransferCreate(BaseModel):
    inventory_item_id: int
    to_location_id: int
    quantity: int = Field(..., gt=0)
    note: Optional[str] = None


class TransferUpdate(BaseModel):
    status: Optional[str] = None
    note: Optional[str] = None


class TransferOut(BaseModel):
    id: int
    transfer_number: str
    sku: str
    product_name: str
    category: str
    quantity: int
    status: str
    note: Optional[str]
    created_at: datetime
    created_by: str
    from_location_name: str
    from_warehouse_name: str
    to_location_name: str
    to_warehouse_name: str
