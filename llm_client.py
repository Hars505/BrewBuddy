"""Shared Gemini + xAI Grok + Groq failover client with token accounting and INR spend guard."""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

USD_TO_INR = 85.0
SPEND_LEDGER_PATH = Path("eval/.spend_ledger.json")

# Published pay-as-you-go reference rates (USD per 1M tokens: (input_usd, output_usd)).
MODEL_PRICING_USD_PER_1M: dict[str, tuple[float, float]] = {
    "gemini-3-flash-preview": (0.50, 3.00),
    "gemini-3.5-flash": (1.50, 9.00),
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-flash-latest": (0.50, 3.00),
    "gemini-flash-lite-latest": (0.10, 0.40),
    "gemini-2.5-flash": (0.30, 2.50),
    "gemini-2.5-flash-lite": (0.10, 0.40),
    "grok-3-mini": (0.30, 0.50),
    "grok-3": (3.00, 15.00),
    "openai/gpt-oss-120b": (0.15, 0.75),
    "openai/gpt-oss-20b": (0.075, 0.30),
}


class BudgetExceededError(RuntimeError):
    """Raised when cumulative tracked spend meets or exceeds BUDGET_CAP_INR."""


class MissingCredentialsError(RuntimeError):
    """Raised when no LLM provider API key is configured."""


def _clean_key(name: str) -> str:
    val = os.getenv(name, "").strip()
    if not val or val.startswith("your_"):
        return ""
    return val


def _budget_cap_inr() -> float:
    try:
        return float(os.getenv("BUDGET_CAP_INR", "100"))
    except ValueError:
        return 100.0


def estimate_cost_inr(model: str, input_tokens: int, output_tokens: int) -> float:
    """Compute estimated INR cost from published USD-per-1M-token rates."""
    in_usd, out_usd = MODEL_PRICING_USD_PER_1M.get(model, (0.50, 3.00))
    usd = (input_tokens * in_usd + output_tokens * out_usd) / 1_000_000.0
    return round(usd * USD_TO_INR, 6)


def _read_ledger() -> dict[str, Any]:
    if not SPEND_LEDGER_PATH.exists():
        return {"total_inr": 0.0, "calls": []}
    try:
        return json.loads(SPEND_LEDGER_PATH.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"total_inr": 0.0, "calls": []}


def _record_ledger(provider: str, model: str, input_tokens: int, output_tokens: int, cost_inr: float) -> None:
    ledger = _read_ledger()
    ledger["total_inr"] = round(float(ledger.get("total_inr", 0.0)) + cost_inr, 6)
    calls = ledger.get("calls", [])
    calls.append({
        "provider": provider,
        "model": model,
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cost_inr": cost_inr,
    })
    ledger["calls"] = calls[-200:]
    SPEND_LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)
    SPEND_LEDGER_PATH.write_text(json.dumps(ledger, indent=2), encoding="utf-8")


def _model_for(provider: str, tier: str) -> str:
    if provider == "gemini":
        if tier == "lite":
            return os.getenv("GEMINI_LITE_MODEL", "gemini-3.5-flash-lite")
        return os.getenv("GEMINI_STRONG_MODEL", "gemini-3-flash-preview")
    if provider == "xai":
        if tier == "lite":
            return os.getenv("XAI_LITE_MODEL", "grok-3-mini")
        return os.getenv("XAI_STRONG_MODEL", "grok-3-mini")
    if tier == "lite":
        return os.getenv("GROQ_LITE_MODEL", "openai/gpt-oss-20b")
    return os.getenv("GROQ_STRONG_MODEL", "openai/gpt-oss-120b")


