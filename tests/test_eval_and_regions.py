import json
from pathlib import Path


def test_regions_json_has_in_and_ae_without_touching_kb():
    regions_file = Path("regions/regions.json")
    assert regions_file.exists()
    data = json.loads(regions_file.read_text(encoding="utf-8"))
    assert data["countries"]["IN"]["currency"] == "INR"
    assert data["countries"]["AE"]["currency"] == "AED"
    assert set(["en", "ar"]).issubset(set(data["countries"]["AE"]["languages"]))
    assert not any(p.is_dir() for p in Path("kb").iterdir())


def test_summarize_metrics_computes_cost_per_1000():
    from eval.run_eval import summarize_results

    rows = [
        {"input_tokens": 1000, "output_tokens": 50, "latency_s": 1.2, "cost_inr": 0.04},
        {"input_tokens": 0, "output_tokens": 0, "latency_s": 0.01, "cost_inr": 0.0},
    ]
    summary = summarize_results(rows, default_model="gemini-2.5-flash")
    assert summary["avg_input_tokens"] == 500.0
    assert summary["avg_output_tokens"] == 25.0
    assert summary["avg_latency_s"] == 0.605
    assert summary["est_cost_per_1000_inr"] == 20.0


def test_cache_sim_reports_hit_rate(monkeypatch):
    import optimized
    from eval import cache_sim

    def fake_llm(system: str, user: str, tier: str = "strong"):
        return {
            "text": "Simulated answer.",
            "input_tokens": 100,
            "output_tokens": 15,
            "provider": "gemini",
            "model": "gemini-2.5-flash-lite",
            "cost_inr": 0.002,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    report = cache_sim.run_simulation()
    assert report["total_queries"] == 20
    assert report["cache_hits"] >= 8
    assert report["hit_rate_pct"] >= 40.0
