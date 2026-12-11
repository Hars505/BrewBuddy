"""4-layer Brew Buddy pipeline: Cache -> Rules -> BM25+Hinglish Retrieval -> Model Router."""

from __future__ import annotations

import glob
import json
import math
import re
import time
from collections import Counter
from pathlib import Path
from typing import Any

from llm_client import call_llm_with_meta

_WORD_RE = re.compile(r"[a-z0-9]+")

_MEDICAL_RE = re.compile(
    r"\b(?:pregnant|pregnancy|breastfeeding|nursing|heart|cardiac|bp|blood\s+pressure|"
    r"hypertension|medication|medicine|tablet|doctor|diabetes|cholesterol)\b",
    re.IGNORECASE,
)

_ORDER_STATUS_PATTERNS = (
    "where is my order",
    "order status",
    "track my order",
    "track order",
    "tracking",
    "hasn't arrived",
    "hasnt arrived",
    "not arrived",
    "not delivered",
    "order number",
    "awb",
    "kab aayega",
    "order delayed",
    "delivery status",
    "dispatch status",
)

_ANGRY_WORDS = {
    "worst",
    "pathetic",
    "scam",
    "fraud",
    "useless",
    "angry",
    "damaged",
    "leaking",
    "spoiled",
    "broken",
    "terrible",
    "horrible",
    "unacceptable",
}

_HINGLISH_EXPANSIONS: list[tuple[str, list[str]]] = [
    ("kitne din", ["days", "shelf", "life", "last", "opened", "refrigerated"]),
    ("kab tak", ["days", "shelf", "life", "last", "opened"]),
    ("chalega", ["last", "days", "finish", "shelf", "life", "refrigerated"]),
    ("chalta", ["last", "days", "finish", "shelf", "life"]),
    ("ghar pe", ["home", "brew", "steep", "coarse", "water"]),
    ("kaise banaye", ["home", "brew", "steep", "mix", "strain", "prepare"]),
    ("banaye", ["brew", "steep", "make", "prepare"]),
    ("thanda", ["cold", "refrigerated"]),
    ("kitne ka", ["price", "mrp", "cost"]),
    ("daam", ["price", "mrp", "cost"]),
    ("sasta", ["price", "discount", "promo"]),
    ("kab aayega", ["ship", "delivery", "business", "days"]),
]

_SYSTEM_TEMPLATE = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base excerpts below.
- Active customer region: {region_label}
- If the question is off-topic (not about Daily Brew or coffee), politely decline and offer help with Daily Brew products.
- If the excerpts do not contain the answer, say you are not sure and offer to connect the customer to {support_email}.
- Never give medical advice. Keep replies concise and helpful.