def _invoke_gemini(model: str, system: str, user: str) -> tuple[str, int, int]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = json.dumps({
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": user}]}],
        "generationConfig": {"temperature": 0.2},
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "X-goog-api-key": _clean_key("GEMINI_API_KEY"),
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="ignore")[:300]
        raise RuntimeError(f"Gemini HTTP {err.code}: {detail}") from err

    candidates = data.get("candidates", [])
    if not candidates:
        raise RuntimeError(f"Gemini returned no candidates: {data}")
    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(p.get("text", "") for p in parts).strip()
    usage = data.get("usageMetadata", {})
    in_tok = int(usage.get("promptTokenCount", 0) or 0)
    out_tok = int(usage.get("candidatesTokenCount", 0) or 0) + int(usage.get("thoughtsTokenCount", 0) or 0)
    return text, in_tok, out_tok


def _invoke_xai(model: str, system: str, user: str) -> tuple[str, int, int]:
    payload = json.dumps({
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.2,
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.x.ai/v1/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {_clean_key('XAI_API_KEY')}",
            "User-Agent": "daily-brew/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="ignore")[:300]
        raise RuntimeError(f"xAI HTTP {err.code}: {detail}") from err

    text = (data["choices"][0]["message"]["content"] or "").strip()
    usage = data.get("usage", {})
    in_tok = int(usage.get("prompt_tokens", 0) or 0)
    out_tok = int(usage.get("completion_tokens", 0) or 0)
    return text, in_tok, out_tok


def _invoke_groq(model: str, system: str, user: str) -> tuple[str, int, int]:
    from groq import Groq

    client = Groq(api_key=_clean_key("GROQ_API_KEY"))
    completion = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=0.2,
    )
    text = (completion.choices[0].message.content or "").strip()
    usage = getattr(completion, "usage", None)
    in_tok = int(getattr(usage, "prompt_tokens", 0) or 0)
    out_tok = int(getattr(usage, "completion_tokens", 0) or 0)
    return text, in_tok, out_tok


def _provider_order() -> list[str]:
    primary = os.getenv("PRIMARY_PROVIDER", "gemini").strip().lower()
    all_providers = ["gemini", "xai", "groq"]
    if primary in all_providers:
        order = [primary] + [p for p in all_providers if p != primary]
    else:
        order = all_providers

    key_map = {"gemini": "GEMINI_API_KEY", "xai": "XAI_API_KEY", "groq": "GROQ_API_KEY"}
    return [p for p in order if _clean_key(key_map[p])]


def call_llm_with_meta(system: str, user: str, tier: str = "strong") -> dict[str, Any]:
    """Call primary provider with automatic failover across configured providers and spend guard."""
    ledger = _read_ledger()
    cap = _budget_cap_inr()
    if float(ledger.get("total_inr", 0.0)) >= cap:
        raise BudgetExceededError(f"Estimated spend ledger reached ₹{cap:.2f} limit.")

    providers = _provider_order()
    if not providers:
        raise MissingCredentialsError(
            "Configure GEMINI_API_KEY, XAI_API_KEY, or GROQ_API_KEY in .env to enable live LLM calls."
        )

    invokers = {"gemini": _invoke_gemini, "xai": _invoke_xai, "groq": _invoke_groq}
    attempts: list[tuple[str, str]] = []
    for provider in providers:
        attempts.append((provider, _model_for(provider, tier)))
    # If strong tier fails everywhere and gemini is available, fall back to gemini lite model
    if "gemini" in providers and tier == "strong":
        lite_m = _model_for("gemini", "lite")
        if ("gemini", lite_m) not in attempts:
            attempts.append(("gemini", lite_m))

    errors: list[str] = []
    for provider, model in attempts:
        try:
            text, in_tok, out_tok = invokers[provider](model, system, user)
            cost_inr = estimate_cost_inr(model, in_tok, out_tok)
            _record_ledger(provider, model, in_tok, out_tok, cost_inr)
            return {
                "text": text,
                "input_tokens": in_tok,
                "output_tokens": out_tok,
                "provider": provider,
                "model": model,
                "cost_inr": cost_inr,
            }
        except Exception as exc:  # noqa: BLE001 — intentional failover across providers
            errors.append(f"{provider}({model}): {exc}")

    raise RuntimeError("All configured LLM providers failed: " + " | ".join(errors))


def call_llm(system: str, user: str) -> tuple[str, int, int]:
    """3-tuple interface required by untouched baseline.py."""
    res = call_llm_with_meta(system, user, tier="strong")
    return res["text"], res["input_tokens"], res["output_tokens"]
