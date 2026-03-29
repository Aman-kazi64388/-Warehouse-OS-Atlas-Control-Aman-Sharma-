# WarehouseMangementAman

# Atlas Control — Warehouse OS

FastAPI + Postgres backend with a Tailwind/HTML frontend for role-aware warehouse ops. Ships with Australian-region seed data (warehouses, locations, suppliers, inventory, orders, transfers) and AUD currency formatting.

Maintained by Aman Sharma.

## Quick start

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # set DATABASE_URL to your Postgres instance
./.venv/bin/uvicorn app.main:app --reload --port 8000
```

Frontend (static):
```bash
cd frontend
python3 -m http.server 5500
```
Open http://127.0.0.1:5500/index.html

## Demo accounts
- Admin: `admin@warehouse.local` / `Admin@123`
- Manager: `manager@warehouse.local` / `Manager@123`
- User: `user@warehouse.local` / `User@123`

Roles:
- Admin: full access, can create managers/users.
- Manager: can manage inventory/suppliers/locations/transfers, can create users.
- User: read-only + create orders/transfer requests.

## Seed data (Australia)
- Warehouses: Sydney, Melbourne, Brisbane, Perth, Adelaide, Canberra, Hobart, Darwin.
- 24 locations mapped across those sites.
- 200+ inventory SKUs (AU naming), suppliers with +61 numbers.
- Orders and transfers preloaded; transfers respect per-location SKU uniqueness.
Seeding runs on startup; drop DB and restart to reseed.

## Notable features
- JWT auth, per-role permissions.
- Inventory, suppliers, locations, warehouses, users, orders, sales, transfers, reports.
- Transfers: manager creates pending, admin creates completed; moves quantity between locations with stock validation.
- Charts themed for AU currency (AUD).

## Environment
Set in `backend/.env`:
```
DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/warehouse
APP_NAME="Atlas Control"
CORS_ORIGINS=["http://127.0.0.1:5500","http://localhost:5500"]
```

## Project layout
```
backend/app/
  api/        # FastAPI routers
  core/       # config, security, RBAC
  db/         # session, migrations hook
  models/     # SQLAlchemy models
  services/   # business logic
  schemas/    # Pydantic contracts
  utils/      # seeding, helpers
frontend/
  assets/css, assets/js, pages/
```

## Common commands
- Run backend: `./.venv/bin/uvicorn app.main:app --reload --port 8000`
- Run frontend: `python3 -m http.server 5500`
- Lint (example): `ruff check backend`

## Notes
- Per-location SKU uniqueness enforced; transfers reuse SKUs safely.
- To reset data, drop the Postgres DB and restart the backend to reseed.***
