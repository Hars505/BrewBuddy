import pytest


def test_empty_query_returns_validation_zero_tokens():
    from optimized import BrewBuddyPipeline

    pipe = BrewBuddyPipeline()
    for blank in ("", "   \n\t "):
        res = pipe.answer(blank)
        assert res["route"] == "validation"
        assert res["input_tokens"] == 0
        assert res["output_tokens"] == 0
        assert res["cost_inr"] == 0.0
        assert "ask" in res["answer"].lower() or "question" in res["answer"].lower()


def test_medical_rule_skips_llm_even_with_coffee_words(monkeypatch):
    import optimized

    def forbid_llm(*args, **kwargs):
        raise AssertionError("LLM must not be called for medical safety queries")

    monkeypatch.setattr(optimized, "call_llm_with_meta", forbid_llm)
    pipe = optimized.BrewBuddyPipeline()
    res = pipe.answer("Is hazelnut cold brew safe during pregnancy?")
    assert res["route"] == "rule_medical"
    assert res["input_tokens"] == 0
    assert res["output_tokens"] == 0
    assert "doctor" in res["answer"].lower()


def test_order_status_rule_skips_llm(monkeypatch):
    import optimized

    def forbid_llm(*args, **kwargs):
        raise AssertionError("LLM must not be called for order status queries")

    monkeypatch.setattr(optimized, "call_llm_with_meta", forbid_llm)
    pipe = optimized.BrewBuddyPipeline()
    res = pipe.answer("Where is my order? It hasn't arrived yet.")
    assert res["route"] == "rule_order_status"
    assert res["input_tokens"] == 0
    assert "order number" in res["answer"].lower()


