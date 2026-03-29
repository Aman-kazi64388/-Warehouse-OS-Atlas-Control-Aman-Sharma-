from sqlalchemy import inspect, text

from app.db.session import engine


def run_startup_migrations() -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)
        table_names = set(inspector.get_table_names())
        timestamp_type = "TIMESTAMP" if connection.dialect.name == "postgresql" else "DATETIME"

        if "users" in table_names:
            connection.execute(text("UPDATE users SET role = 'user' WHERE LOWER(role) = 'viewer'"))

        if "locations" in table_names:
            columns = {column["name"] for column in inspector.get_columns("locations")}
            location_column_statements = {
                "address": "ALTER TABLE locations ADD COLUMN address VARCHAR(255)",
                "city": "ALTER TABLE locations ADD COLUMN city VARCHAR(100)",
                "state": "ALTER TABLE locations ADD COLUMN state VARCHAR(100)",
                "country": "ALTER TABLE locations ADD COLUMN country VARCHAR(100)",
                "status": "ALTER TABLE locations ADD COLUMN status VARCHAR(30) DEFAULT 'Active'",
                "created_date": f"ALTER TABLE locations ADD COLUMN created_date {timestamp_type}",
            }

            for column_name, statement in location_column_statements.items():
                if column_name not in columns:
                    connection.execute(text(statement))

            connection.execute(
                text(
                    """
                    UPDATE locations
                    SET
                        address = COALESCE(NULLIF(address, ''), 'Aisle ' || COALESCE(aisle, 'General') || ', Rack ' || COALESCE(rack, 'General')),
                        city = COALESCE(
                            NULLIF(city, ''),
                            (SELECT city FROM warehouses WHERE warehouses.id = locations.warehouse_id),
                            'Unassigned'
                        ),
                        state = COALESCE(NULLIF(state, ''), 'Unassigned'),
                        country = COALESCE(NULLIF(country, ''), 'Unassigned'),
                        status = COALESCE(NULLIF(status, ''), 'Active'),
                        created_date = COALESCE(created_date, CURRENT_TIMESTAMP)
                    """
                )
            )

        if "inventory_items" in table_names:
            # Drop legacy global unique index on SKU to allow per-location inventory entries.
            index_names = {index["name"] for index in inspector.get_indexes("inventory_items")}
            if "ix_inventory_items_sku" in index_names:
                connection.execute(text("DROP INDEX IF EXISTS ix_inventory_items_sku"))

            # Add composite unique constraint for SKU + location when safe.
            existing_constraints = {
                constraint["name"] for constraint in inspector.get_unique_constraints("inventory_items")
            }
            if "uq_inventory_sku_location" not in existing_constraints:
                duplicates = connection.execute(
                    text(
                        """
                        SELECT sku, location_id, COUNT(*) AS cnt
                        FROM inventory_items
                        GROUP BY sku, location_id
                        HAVING COUNT(*) > 1
                        LIMIT 1
                        """
                    )
                ).fetchone()
                if not duplicates:
                    connection.execute(
                        text(
                            "ALTER TABLE inventory_items ADD CONSTRAINT uq_inventory_sku_location UNIQUE (sku, location_id)"
                        )
                    )
