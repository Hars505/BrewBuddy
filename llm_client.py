"""Shared Gemini + Groq failover client with exact token accounting and INR spend guard."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

load_dotenv()

USD_TO_INR = 85.0
SPEND_LEDGER_PATH = Path("eval/.spend_ledger.json")

# Published pay-as-you-go reference rates (USD per 1M tokens: (input_usd, output_usd)).
# Actual dev/eval calls on free tiers cost ₹0; we use these rates to compute honest
# simulated cost per 1,000 questions and enforce the ₹100 ceiling.
MODEL_PRICING_USD_PER_1M: dict[str, tuple[float, float]] = {
    "gemini-2.5-flash": (0.30, 2.50),
    "gemini-2.5-flash-lite": (0.10, 0.40),
    "gemini-2.5-pro": (1.25, 10.00),
    "openai/gpt-oss-120b": (0.15, 0.75),
    "openai/gpt-oss-20b": (0.075, 0.30),
    "llama-3.3-70b-versatile": (0.59, 0.79),
    "llama-3.1-8b-instant": (0.05, 0.08),
}


class BudgetExceededError(RuntimeError):
    """Raised when cumulative tracked spend meets or exceeds BUDGET_CAP_INR."""


class MissingCredentialsError(RuntimeError):
    """Raised when neither GEMINI_API_KEY nor GROQ_API_KEY is configured."""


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
    in_usd, out_usd = MODEL_PRICING_USD_PER_1M.get(model, (0.30, 2.50))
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
            return os.getenv("GEMINI_LITE_MODEL", "gemini-2.5-flash-lite")
        return os.getenv("GEMINI_STRONG_MODEL", "gemini-2.5-flash")
    if tier == "lite":
        return os.getenv("GROQ_LITE_MODEL", "openai/gpt-oss-20b")
    return os.getenv("GROQ_STRONG_MODEL", "openai/gpt-oss-120b")


def _invoke_gemini(model: str, system: str, user: str) -> tuple[str, int, int]:
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=_clean_key("GEMINI_API_KEY"))
    response = client.models.generate_content(
        model=model,
        contents=user,
        config=types.GenerateContentConfig(
            system_instruction=system,
            temperature=0.2,
        ),
    )
    text = (response.text or "").strip()
    usage = getattr(response, "usage_metadata", None)
    in_tok = int(getattr(usage, "prompt_token_count", 0) or 0)
    out_tok = int(getattr(usage, "candidates_token_count", 0) or 0)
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
    order = ["gemini", "groq"] if primary != "groq" else ["groq", "gemini"]
    available = []
    for p in order:
        key_name = "GEMINI_API_KEY" if p == "gemini" else "GROQ_API_KEY"
        if _clean_key(key_name):
            available.append(p)
    return available


def call_llm_with_meta(system: str, user: str, tier: str = "strong") -> dict[str, Any]:
    """Call primary provider with automatic failover and spend guard."""
    ledger = _read_ledger()
    cap = _budget_cap_inr()
    if float(ledger.get("total_inr", 0.0)) >= cap:
        raise BudgetExceededError(f"Estimated spend ledger reached ₹{cap:.2f} limit.")

    providers = _provider_order()
    if not providers:
        raise MissingCredentialsError(
            "Configure GEMINI_API_KEY or GROQ_API_KEY in .env to enable live LLM calls."
        )

    errors: list[str] = []
    for provider in providers:
        model = _model_for(provider, tier)
        invoker = _invoke_gemini if provider == "gemini" else _invoke_groq
        try:
            text, in_tok, out_tok = invoker(model, system, user)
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
