from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    warehouse_id: Mapped[int] = mapped_column(ForeignKey("warehouses.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    aisle: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    rack: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    country: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="Active")
    created_date: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    warehouse = relationship("Warehouse", back_populates="locations")
    inventory_items = relationship(
        "InventoryItem",
        back_populates="location",
        cascade="all, delete-orphan",
    )
