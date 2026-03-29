from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Warehouse(Base):
    __tablename__ = "warehouses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)

    locations = relationship("Location", back_populates="warehouse", cascade="all, delete-orphan")
    users = relationship(
        "User",
        secondary="user_warehouse_access",
        back_populates="warehouses",
    )
