from pydantic import BaseModel


class PermissionOut(BaseModel):
    code: str
    label: str
    description: str


class RoleOut(BaseModel):
    name: str
    label: str
    description: str
    permissions: list[str]
    assignable_roles: list[str]
