from sqlalchemy.orm import Session

from app.models.order import Order
from app.schemas.sales import SalesMetric, SalesResponse
from app.services.order_service import OrderService


class SalesService:
    def __init__(self, db: Session):
        self.db = db

    def get_sales(self) -> SalesResponse:
        orders = (
            self.db.query(Order)
            .filter(Order.status == "completed")
            .order_by(Order.created_at.desc())
            .all()
        )
        revenue = sum(order.total_amount for order in orders)
        sales_count = len(orders)
        avg_order = revenue / sales_count if sales_count else 0
        units = sum(item.quantity for order in orders for item in order.items)

        metrics = [
            SalesMetric(label="Total Revenue", value=round(revenue, 2)),
            SalesMetric(label="Sales Count", value=sales_count),
            SalesMetric(label="Avg Order Value", value=round(avg_order, 2)),
            SalesMetric(label="Units Sold", value=units),
        ]

        recent = OrderService(self.db)._base_query().filter(Order.status == "completed").limit(10).all()
        return SalesResponse(metrics=metrics, recent_sales=[OrderService(self.db)._to_out(order) for order in recent])
