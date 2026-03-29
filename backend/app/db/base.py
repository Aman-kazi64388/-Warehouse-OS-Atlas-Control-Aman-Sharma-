from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


# Ensure all models are registered before metadata create_all runs.
import app.models  # noqa: E402,F401
