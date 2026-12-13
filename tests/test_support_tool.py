import csv
import json
import threading
import urllib.error
import urllib.request
from pathlib import Path

import pytest

from support_tool.generate_data import generate_csv_datasets
from support_tool.store import SupportStore, build_suggested_reply


def test_generated_csvs_contain_seed_rows_and_1000_orders(tmp_path):
    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    n_o, n_t = generate_csv_datasets(o_csv, t_csv, total_orders=1000, seed=42)
    assert n_o == 1000
    assert n_t >= 6

    with o_csv.open(encoding="utf-8") as fh:
        orders = list(csv.DictReader(fh))
    assert len(orders) == 1000
    assert orders[0]["order_id"] == "DB10231"
    assert orders[2]["status"] == "packed"
    assert orders[2]["courier"] == ""
    assert orders[3]["order_id"] == "DB10234"


def test_search_by_phone_order_id_or_awb_returns_all_customer_orders_newest_first(tmp_path):
    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    generate_csv_datasets(o_csv, t_csv, total_orders=50, seed=42)
    store = SupportStore(orders_csv=o_csv, tickets_csv=t_csv, db_path=":memory:")

    by_phone = store.search_orders("9876500011")["orders"]
    by_order = store.search_orders("DB10231")["orders"]
    by_awb = store.search_orders("dl883201")["orders"]

    for group in (by_phone, by_order, by_awb):
        ids = [o["order_id"] for o in group]
        assert ids[:2] == ["DB10233", "DB10231"]  # 2026-11-25 newest before 2026-11-20


def test_flags_delayed_shipped_over_7_days_and_multi_open_tickets(tmp_path):
    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    generate_csv_datasets(o_csv, t_csv, total_orders=50, seed=42)
    store = SupportStore(orders_csv=o_csv, tickets_csv=t_csv, db_path=":memory:")

    delayed_ids = {o["order_id"] for o in store.list_delayed_shipments(reference_time="2026-11-26T18:00:00")}
    # DB10235 shipped 2026-11-15 (>7 days before Nov 26)
    assert "DB10235" in delayed_ids
    # DB10231 shipped 2026-11-20 (6 days) -> not >7d
    assert "DB10231" not in delayed_ids
    # DB10234 is returned -> not flagged as delayed shipped
    assert "DB10234" not in delayed_ids

    open_data = store.list_open_tickets(reference_time="2026-11-26T18:00:00")
    by_tid = {t["ticket_id"]: t for t in open_data["tickets"]}
    assert by_tid["T501"]["multi_open_tickets"] is True
    assert by_tid["T501"]["open_ticket_count"] == 2
    assert by_tid["T504"]["delayed_shipment"] is True
    assert by_tid["T504"]["multi_open_tickets"] is True


def test_suggested_replies_handle_all_four_statuses():
    for status, expected_phrase in [
        ("packed", "freshly packed"),
        ("shipped", "AWB"),
        ("delivered", "delivered"),
        ("returned", "returned"),
    ]:
        order = {
            "order_id": "DB10999",
            "customer_name": "Asha R",
            "status": status,
            "courier": "Delhivery",
            "awb": "DL123456",
            "pincode": "560034",
            "items": "Cold Brew 6-pack x1",
            "total": 540,
        }
        msg = build_suggested_reply({"ticket_id": "T999"}, order, delayed_shipment=False)
        assert expected_phrase in msg

    delayed_msg = build_suggested_reply(
        {"ticket_id": "T999"},
        {
            "order_id": "DB10235",
            "customer_name": "Kabir V",
            "status": "shipped",
            "courier": "BlueDart",
            "awb": "BD999000",
            "pincode": "500081",
            "items": "Hazelnut Cold Brew",
            "total": 590,
        },
        delayed_shipment=True,
    )
    assert "over 7 days ago" in delayed_msg


def test_editable_reply_persists_to_sqlite_and_csv(tmp_path):
    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    generate_csv_datasets(o_csv, t_csv, total_orders=30, seed=42)
    store = SupportStore(orders_csv=o_csv, tickets_csv=t_csv, db_path=tmp_path / "test.db")

    res = store.send_reply("T502", "Edited reply: refund initiated for DB10234.")
    assert res["status"] == "replied"
    open_ids = {t["ticket_id"] for t in store.list_open_tickets()["tickets"]}
    assert "T502" not in open_ids

    with t_csv.open(encoding="utf-8") as fh:
        rows = {r["ticket_id"]: r for r in csv.DictReader(fh)}
    assert rows["T502"]["status"] == "replied"
    assert "refund initiated" in rows["T502"]["agent_reply"]


def test_support_http_endpoints(tmp_path):
    import server
    from support_tool.store import SupportStore

    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    generate_csv_datasets(o_csv, t_csv, total_orders=40, seed=42)
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<html><body>OK</body></html>", encoding="utf-8")

    iso_store = SupportStore(orders_csv=o_csv, tickets_csv=t_csv, db_path=tmp_path / "srv.db")
    httpd = server.create_server(host="127.0.0.1", port=0, static_dir=str(dist), support_store=iso_store)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/support", timeout=5) as resp:
            assert resp.status == 200
            assert "Daily Brew Support Desk" in resp.read().decode("utf-8")

        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/support/search?q=DB10231", timeout=5) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            assert resp.status == 200
            assert len(body["orders"]) >= 2

        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/support/tickets", timeout=5) as resp:
            tbody = json.loads(resp.read().decode("utf-8"))
            assert resp.status == 200
            assert tbody["summary"]["open_tickets"] >= 1

        req = urllib.request.Request(
            f"http://127.0.0.1:{port}/api/support/reply",
            data=json.dumps({"ticket_id": "T501", "reply_text": "Edited via dashboard test."}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            rbody = json.loads(resp.read().decode("utf-8"))
            assert resp.status == 200
            assert rbody["status"] == "replied"
            assert rbody["agent_reply"] == "Edited via dashboard test."
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_explain_query_plan_uses_btree_indexes(tmp_path):
    o_csv = tmp_path / "orders.csv"
    t_csv = tmp_path / "tickets.csv"
    generate_csv_datasets(o_csv, t_csv, total_orders=50, seed=42)
    store = SupportStore(orders_csv=o_csv, tickets_csv=t_csv, db_path=tmp_path / "idx.db")

    search_plan = [
        r["detail"]
        for r in store.conn.execute(
            """
            EXPLAIN QUERY PLAN
            SELECT customer_phone FROM orders WHERE customer_phone = ?
            UNION
            SELECT customer_phone FROM orders WHERE order_id = ?
            UNION
            SELECT customer_phone FROM orders WHERE awb = ?
            """,
            ("9876500011", "DB10231", "dl883201"),
        ).fetchall()
    ]
    assert not any("SCAN orders" in d for d in search_plan), search_plan
    assert any("idx_orders_phone_created" in d for d in search_plan), search_plan
    assert any("idx_orders_awb" in d for d in search_plan), search_plan

    delayed_plan = [
        r["detail"]
        for r in store.conn.execute(
            "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE status = 'shipped' AND created_at < ? ORDER BY created_at ASC",
            ("2026-11-19T18:00:00",),
        ).fetchall()
    ]
    assert any("idx_orders_status_created" in d for d in delayed_plan), delayed_plan
    assert not any("SCAN orders" in d for d in delayed_plan), delayed_plan
