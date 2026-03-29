from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.rbac import ROLE_ADMIN, normalize_role
from app.models.location import Location
from app.models.user import User, UserWarehouseAccess
from app.models.warehouse import Warehouse
from app.schemas.location import LocationCreate, LocationOut, LocationUpdate


class LocationService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: User) -> list[LocationOut]:
        query = self.db.query(Location).options(joinedload(Location.warehouse))
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            if not warehouse_ids:
                return []
            query = query.filter(Location.warehouse_id.in_(warehouse_ids))

        locations = query.all()
        return [self._to_out(location) for location in locations]

    def create(self, user: User, payload: LocationCreate) -> LocationOut:
        warehouse = self._get_warehouse_for_user(user, payload.warehouse_id)
        location = Location(
            warehouse_id=payload.warehouse_id,
            name=payload.name,
            aisle="GEN",
            rack="GEN",
            address=payload.address,
            city=payload.city,
            state=payload.state,
            country=payload.country,
            status=payload.status,
        )
        self.db.add(location)
        self.db.commit()
        self.db.refresh(location)
        location.warehouse = warehouse
        return self._to_out(location)

    def update(self, user: User, location_id: int, payload: LocationUpdate) -> LocationOut:
        location = self._get_location_for_user(user, location_id)
        if payload.warehouse_id is not None:
            warehouse = self._get_warehouse_for_user(user, payload.warehouse_id)
            location.warehouse_id = warehouse.id
            location.warehouse = warehouse
        if payload.name is not None:
            location.name = payload.name
        if payload.address is not None:
            location.address = payload.address
        if payload.city is not None:
            location.city = payload.city
        if payload.state is not None:
            location.state = payload.state
        if payload.country is not None:
            location.country = payload.country
        if payload.status is not None:
            location.status = payload.status

        self.db.commit()
        self.db.refresh(location)
        return self._to_out(location)

    def delete(self, user: User, location_id: int) -> None:
        location = self._get_location_for_user(user, location_id)
        self.db.delete(location)
        self.db.commit()

    def _get_warehouse_for_user(self, user: User, warehouse_id: int) -> Warehouse:
        query = self.db.query(Warehouse).filter(Warehouse.id == warehouse_id)
        if normalize_role(user.role) != ROLE_ADMIN:
            query = query.join(UserWarehouseAccess).filter(UserWarehouseAccess.user_id == user.id)
        warehouse = query.first()
        if not warehouse:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Warehouse not found",
            )
        return warehouse

    def _get_location_for_user(self, user: User, location_id: int) -> Location:
        query = (
            self.db.query(Location)
            .options(joinedload(Location.warehouse))
            .filter(Location.id == location_id)
        )
        if normalize_role(user.role) != ROLE_ADMIN:
            warehouse_ids = [warehouse.id for warehouse in user.warehouses]
            query = query.filter(Location.warehouse_id.in_(warehouse_ids))
        location = query.first()
        if not location:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Location not found",
            )
        return location

    def _to_out(self, location: Location) -> LocationOut:
        return LocationOut(
            id=location.id,
            warehouse_id=location.warehouse_id,
            warehouse_name=location.warehouse.name,
            name=location.name,
            address=location.address or f"Aisle {location.aisle or 'General'}, Rack {location.rack or 'General'}",
            city=location.city or location.warehouse.city,
            state=location.state or "Unassigned",
            country=location.country or "Unassigned",
            status=location.status,
            created_date=location.created_date,
        )
