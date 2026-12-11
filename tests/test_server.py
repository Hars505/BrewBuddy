import json
import threading
import urllib.error
import urllib.request

import pytest


@pytest.fixture
def running_server(monkeypatch, tmp_path):
    import server
    import llm_client

    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", tmp_path / "ledger.json")
    dist_dir = tmp_path / "dist"
    dist_dir.mkdir()
    (dist_dir / "index.html").write_text("<html><body>Daily Brew</body></html>", encoding="utf-8")

    httpd = server.create_server(host="127.0.0.1", port=0, static_dir=str(dist_dir))
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}"
    finally:
        httpd.shutdown()
        httpd.server_close()


def _request(url: str, payload: dict | None = None):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method="POST" if payload is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode("utf-8"))


def test_health_endpoint_returns_200(running_server):
    status, body = _request(f"{running_server}/api/health")
    assert status == 200
    assert body["status"] == "ok"


def test_chat_empty_question_returns_400(running_server):
    status, body = _request(f"{running_server}/api/chat", {"question": "   "})
    assert status == 400
    assert "error" in body


def test_chat_rule_route_succeeds_even_without_api_keys(running_server, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    status, body = _request(f"{running_server}/api/chat", {"question": "Where is my order?"})
    assert status == 200
    assert body["route"] == "rule_order_status"
    assert body["input_tokens"] == 0


def test_chat_missing_keys_returns_503_on_llm_route(running_server, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    status, body = _request(f"{running_server}/api/chat", {"question": "Tell me about Daily Brew caffeine"})
    assert status == 503
    assert "error" in body


def test_regions_endpoint_returns_in_and_ae(running_server):
    status, body = _request(f"{running_server}/api/regions")
    assert status == 200
    assert "IN" in body["countries"]
    assert "AE" in body["countries"]


def test_chat_accepts_region_ae(running_server):
    status, body = _request(f"{running_server}/api/chat", {"question": "Where is my order?", "region": "AE"})
    assert status == 200
    assert body["route"] == "rule_order_status"
    assert "dubai@dailybrew.ae" in body["answer"]
