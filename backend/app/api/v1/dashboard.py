from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.core.rbac import permissions_for_role
from app.db.session import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardResponse
from app.schemas.user import UserProfile
from app.services.dashboard_service import DashboardService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    current_user: User = Depends(require_permissions("dashboard:view")),
    db: Session = Depends(get_db),
):
    service = DashboardService(db)
    return service.get_dashboard(current_user)


@router.get("/me", response_model=UserProfile)
def get_profile(current_user: User = Depends(require_permissions("dashboard:view"))):
    return UserProfile(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        assigned_warehouses=[warehouse.name for warehouse in current_user.warehouses],
        permissions=permissions_for_role(current_user.role),
        avatar_url=f"https://i.pravatar.cc/100?img={(current_user.id % 70) + 1}",
    )
