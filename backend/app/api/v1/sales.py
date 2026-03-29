from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_permissions
from app.db.session import get_db
from app.models.user import User
from app.schemas.sales import SalesResponse
from app.services.sales_service import SalesService

router = APIRouter(prefix="/sales", tags=["Sales"])


@router.get("", response_model=SalesResponse)
def get_sales(
    current_user: User = Depends(require_permissions("sales:view")),
    db: Session = Depends(get_db),
):
    service = SalesService(db)
    return service.get_sales()
