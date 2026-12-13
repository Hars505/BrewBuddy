"""Run baseline.py vs cold-cache optimized.py on the 15-question eval set."""

from __future__ import annotations

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json
import os
import time
from pathlib import Path
from typing import Any

import baseline
import llm_client
from optimized import BrewBuddyPipeline


def load_questions(path: str = "eval/questions.txt") -> list[str]:
    return [q.strip() for q in Path(path).read_text(encoding="utf-8").splitlines() if q.strip()]


def summarize_results(rows: list[dict[str, Any]], default_model: str = "gemini-3-flash-preview") -> dict[str, float]:
    n = len(rows) or 1
    avg_in = round(sum(r.get("input_tokens", 0) for r in rows) / n, 1)
    avg_out = round(sum(r.get("output_tokens", 0) for r in rows) / n, 1)
    avg_lat = round(sum(r.get("latency_s", 0.0) for r in rows) / n, 3)
    costs = [
        r["cost_inr"]
        if "cost_inr" in r
        else llm_client.estimate_cost_inr(default_model, r.get("input_tokens", 0), r.get("output_tokens", 0))
        for r in rows
    ]
    est_1000 = round((sum(costs) / n) * 1000.0, 2)
    return {
        "avg_input_tokens": avg_in,
        "avg_output_tokens": avg_out,
        "est_cost_per_1000_inr": est_1000,
        "avg_latency_s": avg_lat,
    }


def main(sleep_s: float = 4.5) -> None:
    questions = load_questions()
    strong_model = os.getenv("GEMINI_STRONG_MODEL", "gemini-3-flash-preview")

    baseline_rows: list[dict[str, Any]] = []
    for idx, q in enumerate(questions):
        row = baseline.answer(q)
        row["cost_inr"] = llm_client.estimate_cost_inr(
            strong_model, row["input_tokens"], row["output_tokens"]
        )
        baseline_rows.append(row)
        if sleep_s > 0 and idx < len(questions) - 1:
            time.sleep(sleep_s)

    Path("results_baseline.json").write_text(
        json.dumps(baseline_rows, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    pipeline = BrewBuddyPipeline(cache_db_path=":memory:")
    optimized_rows: list[dict[str, Any]] = []
    for idx, q in enumerate(questions):
        row = pipeline.answer(q)
        optimized_rows.append(row)
        if sleep_s > 0 and row["route"].startswith("llm_") and idx < len(questions) - 1:
            time.sleep(sleep_s)

    Path("results_optimized.json").write_text(
        json.dumps(optimized_rows, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    b_sum = summarize_results(baseline_rows, strong_model)
    o_sum = summarize_results(optimized_rows, strong_model)
    print("| Version | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) |")
    print("|---|---:|---:|---:|---:|")
    print(f"| Baseline | {b_sum['avg_input_tokens']} | {b_sum['avg_output_tokens']} | ₹{b_sum['est_cost_per_1000_inr']} | {b_sum['avg_latency_s']} |")
    print(f"| Mine (cold-cache) | {o_sum['avg_input_tokens']} | {o_sum['avg_output_tokens']} | ₹{o_sum['est_cost_per_1000_inr']} | {o_sum['avg_latency_s']} |")


if __name__ == "__main__":
    main()
