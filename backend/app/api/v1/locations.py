from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.location import LocationCreate, LocationOut, LocationUpdate
from app.services.location_service import LocationService

router = APIRouter(prefix="/locations", tags=["Locations"])


@router.get("", response_model=list[LocationOut])
def list_locations(
    current_user: User = Depends(require_permissions("locations:view")),
    db: Session = Depends(get_db),
):
    service = LocationService(db)
    return service.list_for_user(current_user)


@router.post("", response_model=LocationOut)
def create_location(
    payload: LocationCreate,
    current_user: User = Depends(require_permissions("locations:manage")),
    db: Session = Depends(get_db),
):
    service = LocationService(db)
    return service.create(current_user, payload)


@router.put("/{location_id}", response_model=LocationOut)
def update_location(
    location_id: int,
    payload: LocationUpdate,
    current_user: User = Depends(require_permissions("locations:manage")),
    db: Session = Depends(get_db),
):
    service = LocationService(db)
    return service.update(current_user, location_id, payload)


@router.delete("/{location_id}")
def delete_location(
    location_id: int,
    current_user: User = Depends(require_permissions("locations:manage")),
    db: Session = Depends(get_db),
):
    service = LocationService(db)
    service.delete(current_user, location_id)
    return {"status": "deleted"}
