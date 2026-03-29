from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.core.rbac import permission_catalog, role_catalog
from app.models.user import User
from app.schemas.access import PermissionOut, RoleOut

router = APIRouter(tags=["Access"])


@router.get("/roles", response_model=list[RoleOut])
def list_roles(current_user: User = Depends(get_current_user)):
    _ = current_user
    return role_catalog()


@router.get("/permissions", response_model=list[PermissionOut])
def list_permissions(current_user: User = Depends(get_current_user)):
    _ = current_user
    return permission_catalog()