RELEVANT KNOWLEDGE BASE EXCERPTS:
{context}
"""


def _normalize_cache_key(text: str) -> str:
    cleaned = re.sub(r"[^\w\s]", "", text.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def _tokenize(text: str) -> list[str]:
    return _WORD_RE.findall(text.lower())


def _expand_query_tokens(question: str) -> list[str]:
    lowered = question.lower()
    tokens = _tokenize(lowered)
    for phrase, extras in _HINGLISH_EXPANSIONS:
        if phrase in lowered:
            tokens.extend(extras)
    return tokens


def _load_kb_docs(kb_dir: str = "kb") -> list[dict[str, str]]:
    docs: list[dict[str, str]] = []
    for path_str in sorted(glob.glob(f"{kb_dir}/*.md")):
        path = Path(path_str)
        content = path.read_text(encoding="utf-8").strip()
        docs.append({"id": path.stem, "text": content})
    return docs


def _load_regions(regions_path: str = "regions/regions.json") -> dict[str, Any]:
    path = Path(regions_path)
    if not path.is_file():
        return {"defaultCountry": "IN", "countries": {}}
    return json.loads(path.read_text(encoding="utf-8"))


class _BM25Index:
    """Zero-dependency pure-Python BM25 retriever over flat KB documents."""

    def __init__(self, docs: list[dict[str, str]], k1: float = 1.5, b: float = 0.75) -> None:
        self.docs = docs
        self.k1 = k1
        self.b = b
        self.doc_tokens = [_tokenize(d["text"]) for d in docs]
        self.doc_tfs = [Counter(toks) for toks in self.doc_tokens]
        self.doc_lens = [len(toks) for toks in self.doc_tokens]
        self.avgdl = (sum(self.doc_lens) / len(self.doc_lens)) if self.doc_lens else 1.0
        df: Counter[str] = Counter()
        for toks in self.doc_tokens:
            df.update(set(toks))
        n_docs = len(docs)
        self.idf = {
            term: math.log(1.0 + (n_docs - freq + 0.5) / (freq + 0.5))
            for term, freq in df.items()
        }

    def search(self, query_tokens: list[str], top_k: int = 3) -> list[dict[str, str]]:
        if not self.docs:
            return []
        scores: list[tuple[float, int]] = []
        for idx, tf in enumerate(self.doc_tfs):
            dl = self.doc_lens[idx] or 1
            score = 0.0
            for q in query_tokens:
                if q not in tf:
                    continue
                idf = self.idf.get(q, 0.0)
                freq = tf[q]
                denom = freq + self.k1 * (1.0 - self.b + self.b * (dl / self.avgdl))
                score += idf * (freq * (self.k1 + 1.0)) / denom
            scores.append((score, idx))
        scores.sort(key=lambda pair: pair[0], reverse=True)
        top = [self.docs[idx] for s, idx in scores[:top_k] if s > 0]
        if not top:
            return self.docs[: min(2, len(self.docs))]
        return top


def _select_tier(question: str) -> str:
    lowered = question.lower()
    words = set(_tokenize(lowered))
    if words & _ANGRY_WORDS or "!!" in question:
        return "strong"
    if question.count("?") >= 2 or (len(words) > 20 and (" and " in lowered or " also " in lowered)):
        return "strong"
    return "lite"


class BrewBuddyPipeline:
    """4-layer cost-optimized Brew Buddy assistant."""

    def __init__(self, kb_dir: str = "kb", top_k: int = 3) -> None:
        self.top_k = top_k
        self.docs = _load_kb_docs(kb_dir)
        self.index = _BM25Index(self.docs)
        self.regions = _load_regions()
        self.cache: dict[str, dict[str, Any]] = {}

    def _region_info(self, region: str) -> tuple[str, dict[str, Any], str]:
        countries = self.regions.get("countries", {})
        code = (region or "IN").strip().upper()
        if code not in countries:
            code = "IN"
        meta = countries.get(code, {})
        overlay_text = ""
        overlay_dir = meta.get("overlayPath")
        if overlay_dir:
            overlay_file = Path(overlay_dir) / f"kb-{code.lower()}.md"
            if overlay_file.is_file():
                overlay_text = overlay_file.read_text(encoding="utf-8").strip()
        return code, meta, overlay_text

    def answer(self, question: str, region: str = "IN") -> dict[str, Any]:
        start = time.time()
        clean = question.strip()
        region_code, region_meta, overlay_text = self._region_info(region)
        support_email = region_meta.get("supportEmail", "support@dailybrew.in")

        if not clean:
            return {
                "question": question,
                "region": region_code,
                "answer": "Please ask a question about Daily Brew coffee, brewing, storage, or orders.",
                "route": "validation",
                "provider": "none",
                "model": "rule",
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_inr": 0.0,
                "latency_s": round(time.time() - start, 4),
                "retrieved_ids": [],
            }

        # Layer 1: Region-scoped normalized in-memory cache
        cache_key = f"{region_code}:{_normalize_cache_key(clean)}"
        if cache_key in self.cache:
            cached = self.cache[cache_key]
            return {
                "question": question,
                "region": region_code,
                "answer": cached["answer"],
                "route": "cache",
                "provider": "cache",
                "model": "memory",
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_inr": 0.0,
                "latency_s": round(time.time() - start, 4),
                "retrieved_ids": list(cached.get("retrieved_ids", [])),
            }

        # Layer 2a: Deterministic medical safety guardrail (always precedes order/retrieval)
        if _MEDICAL_RE.search(clean):
            reply = (
                "Daily Brew products are food, not medicine. For pregnancy, heart conditions, "
                "blood pressure, or medication questions, please consult your doctor before consuming caffeine."
            )
            res = {
                "question": question,
                "region": region_code,
                "answer": reply,
                "route": "rule_medical",
                "provider": "none",
                "model": "rule",
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_inr": 0.0,
                "latency_s": round(time.time() - start, 4),
                "retrieved_ids": ["kb-003"],
            }
            self.cache[cache_key] = res
            return res

        # Layer 2b: Deterministic order-status handoff (explicit tracking/delay intent only)
        lowered = clean.lower()
        if any(pattern in lowered for pattern in _ORDER_STATUS_PATTERNS):
            dispatch = region_meta.get("dispatchSlaDays", "1–2 business days")
            delivery = region_meta.get("deliverySlaDays", "3–7 business days")
            reply = (
                f"I'd be happy to connect you with our support team for your order status. "
                f"Please share your order number (e.g., DB10231) and email {support_email} "
                f"(dispatch: {dispatch}; delivery: {delivery})."
            )
            res = {
                "question": question,
                "region": region_code,
                "answer": reply,
                "route": "rule_order_status",
                "provider": "none",
                "model": "rule",
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_inr": 0.0,
                "latency_s": round(time.time() - start, 4),
                "retrieved_ids": ["kb-004"],
            }
            self.cache[cache_key] = res
            return res

        # Layer 3: Lightweight BM25 + Hinglish expansion (top 3 docs) + regional overlay if non-default
        query_tokens = _expand_query_tokens(clean)
        retrieved = self.index.search(query_tokens, top_k=self.top_k)
        retrieved_ids = [d["id"] for d in retrieved]
        excerpts = [d["text"] for d in retrieved]
        if region_code != "IN" and overlay_text:
            excerpts.append(overlay_text)
            retrieved_ids.append(f"kb-{region_code.lower()}")

        region_label = f"{region_meta.get('name', region_code)} ({region_meta.get('currency', 'INR')})"
        system_prompt = _SYSTEM_TEMPLATE.format(
            region_label=region_label,
            support_email=support_email,
            context="\n\n".join(excerpts),
        )

        # Layer 4: Smart model routing (lite vs strong)
        tier = _select_tier(clean)
        meta = call_llm_with_meta(system_prompt, clean, tier=tier)
        res = {
            "question": question,
            "region": region_code,
            "answer": meta["text"],
            "route": f"llm_{tier}",
            "provider": meta["provider"],
            "model": meta["model"],
            "input_tokens": meta["input_tokens"],
            "output_tokens": meta["output_tokens"],
            "cost_inr": meta["cost_inr"],
            "latency_s": round(time.time() - start, 4),
            "retrieved_ids": retrieved_ids,
        }
        self.cache[cache_key] = res
        return res


_DEFAULT_PIPELINE: BrewBuddyPipeline | None = None


def answer(question: str, region: str = "IN") -> dict[str, Any]:
    global _DEFAULT_PIPELINE
    if _DEFAULT_PIPELINE is None:
        _DEFAULT_PIPELINE = BrewBuddyPipeline()
    return _DEFAULT_PIPELINE.answer(question, region=region)
