from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class OrderItemBase(BaseModel):
    inventory_item_id: int
    quantity: int = Field(..., gt=0)
    unit_price: float = Field(..., ge=0)


class OrderItemCreate(OrderItemBase):
    pass


class OrderItemOut(OrderItemBase):
    id: int
    sku: str
    product_name: str
    category: str


class OrderCreate(BaseModel):
    customer_name: str
    payment_method: str
    items: list[OrderItemCreate]


class OrderUpdate(BaseModel):
    status: Optional[str] = None
    payment_method: Optional[str] = None


class OrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    payment_method: str
    status: str
    total_amount: float
    created_at: datetime
    created_by: str
    warehouse_name: str
    items: list[OrderItemOut]
