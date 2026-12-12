"""SQLite-backed B-tree indexed orders & tickets support query store."""

from __future__ import annotations

import csv
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any

DEFAULT_REFERENCE_TIME = "2026-11-26T18:00:00"
STALE_SHIPPED_DAYS = 7


def _parse_iso(ts: str) -> datetime:
    return datetime.fromisoformat(ts.strip())


def is_delayed_shipment(order: dict[str, Any], reference_time: str = DEFAULT_REFERENCE_TIME) -> bool:
    """True when order status is 'shipped' and created more than 7 days before reference_time."""
    if str(order.get("status", "")).lower() != "shipped":
        return False
    try:
        created_dt = _parse_iso(str(order["created_at"]))
        ref_dt = _parse_iso(reference_time)
    except ValueError:
        return False
    return (ref_dt - created_dt).total_seconds() > STALE_SHIPPED_DAYS * 86400


def build_suggested_reply(
    ticket: dict[str, Any],
    latest_order: dict[str, Any] | None,
    delayed_shipment: bool = False,
) -> str:
    """Draft an editable support response tailored to the customer's latest order status."""
    if not latest_order:
        return (
            "Hi there, thank you for reaching out to Daily Brew. We could not find an order "
            "linked to your phone number yet—please share your Order ID (e.g. DB10231) so we can check right away."
        )

    name = latest_order.get("customer_name") or "there"
    oid = latest_order["order_id"]
    status = str(latest_order.get("status", "")).lower()
    courier = latest_order.get("courier") or "our courier partner"
    awb = latest_order.get("awb") or "pending"
    pincode = latest_order.get("pincode") or "your pincode"
    items = latest_order.get("items") or "your Daily Brew items"
    total = latest_order.get("total") or 0

    if status == "packed":
        return (
            f"Hi {name}, your order {oid} ({items}) is freshly packed and queued for courier pickup. "
            f"Orders dispatch within 1–2 business days and we will send your tracking link as soon as it scans."
        )
    if status == "shipped":
        if delayed_shipment:
            return (
                f"Hi {name}, we noticed your order {oid} shipped via {courier} (AWB {awb}) over 7 days ago "
                f"and is still not marked delivered. We are escalating this with {courier} now and will issue a free "
                f"chilled replacement or full refund of ₹{total} if tracking does not move within 24 hours."
            )
        return (
            f"Hi {name}, your order {oid} ({items}) has shipped via {courier} (AWB {awb}) to pincode {pincode}. "
            f"Standard delivery takes 3–7 business days depending on your pin code."
        )
    if status == "delivered":
        return (
            f"Hi {name}, our records show order {oid} via {courier} (AWB {awb}) was delivered at pincode {pincode}. "
            f"Please let us know if someone at home/security collected it—if not, reply here so we can open an urgent {courier} check."
        )
    if status == "returned":
        return (
            f"Hi {name}, your order {oid} ({items}) via {courier} (AWB {awb}) was returned to our warehouse. "
            f"Would you prefer a fresh chilled re-dispatch to {pincode} or a full refund of ₹{total}?"
        )
    return f"Hi {name}, we are checking order {oid} ({status}) and will update you shortly."


