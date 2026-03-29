from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class LocationBase(BaseModel):
    warehouse_id: int
    name: str
    address: str
    city: str
    state: str
    country: str
    status: str = "Active"


class LocationCreate(LocationBase):
    pass


class LocationUpdate(BaseModel):
    warehouse_id: Optional[int] = None
    name: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    status: Optional[str] = None


class LocationOut(BaseModel):
    id: int
    warehouse_id: int
    warehouse_name: str
    name: str
    address: str
    city: str
    state: str
    country: str
    status: str
    created_date: datetime
