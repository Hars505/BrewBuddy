"""Deterministic data generator producing 1,000 realistic orders and support tickets."""

from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

SEED_ORDERS = [
    ["DB10231", "9876500011", "Asha R", "2026-11-20T10:12:00", "shipped", "Delhivery", "DL883201", "560034", "Cold Brew 6-pack x1", "540"],
    ["DB10232", "9876500022", "Rohit K", "2026-11-21T14:40:00", "delivered", "BlueDart", "BD772110", "400050", "Beans 250g x2", "798"],
    ["DB10233", "9876500011", "Asha R", "2026-11-25T09:05:00", "packed", "", "", "560034", "Instant Coffee x3", "747"],
    ["DB10234", "9876500033", "Meera S", "2026-11-18T18:22:00", "returned", "Delhivery", "DL883355", "110017", "Cold Brew 6-pack x1", "540"],
]

SEED_TICKETS = [
    ["T501", "9876500011", "2026-11-26T11:00:00", "whatsapp", "where is my order??", "open"],
    ["T502", "9876500033", "2026-11-26T12:30:00", "email", "I never got my coffee, refund please", "open"],
]

FIRST_NAMES = [
    "Aarav", "Ananya", "Vikram", "Priya", "Karan", "Sneha", "Nikhil", "Pooja",
    "Siddharth", "Neha", "Aditya", "Kavya", "Rohan", "Divya", "Arjun", "Tanvi",
]
LAST_INITIALS = ["M", "S", "K", "P", "R", "N", "V", "B", "G", "T"]
PINCODES = ["560034", "400050", "110017", "500081", "600001", "411001", "380015", "700019"]
COURIERS = [("Delhivery", "DL"), ("BlueDart", "BD"), ("Xpressbees", "XB")]
SKUS = [
    ("Cold Brew 6-pack x1", 540),
    ("Hazelnut Cold Brew 6-pack x1", 590),
    ("Cold Brew 6-pack x2", 1080),
    ("Beans 250g x2", 798),
    ("Instant Coffee x3", 747),
]
CHANNELS = ["whatsapp", "email", "instagram"]
TICKET_MESSAGES = [
    "where is my order??",
    "courier tracking hasn't updated for days",
    "please share my AWB number",
    "need delivery update before weekend",
    "packet shows returned on tracking, please help",
    "when will my packed order dispatch?",
]


def generate_csv_datasets(
    orders_path: Path | str = "orders.csv",
    tickets_path: Path | str = "tickets.csv",
    total_orders: int = 1000,
    seed: int = 42,
) -> tuple[int, int]:
    """Write deterministic realistic orders.csv (~1,000 rows) and tickets.csv."""
    rng = random.Random(seed)
    orders_file = Path(orders_path)
    tickets_file = Path(tickets_path)

    # Pool of 360 recurring customer profiles so many customers have multiple orders
    customers = []
    used_phones = {"9876500011", "9876500022", "9876500033"}
    customers.append(("9876500011", "Asha R", "560034"))
    customers.append(("9876500022", "Rohit K", "400050"))
    customers.append(("9876500033", "Meera S", "110017"))
    while len(customers) < 360:
        phone = f"98{rng.randint(10000000, 99999999)}"
        if phone in used_phones:
            continue
        used_phones.add(phone)
        name = f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_INITIALS)}"
        customers.append((phone, name, rng.choice(PINCODES)))

    # Add delayed >7-day shipped anchor order for 9876500044 (relative to 2026-11-26)
    customers[3] = ("9876500044", "Kabir V", "500081")

    base_ref = datetime(2026, 11, 26, 12, 0, 0)
    rows = list(SEED_ORDERS)

    for idx in range(len(SEED_ORDERS), total_orders):
        order_num = 10231 + idx
        order_id = f"DB{order_num}"

        if idx == 4:
            # Explicit >7d stale shipped example for easy demo/verification
            phone, name, pin = customers[3]
            created = datetime(2026, 11, 15, 9, 30, 0)
            status = "shipped"
        else:
            phone, name, pin = rng.choice(customers)
            days_ago = rng.randint(0, 26)
            seconds_offset = rng.randint(0, 43000)
            created = base_ref - timedelta(days=days_ago, seconds=seconds_offset)
            roll = rng.random()
            if days_ago <= 2 and roll < 0.55:
                status = "packed"
            elif days_ago <= 12 and roll < 0.35:
                status = "shipped"
            elif roll < 0.9:
                status = "delivered"
            else:
                status = "returned"

        if status == "packed":
            courier, awb = "", ""
        else:
            courier, prefix = rng.choice(COURIERS)
            awb = f"{prefix}{880000 + idx * 7}"

        sku_name, price = rng.choice(SKUS)
        rows.append([
            order_id,
            phone,
            name,
            created.strftime("%Y-%m-%dT%H:%M:%S"),
            status,
            courier,
            awb,
            pin,
            sku_name,
            str(price),
        ])

    with orders_file.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow([
            "order_id", "customer_phone", "customer_name", "created_at",
            "status", "courier", "awb", "pincode", "items", "total",
        ])
        writer.writerows(rows)

    ticket_rows = list(SEED_TICKETS)
    # Add second open ticket for Asha R (9876500011) and multi-tickets for Kabir V (9876500044)
    extra_tickets = [
        ["T503", "9876500011", "2026-11-26T14:15:00", "email", "Still waiting on tracking link for DB10233", "open"],
        ["T504", "9876500044", "2026-11-25T16:40:00", "whatsapp", "My order shipped on Nov 15 and still not here", "open"],
        ["T505", "9876500044", "2026-11-26T10:20:00", "whatsapp", "Following up on delayed shipment please check", "open"],
        ["T506", "9876500022", "2026-11-24T13:10:00", "email", "Confirming delivery at security gate", "open"],
    ]
    ticket_rows.extend(extra_tickets)

    for t_idx in range(len(ticket_rows), 36):
        t_id = f"T{501 + t_idx}"
        cust_phone = rows[rng.randint(4, len(rows) - 1)][1]
        t_dt = base_ref - timedelta(hours=rng.randint(1, 96))
        t_status = "open" if t_idx < 24 else "closed"
        ticket_rows.append([
            t_id,
            cust_phone,
            t_dt.strftime("%Y-%m-%dT%H:%M:%S"),
            rng.choice(CHANNELS),
            rng.choice(TICKET_MESSAGES),
            t_status,
        ])

    with tickets_file.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(["ticket_id", "customer_phone", "created_at", "channel", "message", "status"])
        writer.writerows(ticket_rows)

    return len(rows), len(ticket_rows)


if __name__ == "__main__":
    n_orders, n_tickets = generate_csv_datasets()
    print(f"Generated {n_orders} orders in orders.csv and {n_tickets} tickets in tickets.csv")
