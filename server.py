"""Zero-framework stdlib HTTP server serving /api/chat, /api/regions, /api/health, and frontend/dist/."""

from __future__ import annotations

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from llm_client import BudgetExceededError, MissingCredentialsError
from urllib.parse import parse_qs

from optimized import BrewBuddyPipeline
from support_tool.store import SupportStore


class _AppState:
    def __init__(self, static_dir: Path, support_store: SupportStore | None = None) -> None:
        self.static_dir = static_dir.resolve()
        self.pipeline = BrewBuddyPipeline()
        self.support = support_store or SupportStore()


def _make_handler(state: _AppState):
    class DailyBrewHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            pass

        def _send_json(self, status: int, payload: dict[str, Any]) -> None:
            raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()
            self.wfile.write(raw)

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path == "/api/health":
                self._send_json(200, {"status": "ok"})
                return
            if parsed.path == "/api/regions":
                self._send_json(200, state.pipeline.regions)
                return
            if parsed.path == "/support":
                dash = Path(__file__).resolve().parent / "support_tool" / "dashboard.html"
                data = dash.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if parsed.path == "/api/support/search":
                qs = parse_qs(parsed.query)
                query = qs.get("q", [""])[0]
                self._send_json(200, state.support.search_orders(query))
                return
            if parsed.path == "/api/support/tickets":
                self._send_json(200, state.support.list_open_tickets())
                return

            rel = parsed.path.lstrip("/") or "index.html"
            target = (state.static_dir / rel).resolve()
            if not target.is_relative_to(state.static_dir) or not target.is_file():
                target = state.static_dir / "index.html"
            if not target.is_file():
                self._send_json(404, {"error": "Frontend build not found. Run: cd frontend && npm run build"})
                return

            ctype, _ = mimetypes.guess_type(str(target))
            data = target.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", f"{ctype or 'application/octet-stream'}")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path not in {"/api/chat", "/api/support/reply"}:
                self._send_json(404, {"error": "Not found"})
                return

            length = int(self.headers.get("Content-Length", "0") or 0)
            raw_body = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(raw_body.decode("utf-8"))
            except json.JSONDecodeError:
                self._send_json(400, {"error": "Invalid JSON body"})
                return

            if parsed.path == "/api/support/reply":
                ticket_id = str(body.get("ticket_id", "")).strip()
                reply_text = str(body.get("reply_text", "")).strip()
                try:
                    self._send_json(200, state.support.send_reply(ticket_id, reply_text))
                except ValueError as exc:
                    self._send_json(400, {"error": str(exc)})
                except KeyError as exc:
                    self._send_json(404, {"error": str(exc)})
                return

            question = str(body.get("question", "")).strip()
            if not question:
                self._send_json(400, {"error": "Question must not be empty"})
                return
            region = str(body.get("region", "IN")).strip().upper() or "IN"
            history = body.get("history")

            try:
                result = state.pipeline.answer(question, region=region, history=history)
                self._send_json(200, result)
            except MissingCredentialsError as exc:
                self._send_json(503, {"error": str(exc)})
            except BudgetExceededError as exc:
                self._send_json(429, {"error": str(exc)})
            except Exception as exc:  # noqa: BLE001
                self._send_json(502, {"error": f"Assistant error: {exc}"})

    return DailyBrewHandler


def create_server(
    host: str = "127.0.0.1",
    port: int = 8000,
    static_dir: str = "frontend/dist",
    support_store: SupportStore | None = None,
) -> ThreadingHTTPServer:
    state = _AppState(Path(static_dir), support_store=support_store)
    return ThreadingHTTPServer((host, port), _make_handler(state))


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "127.0.0.1")
    httpd = create_server(host=host, port=port)
    print(f"Daily Brew running at http://{host}:{port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        httpd.shutdown()
