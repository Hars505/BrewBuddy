"""Separate repeat/near-duplicate traffic simulation to measure Layer 1 cache savings."""

from __future__ import annotations

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json
from pathlib import Path
from typing import Any

from optimized import BrewBuddyPipeline

TRAFFIC_STREAM = [
    "cold brew kitne din chalega?",
    "ghar pe cold brew kaise banaye?",
    "Where is my order?",
    "How much caffeine is in cold brew?",
    "What is the price of Classic Cold Brew?",
    "Does Hazelnut Cold Brew have allergens?",
    "Is coffee safe during pregnancy?",
    "Use promo code BREW15 how?",
    "How do I make instant coffee?",
    "Which grind for French Press?",
    # Realistic repeats with varied casing, spacing, punctuation:
    "  Cold Brew Kitne Din Chalega?! ",
    "ghar pe cold brew kaise banaye",
    "where is my order??",
    "how much caffeine is in cold brew",
    "What is the price of classic cold brew?",
    "  COLD BREW KITNE DIN CHALEGA? ",
    "is coffee safe during pregnancy",
    "How do I make instant coffee!!",
    "which grind for french press?",
    "Where is my order",
]


def run_simulation(stream: list[str] | None = None) -> dict[str, Any]:
    queries = stream or TRAFFIC_STREAM
    pipe = BrewBuddyPipeline(cache_db_path=":memory:")
    results = [pipe.answer(q) for q in queries]
    cache_hits = sum(1 for r in results if r["route"] == "cache")
    rule_hits = sum(1 for r in results if r["route"].startswith("rule_"))
    llm_calls = sum(1 for r in results if r["route"].startswith("llm_"))
    total = len(results) or 1
    return {
        "total_queries": len(results),
        "cache_hits": cache_hits,
        "rule_hits": rule_hits,
        "llm_calls": llm_calls,
        "hit_rate_pct": round((cache_hits / total) * 100.0, 1),
        "zero_llm_pct": round(((cache_hits + rule_hits) / total) * 100.0, 1),
        "rows": results,
    }


if __name__ == "__main__":
    report = run_simulation()
    Path("eval/cache_sim_results.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(
        f"Queries: {report['total_queries']} | Cache hits: {report['cache_hits']} "
        f"({report['hit_rate_pct']}%) | Zero-LLM total: {report['zero_llm_pct']}%"
    )
