from pydantic import BaseModel


class DashboardMetric(BaseModel):
    label: str
    value: int


class WarehouseSummary(BaseModel):
    id: int
    name: str
    code: str
    city: str
    total_locations: int


class InventorySummary(BaseModel):
    sku: str
    product_name: str
    category: str
    quantity: int
    warehouse_name: str
    location_name: str


class CategorySummary(BaseModel):
    name: str
    total_items: int
    total_units: int


class TopProduct(BaseModel):
    sku: str
    product_name: str
    quantity: int
    warehouse_name: str
    location_name: str


class LocationLoad(BaseModel):
    warehouse_name: str
    location_name: str
    item_count: int


class ActivityItem(BaseModel):
    title: str
    detail: str


class DashboardResponse(BaseModel):
    metrics: list[DashboardMetric]
    warehouses: list[WarehouseSummary]
    low_stock_items: list[InventorySummary]
    categories: list[CategorySummary]
    top_products: list[TopProduct]
    location_load: list[LocationLoad]
    recent_activity: list[ActivityItem]
