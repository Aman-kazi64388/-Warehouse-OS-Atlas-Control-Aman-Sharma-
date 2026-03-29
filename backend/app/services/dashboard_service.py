from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, normalize_role
from app.models.inventory import InventoryItem
from app.models.location import Location
from app.models.user import User
from app.models.warehouse import Warehouse
from app.schemas.dashboard import (
    ActivityItem,
    CategorySummary,
    DashboardMetric,
    DashboardResponse,
    InventorySummary,
    LocationLoad,
    TopProduct,
    WarehouseSummary,
)


class DashboardService:
    def __init__(self, db: Session):
        self.db = db

    def get_dashboard(self, user: User) -> DashboardResponse:
        warehouse_query = self.db.query(Warehouse).options(joinedload(Warehouse.locations))
        if normalize_role(user.role) == ROLE_ADMIN:
            warehouses = warehouse_query.all()
        else:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            warehouses = warehouse_query.filter(Warehouse.id.in_(warehouse_ids)).all() if warehouse_ids else []

        inventory_items = []
        warehouse_ids = [warehouse.id for warehouse in warehouses]
        if warehouse_ids:
            inventory_items = (
                self.db.query(InventoryItem)
                .options(joinedload(InventoryItem.location).joinedload(Location.warehouse))
                .join(Location)
                .filter(Location.warehouse_id.in_(warehouse_ids))
                .all()
            )

        total_stock = sum(item.quantity for item in inventory_items)
        low_stock = [item for item in inventory_items if item.quantity <= item.reorder_level]

        category_map: dict[str, dict[str, int]] = {}
        location_map: dict[tuple[str, str], int] = {}

        for item in inventory_items:
            category = item.category
            category_stats = category_map.setdefault(category, {"items": 0, "units": 0})
            category_stats["items"] += 1
            category_stats["units"] += item.quantity

            location_key = (item.location.warehouse.name, item.location.name)
            location_map[location_key] = location_map.get(location_key, 0) + 1

        top_products = sorted(inventory_items, key=lambda i: i.quantity, reverse=True)[:5]

        recent_activity = []
        if low_stock:
            for item in low_stock[:3]:
                recent_activity.append(
                    ActivityItem(
                        title=f"Low stock alert: {item.product_name}",
                        detail=f"{item.sku} at {item.location.warehouse.name} has {item.quantity} units",
                    )
                )
        if top_products:
            for item in top_products[:2]:
                recent_activity.append(
                    ActivityItem(
                        title=f"Top stock level: {item.product_name}",
                        detail=f"{item.sku} holds {item.quantity} units in {item.location.name}",
                    )
                )

        return DashboardResponse(
            metrics=[
                DashboardMetric(label="Assigned Warehouses", value=len(warehouses)),
                DashboardMetric(label="Storage Locations", value=sum(len(w.locations) for w in warehouses)),
                DashboardMetric(label="Inventory Units", value=total_stock),
                DashboardMetric(label="Low Stock Alerts", value=len(low_stock)),
            ],
            warehouses=[
                WarehouseSummary(
                    id=warehouse.id,
                    name=warehouse.name,
                    code=warehouse.code,
                    city=warehouse.city,
                    total_locations=len(warehouse.locations),
                )
                for warehouse in warehouses
            ],
            low_stock_items=[
                InventorySummary(
                    sku=item.sku,
                    product_name=item.product_name,
                    category=item.category,
                    quantity=item.quantity,
                    warehouse_name=item.location.warehouse.name,
                    location_name=item.location.name,
                )
                for item in low_stock
            ],
            categories=[
                CategorySummary(
                    name=category,
                    total_items=stats["items"],
                    total_units=stats["units"],
                )
                for category, stats in sorted(category_map.items())
            ],
            top_products=[
                TopProduct(
                    sku=item.sku,
                    product_name=item.product_name,
                    quantity=item.quantity,
                    warehouse_name=item.location.warehouse.name,
                    location_name=item.location.name,
                )
                for item in top_products
            ],
            location_load=[
                LocationLoad(
                    warehouse_name=warehouse_name,
                    location_name=location_name,
                    item_count=count,
                )
                for (warehouse_name, location_name), count in sorted(
                    location_map.items(), key=lambda pair: pair[1], reverse=True
                )
            ],
            recent_activity=recent_activity,
        )
