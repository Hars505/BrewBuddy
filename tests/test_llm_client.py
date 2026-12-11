import json
import pytest


def test_call_llm_returns_3_tuple(monkeypatch, tmp_path):
    import llm_client

    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setenv("PRIMARY_PROVIDER", "gemini")
    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", tmp_path / "ledger.json")

    def fake_gemini(model: str, system: str, user: str):
        return ("Cold brew lasts 7 days.", 120, 18)

    monkeypatch.setattr(llm_client, "_invoke_gemini", fake_gemini)
    text, tok_in, tok_out = llm_client.call_llm("sys", "how long?")
    assert text == "Cold brew lasts 7 days."
    assert tok_in == 120
    assert tok_out == 18


def test_failover_gemini_to_xai_and_groq_on_error(monkeypatch, tmp_path):
    import llm_client

    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("XAI_API_KEY", "test-xai-key")
    monkeypatch.setenv("GROQ_API_KEY", "test-groq-key")
    monkeypatch.setenv("PRIMARY_PROVIDER", "gemini")
    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", tmp_path / "ledger.json")

    def failing_gemini(model: str, system: str, user: str):
        raise RuntimeError("429 RESOURCE_EXHAUSTED")

    def ok_xai(model: str, system: str, user: str):
        return ("Steep 12-16 hours.", 85, 12)

    monkeypatch.setattr(llm_client, "_invoke_gemini", failing_gemini)
    monkeypatch.setattr(llm_client, "_invoke_xai", ok_xai)

    meta = llm_client.call_llm_with_meta("sys", "how to brew?", tier="lite")
    assert meta["provider"] == "xai"
    assert meta["text"] == "Steep 12-16 hours."
    assert meta["input_tokens"] == 85
    assert meta["output_tokens"] == 12
    assert meta["cost_inr"] >= 0.0


def test_budget_guard_aborts_at_100_inr(monkeypatch, tmp_path):
    import llm_client

    ledger = tmp_path / "ledger.json"
    ledger.write_text(json.dumps({"total_inr": 100.0, "calls": []}), encoding="utf-8")

    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("BUDGET_CAP_INR", "100")
    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", ledger)

    called = False

    def should_not_run(model: str, system: str, user: str):
        nonlocal called
        called = True
        return ("nope", 1, 1)

    monkeypatch.setattr(llm_client, "_invoke_gemini", should_not_run)

    with pytest.raises(llm_client.BudgetExceededError):
        llm_client.call_llm_with_meta("sys", "hello", tier="lite")
    assert called is False


def test_missing_credentials_raises_clean_error(monkeypatch, tmp_path):
    import llm_client

    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", tmp_path / "ledger.json")

    with pytest.raises(llm_client.MissingCredentialsError):
        llm_client.call_llm_with_meta("sys", "hello", tier="lite")


def test_baseline_answer_loads_all_18_kb_files(monkeypatch, tmp_path):
    import baseline
    import llm_client

    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setattr(llm_client, "SPEND_LEDGER_PATH", tmp_path / "ledger.json")

    captured = {}

    def fake_gemini(model: str, system: str, user: str):
        captured["system"] = system
        return ("Finish within 7 days.", 400, 10)

    monkeypatch.setattr(llm_client, "_invoke_gemini", fake_gemini)
    res = baseline.answer("How long does cold brew last?")
    assert "kb-001" in captured["system"]
    assert "kb-018" in captured["system"]
    assert res["input_tokens"] == 400
    assert res["output_tokens"] == 10
