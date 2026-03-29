from __future__ import annotations

from collections.abc import Iterable

ROLE_ADMIN = "admin"
ROLE_MANAGER = "manager"
ROLE_USER = "user"

PERMISSION_CATALOG = {
    "dashboard:view": {
        "label": "View Dashboard",
        "description": "Access dashboard insights and operational summaries.",
    },
    "reports:view": {
        "label": "View Reports",
        "description": "Review warehouse, stock, and category reporting screens.",
    },
    "warehouses:view": {
        "label": "View Warehouses",
        "description": "See warehouse listings and assignment coverage.",
    },
    "warehouses:manage": {
        "label": "Manage Warehouses",
        "description": "Create, edit, and remove warehouse records.",
    },
    "inventory:view": {
        "label": "View Inventory",
        "description": "Browse stock, products, and quantity data.",
    },
    "inventory:manage": {
        "label": "Manage Inventory",
        "description": "Create, edit, and remove inventory items.",
    },
    "locations:view": {
        "label": "View Locations",
        "description": "Browse warehouse location directories.",
    },
    "locations:manage": {
        "label": "Manage Locations",
        "description": "Create, edit, and remove storage locations.",
    },
    "suppliers:view": {
        "label": "View Suppliers",
        "description": "Browse supplier records and sourcing details.",
    },
    "suppliers:manage": {
        "label": "Manage Suppliers",
        "description": "Create, edit, and remove supplier records.",
    },
    "users:view": {
        "label": "View Users",
        "description": "Access the user directory and assigned roles.",
    },
    "users:create": {
        "label": "Create Users",
        "description": "Add managers and users to the system.",
    },
    "users:update": {
        "label": "Update Users",
        "description": "Edit user details, status, and assignments.",
    },
    "users:delete": {
        "label": "Delete Users",
        "description": "Remove users from the platform.",
    },
    "roles:view": {
        "label": "View Roles",
        "description": "Inspect available roles and permission bundles.",
    },
    "permissions:assign": {
        "label": "Assign Permissions",
        "description": "Assign permission bundles by role.",
    },
    "orders:view": {
        "label": "View Orders",
        "description": "Browse outbound order requests and status history.",
    },
    "orders:create": {
        "label": "Create Orders",
        "description": "Place new outbound orders against warehouse stock.",
    },
    "orders:manage": {
        "label": "Manage Orders",
        "description": "Update order statuses and resolve fulfillment flow.",
    },
    "sales:view": {
        "label": "View Sales",
        "description": "Review completed order revenue and sales insights.",
    },
    "transfers:view": {
        "label": "View Transfers",
        "description": "Review stock transfer activity across warehouses.",
    },
    "transfers:manage": {
        "label": "Manage Transfers",
        "description": "Create and manage inventory transfer transactions.",
    },
}

ROLE_PERMISSIONS = {
    ROLE_ADMIN: tuple(PERMISSION_CATALOG.keys()),
    ROLE_MANAGER: (
        "dashboard:view",
        "reports:view",
        "warehouses:view",
        "warehouses:manage",
        "inventory:view",
        "inventory:manage",
        "locations:view",
        "locations:manage",
        "suppliers:view",
        "suppliers:manage",
        "orders:view",
        "orders:create",
        "orders:manage",
        "sales:view",
        "users:view",
        "users:create",
        "transfers:view",
        "transfers:manage",
    ),
    ROLE_USER: (
        "dashboard:view",
        "warehouses:view",
        "inventory:view",
        "locations:view",
        "suppliers:view",
        "orders:view",
        "orders:create",
        "transfers:view",
    ),
}

ROLE_DETAILS = {
    ROLE_ADMIN: {
        "label": "Admin",
        "description": "Full platform control including user and permission management.",
    },
    ROLE_MANAGER: {
        "label": "Manager",
        "description": "Operational control for stock, suppliers, locations, and reports.",
    },
    ROLE_USER: {
        "label": "User",
        "description": "Read-only visibility across assigned warehouse operations.",
    },
}

ASSIGNABLE_ROLES = {
    ROLE_ADMIN: (ROLE_ADMIN, ROLE_MANAGER, ROLE_USER),
    ROLE_MANAGER: (),
    ROLE_USER: (),
}


def normalize_role(role: str | None) -> str:
    raw_role = (role or ROLE_USER).strip().lower()
    if raw_role == "viewer":
        return ROLE_USER
    return raw_role if raw_role in ROLE_PERMISSIONS else ROLE_USER


def permissions_for_role(role: str | None) -> list[str]:
    return list(ROLE_PERMISSIONS[normalize_role(role)])


def has_permission(user_or_role, permission: str) -> bool:
    role = getattr(user_or_role, "role", user_or_role)
    return permission in ROLE_PERMISSIONS[normalize_role(role)]


def ensure_permissions(user, permissions: Iterable[str]) -> list[str]:
    return [permission for permission in permissions if not has_permission(user, permission)]


def can_assign_role(actor, target_role: str | None) -> bool:
    actor_role = normalize_role(getattr(actor, "role", actor))
    return normalize_role(target_role) in ASSIGNABLE_ROLES.get(actor_role, ())


def role_catalog() -> list[dict]:
    return [
        {
            "name": role_name,
            "label": details["label"],
            "description": details["description"],
            "permissions": permissions_for_role(role_name),
            "assignable_roles": list(ASSIGNABLE_ROLES.get(role_name, ())),
        }
        for role_name, details in ROLE_DETAILS.items()
    ]


def permission_catalog() -> list[dict]:
    return [
        {
            "code": code,
            "label": details["label"],
            "description": details["description"],
        }
        for code, details in PERMISSION_CATALOG.items()
    ]
