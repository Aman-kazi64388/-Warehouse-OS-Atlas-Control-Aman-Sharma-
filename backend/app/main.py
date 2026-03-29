from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.access import router as access_router
from app.api.v1.auth import router as auth_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.inventory import router as inventory_router
from app.api.v1.locations import router as locations_router
from app.api.v1.orders import router as orders_router
from app.api.v1.sales import router as sales_router
from app.api.v1.suppliers import router as suppliers_router
from app.api.v1.transfers import router as transfers_router
from app.api.v1.users import router as users_router
from app.api.v1.warehouses import router as warehouses_router
from app.core.config import get_settings
from app.db.base import Base
from app.db.migrations import run_startup_migrations
from app.db.session import engine
from app.utils.seed import seed_data

settings = get_settings()
app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    run_startup_migrations()
    seed_data()


@app.get("/health")
def health_check():
    return {"status": "ok", "app": settings.app_name}


app.include_router(access_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(warehouses_router, prefix="/api/v1")
app.include_router(locations_router, prefix="/api/v1")
app.include_router(inventory_router, prefix="/api/v1")
app.include_router(suppliers_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(orders_router, prefix="/api/v1")
app.include_router(sales_router, prefix="/api/v1")
app.include_router(transfers_router, prefix="/api/v1")