class SupportStore:
    """SQLite B-Tree indexed lookup store synchronized from orders.csv and tickets.csv."""

    def __init__(
        self,
        orders_csv: Path | str = "orders.csv",
        tickets_csv: Path | str = "tickets.csv",
        db_path: Path | str = "support_tool/support.db",
    ) -> None:
        self.orders_csv = Path(orders_csv)
        self.tickets_csv = Path(tickets_csv)
        self.db_path = Path(db_path)
        self._last_sig: tuple[float, float] | None = None
        if str(self.db_path) != ":memory:":
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self._init_schema()
        self.sync_from_csv(force=True)

    def _init_schema(self) -> None:
        cur = self.conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS orders (
                order_id TEXT PRIMARY KEY,
                customer_phone TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL,
                courier TEXT NOT NULL,
                awb TEXT NOT NULL,
                pincode TEXT NOT NULL,
                items TEXT NOT NULL,
                total INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_orders_phone_created
                ON orders(customer_phone, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_orders_awb
                ON orders(awb);
            CREATE INDEX IF NOT EXISTS idx_orders_status_created
                ON orders(status, created_at);

            CREATE TABLE IF NOT EXISTS tickets (
                ticket_id TEXT PRIMARY KEY,
                customer_phone TEXT NOT NULL,
                created_at TEXT NOT NULL,
                channel TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL,
                agent_reply TEXT NOT NULL DEFAULT '',
                replied_at TEXT NOT NULL DEFAULT ''
            );
            CREATE INDEX IF NOT EXISTS idx_tickets_phone_status
                ON tickets(customer_phone, status);
            """
        )
        self.conn.commit()

    def _csv_signature(self) -> tuple[float, float]:
        o_m = self.orders_csv.stat().st_mtime if self.orders_csv.exists() else 0.0
        t_m = self.tickets_csv.stat().st_mtime if self.tickets_csv.exists() else 0.0
        return (o_m, t_m)

    def sync_from_csv(self, force: bool = False) -> None:
        sig = self._csv_signature()
        if not force and sig == self._last_sig:
            return
        cur = self.conn.cursor()
        if self.orders_csv.exists():
            cur.execute("DELETE FROM orders")
            with self.orders_csv.open(encoding="utf-8") as fh:
                reader = csv.DictReader(fh)
                cur.executemany(
                    """
                    INSERT INTO orders
                    (order_id, customer_phone, customer_name, created_at, status, courier, awb, pincode, items, total)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    [
                        (
                            r["order_id"].strip(),
                            r["customer_phone"].strip(),
                            r["customer_name"].strip(),
                            r["created_at"].strip(),
                            r["status"].strip().lower(),
                            r["courier"].strip(),
                            r["awb"].strip(),
                            r["pincode"].strip(),
                            r["items"].strip(),
                            int(r["total"]),
                        )
                        for r in reader
                    ],
                )
        if self.tickets_csv.exists():
            cur.execute("DELETE FROM tickets")
            with self.tickets_csv.open(encoding="utf-8") as fh:
                reader = csv.DictReader(fh)
                cur.executemany(
                    """
                    INSERT INTO tickets
                    (ticket_id, customer_phone, created_at, channel, message, status, agent_reply, replied_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    [
                        (
                            r["ticket_id"].strip(),
                            r["customer_phone"].strip(),
                            r["created_at"].strip(),
                            r["channel"].strip(),
                            r["message"].strip(),
                            r["status"].strip().lower(),
                            r.get("agent_reply", "").strip(),
                            r.get("replied_at", "").strip(),
                        )
                        for r in reader
                    ],
                )
        self.conn.commit()
        self._last_sig = self._csv_signature()

    def _open_ticket_counts(self) -> dict[str, int]:
        rows = self.conn.execute(
            "SELECT customer_phone, COUNT(*) AS cnt FROM tickets WHERE status = 'open' GROUP BY customer_phone"
        ).fetchall()
        return {r["customer_phone"]: int(r["cnt"]) for r in rows}

    def search_orders(
        self,
        query: str,
        reference_time: str = DEFAULT_REFERENCE_TIME,
    ) -> dict[str, Any]:
        """Look up by phone number, order ID, or AWB; return all customer orders newest first."""
        self.sync_from_csv()
        q = query.strip()
        if not q:
            return {"query": "", "matched_phones": [], "orders": []}

        q_upper = q.upper()
        matched_rows = self.conn.execute(
            """
            SELECT DISTINCT customer_phone FROM orders
            WHERE customer_phone = ? OR UPPER(order_id) = ? OR UPPER(awb) = ?
            """,
            (q, q_upper, q_upper),
        ).fetchall()
        phones = [r["customer_phone"] for r in matched_rows]
        if not phones:
            return {"query": q, "matched_phones": [], "orders": []}

        placeholders = ",".join("?" for _ in phones)
        order_rows = self.conn.execute(
            f"""
            SELECT * FROM orders
            WHERE customer_phone IN ({placeholders})
            ORDER BY created_at DESC
            """,
            phones,
        ).fetchall()

        open_counts = self._open_ticket_counts()
        orders = []
        for row in order_rows:
            d = dict(row)
            d["delayed_shipment"] = is_delayed_shipment(d, reference_time)
            d["open_ticket_count"] = open_counts.get(d["customer_phone"], 0)
            d["multi_open_tickets"] = d["open_ticket_count"] > 1
            orders.append(d)

        return {"query": q, "matched_phones": phones, "orders": orders}

    def list_open_tickets(self, reference_time: str = DEFAULT_REFERENCE_TIME) -> dict[str, Any]:
        """Return open tickets paired with customer latest order, editable suggested reply, and flags."""
        self.sync_from_csv()
        open_counts = self._open_ticket_counts()
        ticket_rows = self.conn.execute(
            "SELECT * FROM tickets WHERE status = 'open' ORDER BY created_at DESC"
        ).fetchall()

        enriched = []
        delayed_orders_count = int(
            sum(
                1
                for r in self.conn.execute("SELECT * FROM orders WHERE status = 'shipped'").fetchall()
                if is_delayed_shipment(dict(r), reference_time)
            )
        )
        multi_ticket_customers = [p for p, c in open_counts.items() if c > 1]

        for t_row in ticket_rows:
            t = dict(t_row)
            latest_row = self.conn.execute(
                """
                SELECT * FROM orders
                WHERE customer_phone = ?
                ORDER BY created_at DESC
                LIMIT 1
                """,
                (t["customer_phone"],),
            ).fetchone()
            latest_order = dict(latest_row) if latest_row else None
            delayed = is_delayed_shipment(latest_order, reference_time) if latest_order else False
            if latest_order:
                latest_order["delayed_shipment"] = delayed

            open_cnt = open_counts.get(t["customer_phone"], 0)
            t["open_ticket_count"] = open_cnt
            t["multi_open_tickets"] = open_cnt > 1
            t["delayed_shipment"] = delayed
            t["latest_order"] = latest_order
            t["suggested_reply"] = build_suggested_reply(t, latest_order, delayed_shipment=delayed)
            enriched.append(t)

        return {
            "tickets": enriched,
            "summary": {
                "open_tickets": len(enriched),
                "delayed_shipments": delayed_orders_count,
                "multi_open_ticket_customers": len(multi_ticket_customers),
                "reference_time": reference_time,
            },
        }

    def list_delayed_shipments(self, reference_time: str = DEFAULT_REFERENCE_TIME) -> list[dict[str, Any]]:
        """List all orders shipped > 7 days ago and still not delivered."""
        self.sync_from_csv()
        rows = self.conn.execute(
            "SELECT * FROM orders WHERE status = 'shipped' ORDER BY created_at ASC"
        ).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            if is_delayed_shipment(d, reference_time):
                d["delayed_shipment"] = True
                out.append(d)
        return out

    def send_reply(self, ticket_id: str, reply_text: str, timestamp: str | None = None) -> dict[str, Any]:
        """Record an edited support reply, mark the ticket replied, and persist to tickets.csv."""
        self.sync_from_csv()
        cleaned = reply_text.strip()
        if not cleaned:
            raise ValueError("Reply text must not be empty")
        tid = ticket_id.strip().upper()
        row = self.conn.execute(
            "SELECT * FROM tickets WHERE UPPER(ticket_id) = ?",
            (tid,),
        ).fetchone()
        if not row:
            raise KeyError(f"Ticket {ticket_id} not found")

        now_iso = timestamp or datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
        self.conn.execute(
            """
            UPDATE tickets
            SET status = 'replied', agent_reply = ?, replied_at = ?
            WHERE ticket_id = ?
            """,
            (cleaned, now_iso, row["ticket_id"]),
        )
        self.conn.commit()
        self._flush_tickets_csv()
        self._last_sig = self._csv_signature()
        return {
            "ticket_id": row["ticket_id"],
            "status": "replied",
            "agent_reply": cleaned,
            "replied_at": now_iso,
        }

    def _flush_tickets_csv(self) -> None:
        if not self.tickets_csv.exists():
            return
        rows = self.conn.execute("SELECT * FROM tickets ORDER BY ticket_id ASC").fetchall()
        with self.tickets_csv.open("w", newline="", encoding="utf-8") as fh:
            writer = csv.writer(fh)
            writer.writerow([
                "ticket_id", "customer_phone", "created_at", "channel",
                "message", "status", "agent_reply", "replied_at",
            ])
            for r in rows:
                writer.writerow([
                    r["ticket_id"], r["customer_phone"], r["created_at"], r["channel"],
                    r["message"], r["status"], r["agent_reply"], r["replied_at"],
                ])
