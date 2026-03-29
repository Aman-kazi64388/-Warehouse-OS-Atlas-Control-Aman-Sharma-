from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.supplier import Supplier
from app.schemas.supplier import SupplierCreate, SupplierOut, SupplierUpdate


class SupplierService:
    def __init__(self, db: Session):
        self.db = db

    def list_suppliers(self) -> list[SupplierOut]:
        suppliers = self.db.query(Supplier).order_by(Supplier.name.asc()).all()
        return [self._to_out(supplier) for supplier in suppliers]

    def create_supplier(self, payload: SupplierCreate) -> SupplierOut:
        supplier = Supplier(**payload.model_dump())
        self.db.add(supplier)
        self.db.commit()
        self.db.refresh(supplier)
        return self._to_out(supplier)

    def update_supplier(self, supplier_id: int, payload: SupplierUpdate) -> SupplierOut:
        supplier = self._get_supplier(supplier_id)
        for field_name, value in payload.model_dump(exclude_unset=True).items():
            setattr(supplier, field_name, value)
        self.db.commit()
        self.db.refresh(supplier)
        return self._to_out(supplier)

    def delete_supplier(self, supplier_id: int) -> None:
        supplier = self._get_supplier(supplier_id)
        self.db.delete(supplier)
        self.db.commit()

    def _get_supplier(self, supplier_id: int) -> Supplier:
        supplier = self.db.query(Supplier).filter(Supplier.id == supplier_id).first()
        if not supplier:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Supplier not found",
            )
        return supplier

    def _to_out(self, supplier: Supplier) -> SupplierOut:
        return SupplierOut(
            id=supplier.id,
            name=supplier.name,
            contact_person=supplier.contact_person,
            email=supplier.email,
            phone=supplier.phone,
            city=supplier.city,
            country=supplier.country,
            status=supplier.status,
            created_date=supplier.created_date,
        )
