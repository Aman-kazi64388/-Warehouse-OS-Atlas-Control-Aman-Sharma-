from pydantic import BaseModel

from app.schemas.order import OrderOut


class SalesMetric(BaseModel):
    label: str
    value: float


class SalesResponse(BaseModel):
    metrics: list[SalesMetric]
    recent_sales: list[OrderOut]
