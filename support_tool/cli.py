"""Command-line interface for Daily Brew's internal support lookup and ticket triage."""

from __future__ import annotations

import argparse
from support_tool.store import DEFAULT_REFERENCE_TIME, SupportStore


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Daily Brew Support Orders & Tickets CLI")
    parser.add_argument("--ref-time", default=DEFAULT_REFERENCE_TIME, help="Reference ISO timestamp for >7d flags")
    sub = parser.add_subparsers(dest="command", required=True)

    p_search = sub.add_parser("search", help="Search customer orders by phone, order ID, or AWB")
    p_search.add_argument("query", help="Phone number, order_id (DB10231), or AWB (DL883201)")

    sub.add_parser("tickets", help="Show open tickets with latest order, suggested replies, and flags")
    sub.add_parser("flags", help="Show orders shipped >7 days ago and multi-open-ticket customers")

    p_reply = sub.add_parser("reply", help="Send an edited reply for a ticket ID")
    p_reply.add_argument("ticket_id", help="Ticket ID (e.g. T501)")
    p_reply.add_argument("message", help="Final edited reply message")

    args = parser.parse_args(argv)
    store = SupportStore()

    if args.command == "search":
        res = store.search_orders(args.query, reference_time=args.ref_time)
        orders = res["orders"]
        if not orders:
            print(f"No orders found matching {args.query!r}.")
            return 0
        print(f"Found {len(orders)} order(s) for {', '.join(res['matched_phones'])} (newest first):")
        for o in orders:
            flags = []
            if o["delayed_shipment"]:
                flags.append("FLAG:SHIPPED>7D")
            if o["multi_open_tickets"]:
                flags.append(f"FLAG:OPEN_TICKETS={o['open_ticket_count']}")
            flag_str = f" [{' | '.join(flags)}]" if flags else ""
            print(
                f"  {o['created_at']} | {o['order_id']} | {o['status'].upper()} | "
                f"{o['courier'] or '-'} {o['awb'] or '-'} | {o['items']} | Rs.{o['total']}{flag_str}"
            )
        return 0

    if args.command == "tickets":
        data = store.list_open_tickets(reference_time=args.ref_time)
        print(f"Open tickets: {data['summary']['open_tickets']} | Delayed >7d shipments: {data['summary']['delayed_shipments']}")
        for t in data["tickets"]:
            flags = []
            if t["delayed_shipment"]:
                flags.append("SHIPPED>7D")
            if t["multi_open_tickets"]:
                flags.append(f"MULTI_OPEN_TICKETS({t['open_ticket_count']})")
            latest = t["latest_order"]
            latest_str = f"{latest['order_id']} ({latest['status']})" if latest else "NO ORDER"
            print(f"\n[{t['ticket_id']}] {t['customer_phone']} via {t['channel']} | Flags: {', '.join(flags) or 'none'}")
            print(f"  Customer msg : {t['message']}")
            print(f"  Latest order : {latest_str}")
            print(f"  Suggested    : {t['suggested_reply']}")
        return 0

    if args.command == "flags":
        delayed = store.list_delayed_shipments(reference_time=args.ref_time)
        tickets = store.list_open_tickets(reference_time=args.ref_time)
        print(f"Shipped >7 days ago & not delivered ({len(delayed)}):")
        for o in delayed[:15]:
            print(f"  {o['order_id']} | {o['customer_phone']} | {o['created_at']} | {o['courier']} {o['awb']}")
        multi = {
            t["customer_phone"]: t["open_ticket_count"]
            for t in tickets["tickets"]
            if t["multi_open_tickets"]
        }
        print(f"\nCustomers with >1 open ticket ({len(multi)}):")
        for phone, cnt in multi.items():
            print(f"  {phone}: {cnt} open tickets")
        return 0

    if args.command == "reply":
        out = store.send_reply(args.ticket_id, args.message)
        print(f"Replied to {out['ticket_id']} at {out['replied_at']}: {out['agent_reply']}")
        return 0

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