def test_order_storage_trap_does_not_trigger_order_rule(monkeypatch):
    import optimized

    seen = {}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        seen["tier"] = tier
        seen["system"] = system
        return {
            "text": "Refrigerate at 2–6°C and finish within 7 days of opening.",
            "input_tokens": 95,
            "output_tokens": 14,
            "provider": "gemini",
            "model": "gemini-2.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()
    res = pipe.answer("I ordered cold brew, how do I store it?")
    assert res["route"] == "llm_lite"
    assert seen["tier"] == "lite"
    assert "kb-001" in res["retrieved_ids"]


def test_hinglish_retrieval_finds_storage_and_brewing(monkeypatch):
    import optimized

    def fake_llm(system: str, user: str, tier: str = "strong"):
        return {
            "text": "Answer from KB.",
            "input_tokens": 90,
            "output_tokens": 12,
            "provider": "gemini",
            "model": "gemini-2.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()

    r1 = pipe.answer("cold brew kitne din chalega?")
    assert "kb-001" in r1["retrieved_ids"]

    r2 = pipe.answer("ghar pe cold brew kaise banaye?")
    assert "kb-002" in r2["retrieved_ids"]


def test_angry_or_multipart_escalates_to_strong_tier(monkeypatch):
    import optimized

    seen = {}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        seen["tier"] = tier
        return {
            "text": "We're sorry for the leaking bottle. Please share your order number.",
            "input_tokens": 120,
            "output_tokens": 20,
            "provider": "gemini",
            "model": "gemini-2.5-flash",
            "cost_inr": 0.007,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()
    res = pipe.answer("Worst delivery! My bottle arrived damaged and leaking!!")
    assert seen["tier"] == "strong"
    assert res["route"] == "llm_strong"


def test_cache_hit_on_normalized_repeat(monkeypatch):
    import optimized

    calls = {"n": 0}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        calls["n"] += 1
        return {
            "text": "Keep refrigerated at 2–6°C and finish within 7 days.",
            "input_tokens": 88,
            "output_tokens": 11,
            "provider": "gemini",
            "model": "gemini-2.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()

    first = pipe.answer("cold brew kitne din chalega?")
    second = pipe.answer("  Cold Brew Kitne Din Chalega?! ")
    assert calls["n"] == 1
    assert first["route"] == "llm_lite"
    assert second["route"] == "cache"
    assert second["input_tokens"] == 0
    assert second["output_tokens"] == 0
    assert second["cost_inr"] == 0.0
    assert second["answer"] == first["answer"]


def test_ae_region_uses_ae_cache_and_dubai_overlay(monkeypatch):
    import optimized

    seen = {}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        seen["system"] = system
        return {
            "text": "Classic Cold Brew is AED 45 in Dubai.",
            "input_tokens": 110,
            "output_tokens": 14,
            "provider": "gemini",
            "model": "gemini-3.5-flash-lite",
            "cost_inr": 0.003,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()

    r_ae = pipe.answer("What is the price of Classic Cold Brew?", region="AE")
    assert "AED 45" in seen["system"]
    assert "AED 45" in r_ae["answer"]

    # Order rule in AE uses Dubai SLA/email without hitting IN cache
    r_order_ae = pipe.answer("Where is my order?", region="AE")
    assert r_order_ae["route"] == "rule_order_status"
    assert "dubai@dailybrew.ae" in r_order_ae["answer"]

    r_order_in = pipe.answer("Where is my order?", region="IN")
    assert "support@dailybrew.in" in r_order_in["answer"]


def test_english_shelf_life_retrieves_kb012_and_kb001(monkeypatch):
    import optimized

    seen = {}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        seen["system"] = system
        return {
            "text": "Unopened lasts 60 days refrigerated at 2–6°C; opened finish within 7 days.",
            "input_tokens": 110,
            "output_tokens": 16,
            "provider": "gemini",
            "model": "gemini-3.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()
    res = pipe.answer("How long does cold brew last?")
    assert "kb-012" in res["retrieved_ids"]
    assert "kb-001" in res["retrieved_ids"]


def test_order_id_followup_resolves_real_order_and_yes_remembers_context(monkeypatch):
    import optimized

    seen_prompts = []

    def fake_llm(system: str, user: str, tier: str = "strong"):
        seen_prompts.append(system)
        return {
            "text": "Hazelnut Cold Brew has approx. 145 mg caffeine per 200 ml bottle.",
            "input_tokens": 140,
            "output_tokens": 18,
            "provider": "gemini",
            "model": "gemini-3.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    pipe = optimized.BrewBuddyPipeline()

    # Turn 1 -> Order ID lookup directly in Python (0 LLM tokens!)
    r_oid = pipe.answer(
        "DB10568",
        history=[
            {"role": "user", "text": "Where is my order?"},
            {"role": "assistant", "text": "Please share your Order ID (e.g., DB10231) and email support@dailybrew.in."},
        ],
    )
    assert r_oid["route"] == "rule_order_lookup"
    assert r_oid["input_tokens"] == 0
    assert "DB10568" in r_oid["answer"]

    # Turn 2 -> Affirmative "yes" after support offer stays contextual & helpful (0 tokens)
    r_yes = pipe.answer(
        "yes",
        history=[
            {"role": "user", "text": "Can you help me?"},
            {"role": "assistant", "text": "Would you like me to connect you to support@dailybrew.in?"},
        ],
    )
    assert r_yes["route"] == "rule_support_followup"
    assert "support@dailybrew.in" in r_yes["answer"]

    # Turn 3 -> Pronoun/topic follow-up injects prior context into both BM25 & LLM system prompt
    r_follow = pipe.answer(
        "what about hazelnut?",
        history=[
            {"role": "user", "text": "How much caffeine in Classic Cold Brew?"},
            {"role": "assistant", "text": "Classic Cold Brew has 150 mg caffeine per 200 ml bottle."},
        ],
    )
    assert "CONVERSATION HISTORY" in seen_prompts[-1]
    assert "How much caffeine in Classic Cold Brew?" in seen_prompts[-1]
    assert "kb-007" in r_follow["retrieved_ids"]


def test_persistent_sqlite_semantic_cache_survives_restart(tmp_path, monkeypatch):
    import optimized

    calls = {"n": 0}

    def fake_llm(system: str, user: str, tier: str = "strong"):
        calls["n"] += 1
        return {
            "text": "Refrigerate at 2–6°C; finish within 7 days of opening.",
            "input_tokens": 90,
            "output_tokens": 14,
            "provider": "gemini",
            "model": "gemini-2.5-flash-lite",
            "cost_inr": 0.001,
        }

    monkeypatch.setattr(optimized, "call_llm_with_meta", fake_llm)
    db_file = tmp_path / "chat_cache.db"

    # Worker 1 answers cold question & stores persistent semantic features
    pipe1 = optimized.BrewBuddyPipeline(cache_db_path=db_file)
    r1 = pipe1.answer("How long does cold brew stay fresh after opening?")
    assert r1["route"] == "llm_lite"
    assert calls["n"] == 1

    # Simulated worker restart (fresh BrewBuddyPipeline reading same SQLite file)
    pipe2 = optimized.BrewBuddyPipeline(cache_db_path=db_file)
    r2 = pipe2.answer("how many days will cold brew last once opened?")
    assert r2["route"] == "cache"
    assert r2["model"] == "sqlite-semantic"
    assert r2["similarity"] >= 0.72
    assert r2["answer"] == r1["answer"]
    assert calls["n"] == 1

    # Variant guard: asking about Hazelnut variant must NOT collide with generic cache
    r3 = pipe2.answer("How long does hazelnut cold brew stay fresh after opening?")
    assert r3["route"] == "llm_lite"
    assert calls["n"] == 2
