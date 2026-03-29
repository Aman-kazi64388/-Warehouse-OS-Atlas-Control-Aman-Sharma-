from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.db.session import SessionLocal
from app.models.inventory import InventoryItem
from app.models.location import Location
from app.models.order import Order, OrderItem
from app.models.supplier import Supplier
from app.models.transfer import Transfer
from app.models.user import User
from app.models.warehouse import Warehouse


def seed_data():
    db: Session = SessionLocal()
    try:
        warehouses = db.query(Warehouse).order_by(Warehouse.id.asc()).all()
        if not warehouses:
            warehouse_1 = Warehouse(name="Sydney DC", code="WH-SYD", city="Sydney")
            warehouse_2 = Warehouse(name="Melbourne DC", code="WH-MEL", city="Melbourne")
            warehouse_3 = Warehouse(name="Brisbane DC", code="WH-BNE", city="Brisbane")
            warehouse_4 = Warehouse(name="Perth DC", code="WH-PER", city="Perth")
            warehouse_5 = Warehouse(name="Adelaide DC", code="WH-ADL", city="Adelaide")
            warehouse_6 = Warehouse(name="Canberra DC", code="WH-CBR", city="Canberra")
            warehouse_7 = Warehouse(name="Hobart DC", code="WH-HBA", city="Hobart")
            warehouse_8 = Warehouse(name="Darwin DC", code="WH-DRW", city="Darwin")

            location_1 = Location(
                name="Receiving Zone",
                aisle="A1",
                rack="R1",
                address="12 Bourke Logistics Park",
                city="Sydney",
                state="NSW",
                country="Australia",
                status="Active",
                warehouse=warehouse_1,
            )
            location_2 = Location(
                name="Cold Storage",
                aisle="B2",
                rack="R3",
                address="18 Coolroom Close",
                city="Sydney",
                state="NSW",
                country="Australia",
                status="Active",
                warehouse=warehouse_1,
            )
            location_3 = Location(
                name="Dispatch Bay",
                aisle="C1",
                rack="R2",
                address="24 Freightway Avenue",
                city="Melbourne",
                state="VIC",
                country="Australia",
                status="Active",
                warehouse=warehouse_2,
            )
            location_4 = Location(
                name="Packaging Line",
                aisle="F2",
                rack="R5",
                address="33 Tech Park Service Rd",
                city="Melbourne",
                state="VIC",
                country="Australia",
                status="Active",
                warehouse=warehouse_2,
            )
            location_5 = Location(
                name="Outbound Gate",
                aisle="H3",
                rack="R7",
                address="88 Ring Road Link",
                city="Melbourne",
                state="VIC",
                country="Australia",
                status="Active",
                warehouse=warehouse_2,
            )
            location_6 = Location(
                name="High Bay Storage",
                aisle="D4",
                rack="R8",
                address="77 Port Link Road",
                city="Brisbane",
                state="QLD",
                country="Australia",
                status="Active",
                warehouse=warehouse_3,
            )
            location_7 = Location(
                name="Quality Control",
                aisle="E1",
                rack="R2",
                address="66 Assembly Lane",
                city="Brisbane",
                state="QLD",
                country="Australia",
                status="Active",
                warehouse=warehouse_3,
            )
            location_8 = Location(
                name="Bulk Storage",
                aisle="F3",
                rack="R6",
                address="92 Freight Corridor",
                city="Brisbane",
                state="QLD",
                country="Australia",
                status="Active",
                warehouse=warehouse_3,
            )
            location_9 = Location(
                name="Returns Dock",
                aisle="A3",
                rack="R4",
                address="58 Riverfront Depot",
                city="Perth",
                state="WA",
                country="Australia",
                status="Active",
                warehouse=warehouse_4,
            )
            location_10 = Location(
                name="Cross Dock",
                aisle="C2",
                rack="R1",
                address="14 Cargo Exchange",
                city="Perth",
                state="WA",
                country="Australia",
                status="Active",
                warehouse=warehouse_4,
            )
            location_11 = Location(
                name="Pallet Yard",
                aisle="D2",
                rack="R5",
                address="41 Export Yard",
                city="Perth",
                state="WA",
                country="Australia",
                status="Active",
                warehouse=warehouse_4,
            )
            location_12 = Location(
                name="Spare Parts Cage",
                aisle="D1",
                rack="R3",
                address="19 Industrial Circuit",
                city="Adelaide",
                state="SA",
                country="Australia",
                status="Active",
                warehouse=warehouse_5,
            )
            location_13 = Location(
                name="Tooling Cell",
                aisle="E2",
                rack="R2",
                address="67 Tooling Crescent",
                city="Adelaide",
                state="SA",
                country="Australia",
                status="Active",
                warehouse=warehouse_5,
            )
            location_14 = Location(
                name="Battery Bay",
                aisle="F4",
                rack="R4",
                address="14 Power Loop",
                city="Adelaide",
                state="SA",
                country="Australia",
                status="Active",
                warehouse=warehouse_5,
            )
            location_15 = Location(
                name="Coastal Intake",
                aisle="A2",
                rack="R1",
                address="12 Wharf Logistics Park",
                city="Canberra",
                state="ACT",
                country="Australia",
                status="Active",
                warehouse=warehouse_6,
            )
            location_16 = Location(
                name="Refrigerated Vault",
                aisle="B1",
                rack="R3",
                address="48 Federal Cold Chain",
                city="Canberra",
                state="ACT",
                country="Australia",
                status="Active",
                warehouse=warehouse_6,
            )
            location_17 = Location(
                name="Export Dock",
                aisle="C3",
                rack="R6",
                address="28 Ocean Freight Way",
                city="Canberra",
                state="ACT",
                country="Australia",
                status="Active",
                warehouse=warehouse_6,
            )
            location_18 = Location(
                name="Staging Lane",
                aisle="A4",
                rack="R2",
                address="21 Tech Valley",
                city="Hobart",
                state="TAS",
                country="Australia",
                status="Active",
                warehouse=warehouse_7,
            )
            location_19 = Location(
                name="Picking Aisle",
                aisle="B3",
                rack="R5",
                address="93 Distribution Ring",
                city="Hobart",
                state="TAS",
                country="Australia",
                status="Active",
                warehouse=warehouse_7,
            )
            location_20 = Location(
                name="Maintenance Bay",
                aisle="C4",
                rack="R7",
                address="36 Service Depot",
                city="Hobart",
                state="TAS",
                country="Australia",
                status="Active",
                warehouse=warehouse_7,
            )
            location_21 = Location(
                name="Regional Inbound",
                aisle="A5",
                rack="R2",
                address="12 Tropic Logistics Park",
                city="Darwin",
                state="NT",
                country="Australia",
                status="Active",
                warehouse=warehouse_8,
            )
            location_22 = Location(
                name="Picking Tower",
                aisle="B6",
                rack="R4",
                address="45 Ridge Industrial Rd",
                city="Darwin",
                state="NT",
                country="Australia",
                status="Active",
                warehouse=warehouse_8,
            )
            location_23 = Location(
                name="Retail Prep",
                aisle="C5",
                rack="R3",
                address="77 Market Connector",
                city="Darwin",
                state="NT",
                country="Australia",
                status="Active",
                warehouse=warehouse_8,
            )
            location_24 = Location(
                name="Assembly Staging",
                aisle="G1",
                rack="R2",
                address="21 Midfield Freight Rd",
                city="Sydney",
                state="NSW",
                country="Australia",
                status="Active",
                warehouse=warehouse_1,
            )

            locations = [
                location_1,
                location_2,
                location_3,
                location_4,
                location_5,
                location_6,
                location_7,
                location_8,
                location_9,
                location_10,
                location_11,
                location_12,
                location_13,
                location_14,
                location_15,
                location_16,
                location_17,
                location_18,
                location_19,
                location_20,
                location_21,
                location_22,
                location_23,
                location_24,
            ]

            inventory_catalog = [
                ("Industrial Scanner", "Electronics"),
                ("Handheld RF Terminal", "Electronics"),
                ("Thermal Label Printer", "Electronics"),
                ("Barcode Label Applicator", "Electronics"),
                ("Temperature Sensor Pack", "Electronics"),
                ("Industrial Tablet", "Electronics"),
                ("Smart Inventory Camera", "Electronics"),
                ("Battery Charger", "Electronics"),
                ("UPS Backup Unit", "Electronics"),
                ("WiFi Access Point", "Electronics"),
                ("Forklift Telematics Module", "Electronics"),
                ("RFID Gate Antenna", "Electronics"),
                ("Dock Door Controller", "Electronics"),
                ("Conveyor Sensor Kit", "Electronics"),
                ("LED Aisle Indicator", "Electronics"),
                ("Power Supply Unit", "Electronics"),
                ("Barcode Sled", "Electronics"),
                ("Weigh Scale Terminal", "Electronics"),
                ("Battery Health Monitor", "Electronics"),
                ("Network Switch 24-Port", "Electronics"),
                ("Pallet Wrap Roll", "Packaging"),
                ("Shrink Wrap Film", "Packaging"),
                ("Barcode Label Rolls", "Packaging"),
                ("Corrugated Cartons", "Packaging"),
                ("Stretch Film Dispenser", "Packaging"),
                ("Void Fill Paper", "Packaging"),
                ("Packing Tape", "Packaging"),
                ("Foam Sheet Roll", "Packaging"),
                ("Poly Mailers", "Packaging"),
                ("Desiccant Packs", "Packaging"),
                ("Edge Protectors", "Packaging"),
                ("Strapping Kit", "Packaging"),
                ("Bubble Wrap", "Packaging"),
                ("Pallet Slip Sheet", "Packaging"),
                ("Printed Label Stock", "Packaging"),
                ("Shipping Envelopes", "Packaging"),
                ("Kraft Paper Rolls", "Packaging"),
                ("Corner Foam Blocks", "Packaging"),
                ("Carton Seal Staples", "Packaging"),
                ("Bulk Bag Liners", "Packaging"),
                ("Forklift Battery", "Machinery"),
                ("Electric Pallet Jack", "Machinery"),
                ("Conveyor Belt Motor", "Machinery"),
                ("Hydraulic Lift Table", "Machinery"),
                ("Dock Leveler Plate", "Machinery"),
                ("Scissor Lift Platform", "Machinery"),
                ("Hand Pallet Truck", "Machinery"),
                ("Dock Bumper Set", "Machinery"),
                ("Pallet Jack Wheel Set", "Machinery"),
                ("Reach Truck Charger", "Machinery"),
                ("Conveyor Roller Set", "Machinery"),
                ("Chain Drive Kit", "Machinery"),
                ("Floor Scrubber Unit", "Machinery"),
                ("Order Picker Platform", "Machinery"),
                ("Battery Watering Kit", "Machinery"),
                ("Dock Door Spring Kit", "Machinery"),
                ("Powered Stacker", "Machinery"),
                ("Forklift Tire Set", "Machinery"),
                ("Hydraulic Pump Unit", "Machinery"),
                ("Motor Coupling Set", "Machinery"),
                ("Safety Helmets", "Safety"),
                ("High-Visibility Vests", "Safety"),
                ("Safety Gloves", "Safety"),
                ("Steel Toe Boots", "Safety"),
                ("Ear Protection Muffs", "Safety"),
                ("Safety Goggles", "Safety"),
                ("First Aid Kit", "Safety"),
                ("Spill Containment Kit", "Safety"),
                ("Safety Cone Set", "Safety"),
                ("Fire Extinguisher", "Safety"),
                ("Emergency Exit Signage", "Safety"),
                ("Anti-Slip Tape", "Safety"),
                ("Safety Barrier Chain", "Safety"),
                ("Reflective Tape Roll", "Safety"),
                ("Hard Hat Stickers", "Safety"),
                ("Metal Storage Rack", "Storage"),
                ("Plastic Tote Bin", "Storage"),
                ("Wire Mesh Basket", "Storage"),
                ("Pallet Rack Beam", "Infrastructure"),
                ("Shelf Upright Frame", "Infrastructure"),
                ("Workstation Table", "Infrastructure"),
                ("Packing Table", "Infrastructure"),
                ("Mobile Ladder", "Infrastructure"),
                ("Guard Rail", "Infrastructure"),
                ("Floor Marking Tape", "Infrastructure"),
                ("Racking End Guard", "Infrastructure"),
                ("Dock Shelter Curtain", "Infrastructure"),
                ("Pallet Rack Wire Deck", "Storage"),
                ("Storage Cabinet", "Storage"),
                ("Bulk Storage Cage", "Storage"),
                ("Torque Wrench Set", "Tools"),
                ("Cordless Drill", "Tools"),
                ("Utility Knife Pack", "Tools"),
                ("Lubricant Spray", "MRO"),
                ("Grease Gun", "MRO"),
                ("Replacement Bearings", "MRO"),
                ("V-Belt Kit", "MRO"),
                ("Cable Ties", "MRO"),
                ("Industrial Cleaner", "Cleaning"),
                ("Waste Bin Liners", "Cleaning"),
                ("Floor Degreaser", "Cleaning"),
                ("Microfiber Cloth Pack", "Cleaning"),
                ("Industrial Mop Set", "Cleaning"),
                ("Dust Control Mat", "Cleaning"),
                ("Air Filter Cartridge", "MRO"),
                ("Hydraulic Oil", "MRO"),
                ("Forklift Seat Belt", "MRO"),
                ("Dock Seal Gasket", "MRO"),
                ("LED Work Light", "Infrastructure"),
                ("Warehouse Fan", "Infrastructure"),
                ("Portable Ramp", "Infrastructure"),
                ("Stackable Pallets", "Storage"),
                ("Pallet Collar Set", "Storage"),
                ("Spill Pallet", "Safety"),
                ("Safety Sign Board", "Safety"),
                ("Cable Organizer Kit", "Tools"),
                ("Ratcheting Straps", "Tools"),
                ("Torque Driver Set", "Tools"),
                ("Industrial Stapler", "Packaging"),
                ("Reusable Zip Ties", "Packaging"),
                ("Label Printer Ribbon", "Packaging"),
                ("Shipping Scale", "Electronics"),
                ("Laser Distance Meter", "Electronics"),
                ("Warehouse Tablet Stand", "Electronics"),
                ("Forklift Seat Cushion", "Machinery"),
                ("Chain Lubricant", "MRO"),
                ("Conveyor Belt Cleaner", "MRO"),
                ("Pallet Rack Protector", "Infrastructure"),
                ("Warehouse Clock System", "Electronics"),
                ("Bulk Grain Sack", "Packaging"),
                ("Reusable Tote Lid", "Storage"),
                ("Inventory Counting Board", "Tools"),
            ]

            existing_skus = {sku for (sku,) in db.query(InventoryItem.sku).all()}
            inventory = []
            for index, (product_name, category) in enumerate(inventory_catalog, start=1001):
                sku = f"SKU-{index:04d}"
                if sku in existing_skus:
                    continue
                quantity = 6 + (index * 7) % 140
                if category in ["Packaging", "Safety", "Storage"]:
                    quantity += 30
                if category in ["Machinery", "Infrastructure"]:
                    quantity += 5
                reorder_level = max(5, int(quantity * 0.35))
                location = locations[(index - 1001) % len(locations)]
                inventory.append(
                    InventoryItem(
                        sku=sku,
                        product_name=product_name,
                        category=category,
                        quantity=quantity,
                        reorder_level=reorder_level,
                        location=location,
                    )
                )

            # Top up to at least 200 seeded inventory rows with AU-flavoured names.
            target_count = 200
            seed_categories = ["MRO", "Packaging", "Electronics", "Safety", "Machinery"]
            current_count = len(inventory) + db.query(InventoryItem).count()
            next_index = 2001
            while current_count < target_count and next_index < 2400:
                sku = f"SKU-{next_index:04d}"
                if sku in existing_skus:
                    next_index += 1
                    continue
                name = f"AU Line Item {next_index - 2000}"
                category = seed_categories[next_index % len(seed_categories)]
                quantity = 40 + (next_index % 80)
                reorder_level = max(8, quantity // 3)
                location = locations[next_index % len(locations)]
                inventory.append(
                    InventoryItem(
                        sku=sku,
                        product_name=name,
                        category=category,
                        quantity=quantity,
                        reorder_level=reorder_level,
                        location=location,
                    )
                )
                existing_skus.add(sku)
                next_index += 1
                current_count += 1

            db.add_all(
                [
                    warehouse_1,
                    warehouse_2,
                    warehouse_3,
                    warehouse_4,
                    warehouse_5,
                    warehouse_6,
                    warehouse_7,
                    warehouse_8,
                    *inventory,
                ]
            )
            db.commit()
            warehouses = [
                warehouse_1,
                warehouse_2,
                warehouse_3,
                warehouse_4,
                warehouse_5,
                warehouse_6,
                warehouse_7,
                warehouse_8,
            ]

        if not db.query(User).first():
            admin = User(
                full_name="System Admin",
                email="admin@warehouse.local",
                password_hash=get_password_hash("Admin@123"),
                role="admin",
                warehouses=warehouses,
            )
            manager = User(
                full_name="Warehouse Manager",
                email="manager@warehouse.local",
                password_hash=get_password_hash("Manager@123"),
                role="manager",
                warehouses=warehouses[:1],
            )
            user = User(
                full_name="Operations User",
                email="user@warehouse.local",
                password_hash=get_password_hash("User@123"),
                role="user",
                warehouses=warehouses[1:2] or warehouses[:1],
            )
            db.add_all([admin, manager, user])
            db.commit()
        else:
            admins = db.query(User).filter(User.role == "admin").all()
            managers = db.query(User).filter(User.role == "manager").all()
            users = db.query(User).filter(User.role == "user").all()

            for admin in admins:
                if not admin.warehouses:
                    admin.warehouses = warehouses
            for manager in managers:
                if not manager.warehouses:
                    admin_scope = warehouses[:1] or warehouses
                    manager.warehouses = admin_scope
            for user in users:
                if not user.warehouses:
                    user.warehouses = warehouses[1:2] or warehouses[:1]
            db.commit()

        if not db.query(Supplier).first():
            suppliers = [
                Supplier(
                    name="Prime Industrial Supply",
                    contact_person="Sienna Reid",
                    email="sienna@primeindustrial.local",
                    phone="+61 2 8011 4321",
                    city="Sydney",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Southline Components",
                    contact_person="Liam Walker",
                    email="liam@southline.local",
                    phone="+61 3 7010 5566",
                    city="Melbourne",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Harbor Freight Systems",
                    contact_person="Chloe Bennett",
                    email="chloe@harborfreight.local",
                    phone="+61 7 3063 2203",
                    city="Brisbane",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Eastern Pallet Works",
                    contact_person="Ethan Cooper",
                    email="ethan@easternpallet.local",
                    phone="+61 8 6365 3445",
                    city="Perth",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Central Tooling Co.",
                    contact_person="Mia Thomson",
                    email="mia@centraltooling.local",
                    phone="+61 8 7070 7766",
                    city="Adelaide",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Atlas Safety Gear",
                    contact_person="Oliver Brooks",
                    email="oliver@atlassafety.local",
                    phone="+61 2 8205 6678",
                    city="Sydney",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Coastal Cold Chain",
                    contact_person="Amelia Fraser",
                    email="amelia@coastalcold.local",
                    phone="+61 2 6100 2211",
                    city="Canberra",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Inland Automation",
                    contact_person="Harvey Lewis",
                    email="harvey@inlandauto.local",
                    phone="+61 3 9133 5532",
                    city="Melbourne",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Ridge Logistics Supply",
                    contact_person="Matilda Green",
                    email="matilda@ridgesupply.local",
                    phone="+61 8 8943 5661",
                    city="Darwin",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Metro Packaging House",
                    contact_person="Isla Ward",
                    email="isla@metropack.local",
                    phone="+61 2 7250 7321",
                    city="Sydney",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Western Dock Solutions",
                    contact_person="Cooper Hughes",
                    email="cooper@westerndock.local",
                    phone="+61 7 3180 6554",
                    city="Brisbane",
                    country="Australia",
                    status="Active",
                ),
                Supplier(
                    name="Southern Equipment Traders",
                    contact_person="Grace Mitchell",
                    email="grace@southerneq.local",
                    phone="+61 3 8522 0123",
                    city="Melbourne",
                    country="Australia",
                    status="Active",
                ),
            ]
            db.add_all(suppliers)
            db.commit()

        if not db.query(Order).first():
            admin_user = db.query(User).filter(User.role == "admin").first()
            manager_user = db.query(User).filter(User.role == "manager").first()
            standard_user = db.query(User).filter(User.role == "user").first()
            inventory_items = db.query(InventoryItem).all()

            if admin_user and inventory_items:
                order_specs = [
                    ("Nimbus Retail", "Card", "completed", admin_user, 0, 5, 149.0, 2),
                    ("Apex Distributors", "UPI", "processing", manager_user or admin_user, 5, 12, 79.0, 3),
                    ("Northwind Services", "Cash", "pending", standard_user or admin_user, 12, 8, 99.0, 1),
                    ("Meridian Stores", "Card", "picked", admin_user, 20, 18, 14.5, 5),
                    ("Coastal Logistics", "NetBanking", "packed", manager_user or admin_user, 24, 10, 58.0, 7),
                    ("Vertex Retail", "Cash", "cancelled", admin_user, 30, 6, 210.0, 4),
                    ("Harbor Supply", "UPI", "shipped", manager_user or admin_user, 33, 9, 84.0, 6),
                    ("Omni Traders", "Card", "pending", standard_user or admin_user, 40, 7, 42.0, 2),
                    ("Skyline Wholesale", "Cash", "completed", admin_user, 44, 4, 320.0, 10),
                    ("Pulse Distribution", "UPI", "completed", manager_user or admin_user, 48, 15, 26.0, 9),
                    ("Everest Retail", "Card", "processing", standard_user or admin_user, 55, 11, 37.5, 1),
                    ("Union Logistics", "Cash", "completed", admin_user, 60, 9, 68.0, 8),
                ]

                orders = []
                for index, (customer, payment, status, creator, item_index, qty, price, days_ago) in enumerate(order_specs, start=1):
                    if item_index >= len(inventory_items):
                        continue
                    inventory = inventory_items[item_index]
                    if inventory.quantity < qty:
                        qty = max(1, inventory.quantity // 2)
                    if qty <= 0:
                        continue

                    if status != "cancelled":
                        inventory.quantity -= qty

                    order = Order(
                        order_number=f"ORD-{index:04d}",
                        customer_name=customer,
                        payment_method=payment,
                        status=status,
                        total_amount=round(qty * price, 2),
                        created_by_id=creator.id if creator else admin_user.id,
                        warehouse_id=inventory.location.warehouse_id,
                        created_at=datetime.utcnow() - timedelta(days=days_ago),
                    )
                    order.items = [
                        OrderItem(
                            inventory_item_id=inventory.id,
                            quantity=qty,
                            unit_price=price,
                            inventory_item=inventory,
                        )
                    ]
                    orders.append(order)

                if orders:
                    db.add_all(orders)
                    db.commit()

        if not db.query(Transfer).first():
            admin_user = db.query(User).filter(User.role == "admin").first()
            inventory_items = db.query(InventoryItem).all()
            locations = db.query(Location).all()

            if admin_user and inventory_items and locations:
                transfer_specs = [
                    (1, 8, 6, "Rebalance to bulk storage"),
                    (4, 12, 8, "Move to spare parts cage"),
                    (9, 15, 5, "Cold chain replenishment"),
                    (14, 3, 10, "Support packaging line"),
                    (18, 20, 7, "Quality inspection shift"),
                    (22, 6, 9, "Cross-dock transfer"),
                ]

                transfers = []
                for index, (item_index, location_index, qty, note) in enumerate(transfer_specs, start=1):
                    if item_index >= len(inventory_items) or location_index >= len(locations):
                        continue
                    source_item = inventory_items[item_index]
                    destination = locations[location_index]
                    if destination.id == source_item.location_id:
                        continue
                    if source_item.quantity < qty:
                        qty = max(1, source_item.quantity // 2)
                    if qty <= 0:
                        continue

                    destination_item = (
                        db.query(InventoryItem)
                        .filter(
                            InventoryItem.location_id == destination.id,
                            InventoryItem.sku == source_item.sku,
                        )
                        .first()
                    )
                    if destination_item:
                        destination_item.quantity += qty
                    else:
                        destination_item = InventoryItem(
                            sku=source_item.sku,
                            product_name=source_item.product_name,
                            category=source_item.category,
                            quantity=qty,
                            reorder_level=source_item.reorder_level,
                            location_id=destination.id,
                        )
                        db.add(destination_item)
                        db.flush()

                    source_item.quantity -= qty

                    transfers.append(
                        Transfer(
                            transfer_number=f"TRF-{index:04d}",
                            inventory_item_id=source_item.id,
                            destination_inventory_id=destination_item.id,
                            from_location_id=source_item.location_id,
                            to_location_id=destination.id,
                            quantity=qty,
                            status="completed",
                            note=note,
                            created_at=datetime.utcnow() - timedelta(days=index),
                            created_by_id=admin_user.id,
                        )
                    )

                if transfers:
                    db.add_all(transfers)
                    db.commit()
    finally:
        db.close()
