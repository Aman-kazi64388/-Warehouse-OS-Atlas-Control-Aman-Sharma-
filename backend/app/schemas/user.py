from pydantic import BaseModel


class UserProfile(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    assigned_warehouses: list[str]
    permissions: list[str]
    avatar_url: str
