"""4-layer Brew Buddy pipeline: Persistent SQLite Semantic Cache -> Rules & Order Lookup -> BM25+Expansion Retrieval -> Model Router."""

from __future__ import annotations

import glob
import json
import math
import os
import re
import sqlite3
import threading
import time
from collections import Counter
from pathlib import Path
from typing import Any

from llm_client import call_llm_with_meta
from support_tool.store import SupportStore

_WORD_RE = re.compile(r"[a-z0-9]+")
_ORDER_ID_RE = re.compile(r"\b(DB\d{4,6})\b", re.IGNORECASE)
_AWB_RE = re.compile(r"\b((?:DL|BD|XB)\d{5,8})\b", re.IGNORECASE)
_PHONE_RE = re.compile(r"\b([6-9]\d{9})\b")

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

_AFFIRMATIVE_RE = re.compile(
    r"^(?:yes|yeah|yep|yup|sure|ok|okay|please|haan|ha|yes\s+please|connect\s+me)[.!\s]*$",
    re.IGNORECASE,
)

_CONTEXT_DEPENDENCY_TOKENS = {
    "it", "that", "this", "they", "them", "those", "both", "one",
    "yes", "yeah", "no", "ok", "okay", "please", "what", "about",
}

_STOPWORDS = {
    "a", "about", "after", "an", "and", "are", "at", "be", "but", "by", "can", "could",
    "do", "does", "for", "from", "get", "got", "have", "how", "i", "if", "in", "is",
    "it", "many", "me", "much", "my", "of", "on", "once", "or", "please", "should",
    "stay", "tell", "that", "the", "there", "this", "to", "us", "was", "we", "what",
    "when", "where", "which", "who", "will", "with", "would", "you", "your",
}

_GUARD_ENTITIES = {
    "classic", "hazelnut", "instant", "beans", "pregnant", "pregnancy",
    "heart", "medication", "sugar", "milk", "allergen", "allergy",
    "nuts", "caffeine", "price", "mrp", "cost", "discount", "brew15", "refund",
}

_QUERY_EXPANSIONS: list[tuple[str, list[str]]] = [
    # Hinglish
    ("kitne din", ["days", "shelf", "life", "last", "opened", "refrigerated", "60", "7"]),
    ("kab tak", ["days", "shelf", "life", "opened", "60", "7"]),
    ("chalega", ["shelf", "life", "days", "finish", "refrigerated", "60", "7"]),
    ("chalta", ["shelf", "life", "days", "finish", "60", "7"]),
    ("ghar pe", ["home", "brew", "steep", "coarse", "water"]),
    ("kaise banaye", ["home", "brew", "steep", "mix", "strain", "prepare"]),
    ("banaye", ["brew", "steep", "make", "prepare"]),
    ("thanda", ["cold", "refrigerated"]),
    ("kitne ka", ["price", "mrp", "cost"]),
    ("daam", ["price", "mrp", "cost"]),
    ("sasta", ["price", "discount", "promo"]),
    ("kab aayega", ["ship", "delivery", "business", "days"]),
    # English synonyms that bridge colloquial phrasing to KB vocabulary
    ("last", ["shelf", "life", "days", "60", "7", "opened", "refrigerated", "finish"]),
    ("long", ["shelf", "life", "days", "60", "7", "opened", "refrigerated"]),
    ("stay", ["shelf", "life", "days", "fresh", "refrigerated", "opened"]),
    ("expire", ["shelf", "life", "days", "60", "7", "opened"]),
    ("expiry", ["shelf", "life", "days", "60", "7", "opened"]),
    ("fresh", ["shelf", "life", "days", "refrigerated", "opened"]),
    ("store", ["refrigerated", "2", "6", "airtight", "sunlight", "shelf", "life"]),
    ("keep", ["refrigerated", "2", "6", "opened", "days"]),
    ("cost", ["price", "mrp", "540", "590", "399"]),
    ("how much", ["price", "mrp", "caffeine", "mg"]),
    ("milk", ["dairy", "oat", "almond", "serving"]),
    ("allergy", ["allergens", "hazelnut", "nut", "dairy"]),
    ("allergic", ["allergens", "hazelnut", "nut"]),
    ("nut", ["hazelnut", "allergens", "tree"]),
    ("support", ["email", "whatsapp", "hours", "monday", "saturday"]),
]

_SYSTEM_TEMPLATE = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base excerpts below and the conversation context so far.
- Active customer region: {region_label}
- Use conversation history to resolve follow-ups like "yes", "that one", "what about hazelnut?", or order references.
- If the question is off-topic (not about Daily Brew or coffee), politely decline and offer help with Daily Brew products.
- If the excerpts do not contain the answer, say you are not sure and offer to connect the customer to {support_email}.
- Never give medical advice. Keep replies concise and helpful.
{history_block}
RELEVANT KNOWLEDGE BASE EXCERPTS:
{context}
"""


def _normalize_cache_key(text: str) -> str:
    cleaned = re.sub(r"[^\w\s]", "", text.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def _tokenize(text: str) -> list[str]:
    return _WORD_RE.findall(text.lower())


def _expand_query_tokens(question: str, context_hint: str = "") -> list[str]:
    lowered = f"{question} {context_hint}".lower().strip()
    tokens = _tokenize(question.lower())
    for phrase, extras in _QUERY_EXPANSIONS:
        if re.search(rf"\b{re.escape(phrase)}\b", question.lower()):
            tokens.extend(extras)
    if context_hint:
        for tok in _tokenize(context_hint):
            if len(tok) > 2:
                tokens.append(tok)
        for phrase, extras in _QUERY_EXPANSIONS:
            if phrase in lowered:
                tokens.extend(extras)
    return tokens


def _stem_token(tok: str) -> str:
    if len(tok) > 4:
        for suffix in ("ing", "ed", "es"):
            if tok.endswith(suffix) and len(tok) - len(suffix) >= 3:
                return tok[: -len(suffix)]
    if len(tok) > 3 and tok.endswith("s"):
        return tok[:-1]
    return tok


def _semantic_features(question: str) -> tuple[Counter[str], Counter[str], set[str]]:
    """Build deduplicated semantic concept weights, character trigrams, and guard entities."""
    expanded_set = {_stem_token(t) for t in _expand_query_tokens(question) if t not in _STOPWORDS}
    raw_words = [_stem_token(t) for t in _tokenize(question) if t not in _STOPWORDS]
    tok_counts: Counter[str] = Counter({t: 1 for t in expanded_set})
    for w in set(raw_words):
        tok_counts[w] += 1

    norm = _normalize_cache_key(question)
    trigrams: Counter[str] = Counter()
    if len(norm) >= 3:
        for i in range(len(norm) - 2):
            trigrams[norm[i : i + 3]] += 1

    entities = {t for t in raw_words if t in _GUARD_ENTITIES or t.isdigit()}
    return tok_counts, trigrams, entities


def _cosine_sim(a: Counter[str], b: Counter[str]) -> float:
    if not a or not b:
        return 0.0
    common = set(a.keys()) & set(b.keys())
    if not common:
        return 0.0
    dot = sum(a[k] * b[k] for k in common)
    na = math.sqrt(sum(v * v for v in a.values()))
    nb = math.sqrt(sum(v * v for v in b.values()))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


class SQLiteSemanticCache:
    """Thread-safe persistent exact + semantic phrasing cache backed by SQLite."""

    def __init__(self, db_path: str | Path = "support_tool/chat_cache.db") -> None:
        self.db_path = Path(db_path)
        self._lock = threading.RLock()
        is_memory = str(self.db_path) == ":memory:"
        if not is_memory:
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        if not is_memory:
            self.conn.execute("PRAGMA journal_mode=WAL")
            self.conn.execute("PRAGMA synchronous=NORMAL")
            self.conn.execute("PRAGMA busy_timeout=5000")
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            self.conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS qa_cache (
                    cache_key TEXT PRIMARY KEY,
                    region TEXT NOT NULL,
                    question TEXT NOT NULL,
                    tokens_json TEXT NOT NULL,
                    trigrams_json TEXT NOT NULL,
                    entities_json TEXT NOT NULL,
                    answer TEXT NOT NULL,
                    retrieved_ids_json TEXT NOT NULL,
                    hit_count INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_qa_cache_region
                    ON qa_cache(region);
                """
            )
            self.conn.commit()

    def lookup(
        self,
        question: str,
        region: str,
        threshold: float = 0.70,
    ) -> tuple[dict[str, Any], str, float] | None:
        """Return (cached_payload, match_mode, similarity) via exact key or semantic match."""
        norm = _normalize_cache_key(question)
        if not norm:
            return None
        cache_key = f"{region}:{norm}"

        with self._lock:
            exact = self.conn.execute(
                "SELECT cache_key, answer, retrieved_ids_json FROM qa_cache WHERE cache_key = ?",
                (cache_key,),
            ).fetchone()
            if exact:
                self.conn.execute(
                    "UPDATE qa_cache SET hit_count = hit_count + 1 WHERE cache_key = ?",
                    (cache_key,),
                )
                self.conn.commit()
                return (
                    {
                        "answer": exact["answer"],
                        "retrieved_ids": json.loads(exact["retrieved_ids_json"]),
                    },
                    "sqlite-exact",
                    1.0,
                )

            # Never semantic-match queries containing specific customer Order IDs / AWBs / phones
            if _ORDER_ID_RE.search(question) or _AWB_RE.search(question) or _PHONE_RE.search(question):
                return None

            q_tok, q_tri, q_ent = _semantic_features(question)
            if not q_tok:
                return None

            rows = self.conn.execute(
                """
                SELECT cache_key, tokens_json, trigrams_json, entities_json, answer, retrieved_ids_json
                FROM qa_cache
                WHERE region = ?
                """,
                (region,),
            ).fetchall()

            best_row = None
            best_sim = 0.0
            for row in rows:
                c_ent = set(json.loads(row["entities_json"]))
                if q_ent != c_ent:
                    continue
                c_tok = Counter(json.loads(row["tokens_json"]))
                c_tri = Counter(json.loads(row["trigrams_json"]))
                tok_sim = _cosine_sim(q_tok, c_tok)
                tri_sim = _cosine_sim(q_tri, c_tri)
                score = max(tok_sim, 0.82 * tok_sim + 0.18 * tri_sim)
                if score >= threshold and score > best_sim:
                    best_sim = score
                    best_row = row

            if best_row is not None:
                self.conn.execute(
                    "UPDATE qa_cache SET hit_count = hit_count + 1 WHERE cache_key = ?",
                    (best_row["cache_key"],),
                )
                self.conn.commit()
                return (
                    {
                        "answer": best_row["answer"],
                        "retrieved_ids": json.loads(best_row["retrieved_ids_json"]),
                    },
                    "sqlite-semantic",
                    round(best_sim, 3),
                )
        return None

    def store(self, question: str, region: str, payload: dict[str, Any]) -> None:
        norm = _normalize_cache_key(question)
        if not norm:
            return
        cache_key = f"{region}:{norm}"
        tok, tri, ent = _semantic_features(question)
        with self._lock:
            self.conn.execute(
                """
                INSERT OR REPLACE INTO qa_cache
                (cache_key, region, question, tokens_json, trigrams_json, entities_json, answer, retrieved_ids_json, hit_count, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (
                    cache_key,
                    region,
                    question,
                    json.dumps(dict(tok)),
                    json.dumps(dict(tri)),
                    json.dumps(sorted(ent)),
                    str(payload.get("answer", "")),
                    json.dumps(list(payload.get("retrieved_ids", []))),
                    time.time(),
                ),
            )
            self.conn.commit()

    def __contains__(self, cache_key: str) -> bool:
        with self._lock:
            row = self.conn.execute(
                "SELECT 1 FROM qa_cache WHERE cache_key = ?", (cache_key,)
            ).fetchone()
            return row is not None

    def __getitem__(self, cache_key: str) -> dict[str, Any]:
        with self._lock:
            row = self.conn.execute(
                "SELECT answer, retrieved_ids_json FROM qa_cache WHERE cache_key = ?",
                (cache_key,),
            ).fetchone()
            if not row:
                raise KeyError(cache_key)
            return {
                "answer": row["answer"],
                "retrieved_ids": json.loads(row["retrieved_ids_json"]),
            }

    def __setitem__(self, cache_key: str, payload: dict[str, Any]) -> None:
        region, _, q_norm = cache_key.partition(":")
        self.store(q_norm or cache_key, region or "IN", payload)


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


def _sanitize_history(history: list[dict[str, str]] | None) -> list[dict[str, str]]:
    if not isinstance(history, list):
        return []
    cleaned: list[dict[str, str]] = []
    for item in history[-6:]:
        if not isinstance(item, dict):
            continue
        role = str(item.get("role", "")).strip().lower()
        text = str(item.get("text", "")).strip()
        if role in {"user", "assistant"} and text:
            cleaned.append({"role": role, "text": text[:240]})
    return cleaned


class BrewBuddyPipeline:
    """4-layer cost-optimized Brew Buddy assistant with persistent SQLite semantic cache & order lookup."""

    def __init__(
        self,
        kb_dir: str = "kb",
        top_k: int = 3,
        orders_csv: str = "orders.csv",
        tickets_csv: str = "tickets.csv",
        cache_db_path: str | Path | None = None,
    ) -> None:
        self.top_k = top_k
        self.docs = _load_kb_docs(kb_dir)
        self.index = _BM25Index(self.docs)
        self.regions = _load_regions()
        resolved_cache = (
            cache_db_path
            if cache_db_path is not None
            else os.getenv("BREW_BUDDY_CACHE_DB", "support_tool/chat_cache.db")
        )
        self.cache = SQLiteSemanticCache(db_path=resolved_cache)
        self.orders_csv = Path(orders_csv)
        self.tickets_csv = Path(tickets_csv)
        self._support_store: SupportStore | None = None

    def _get_support_store(self) -> SupportStore | None:
        if not self.orders_csv.is_file():
            return None
        if self._support_store is None:
            self._support_store = SupportStore(
                orders_csv=self.orders_csv,
                tickets_csv=self.tickets_csv,
            )
        return self._support_store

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

    def _lookup_order_reply(
        self,
        clean: str,
        recent_history: list[dict[str, str]],
        support_email: str,
    ) -> str | None:
        m_oid = _ORDER_ID_RE.search(clean)
        m_awb = _AWB_RE.search(clean)
        prior_text = " ".join(h["text"].lower() for h in recent_history[-3:])
        in_order_context = ("order" in prior_text) or ("order" in clean.lower()) or ("awb" in clean.lower())
        m_phone = _PHONE_RE.search(clean) if in_order_context else None

        lookup_key = (
            m_oid.group(1) if m_oid
            else m_awb.group(1) if m_awb
            else m_phone.group(1) if m_phone
            else None
        )
        if not lookup_key:
            return None

        store = self._get_support_store()
        if store is None:
            return (
                f"Thanks for sharing {lookup_key.upper()}. Live order lookup is offline right now—please email "
                f"{support_email} with this order number so our team can assist right away."
            )

        res = store.search_orders(lookup_key)
        orders = res["orders"]
        if not orders:
            return (
                f"I could not find an order matching {lookup_key.upper()}. "
                f"Please double-check your Order ID (e.g., DB10231) or email {support_email} for assistance."
            )

        target = next(
            (
                o for o in orders
                if o["order_id"].upper() == lookup_key.upper()
                or o["awb"].upper() == lookup_key.upper()
            ),
            orders[0],
        )
        status = target["status"].upper()
        courier_info = (
            f"via {target['courier']} (AWB {target['awb']})"
            if target["courier"]
            else "awaiting courier pickup"
        )
        delay_note = (
            " This shipment has been in transit for over 7 days—please email "
            f"{support_email} with {target['order_id']} for an urgent courier escalation or replacement."
            if target["delayed_shipment"]
            else f" If you need further updates, reach {support_email} (Mon–Sat, 9 AM–7 PM IST)."
        )
        return (
            f"Order {target['order_id']} for {target['customer_name']} ({target['items']}, ₹{target['total']}) "
            f"placed on {target['created_at'][:10]} is currently {status} ({courier_info}).{delay_note}"
        )

    def answer(
        self,
        question: str,
        region: str = "IN",
        history: list[dict[str, str]] | None = None,
    ) -> dict[str, Any]:
        start = time.time()
        clean = question.strip()
        recent_history = _sanitize_history(history)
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

        q_words = set(_tokenize(clean))
        is_contextual = bool(recent_history) and (
            len(q_words) <= 3 or bool(q_words & _CONTEXT_DEPENDENCY_TOKENS)
        )

        # Layer 1: Persistent SQLite exact + semantic phrasing cache
        if not is_contextual:
            hit = self.cache.lookup(clean, region_code)
            if hit is not None:
                cached, cache_model, sim = hit
                return {
                    "question": question,
                    "region": region_code,
                    "answer": cached["answer"],
                    "route": "cache",
                    "provider": "cache",
                    "model": cache_model,
                    "similarity": sim,
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "cost_inr": 0.0,
                    "latency_s": round(time.time() - start, 4),
                    "retrieved_ids": list(cached.get("retrieved_ids", [])),
                }

        # Layer 2a: Deterministic medical safety guardrail (always precedes everything)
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
            if not is_contextual:
                self.cache.store(clean, region_code, res)
            return res

        # Layer 2b: Live order lookup when user provides an Order ID (e.g. DB10568), AWB, or phone
        order_lookup_reply = self._lookup_order_reply(clean, recent_history, support_email)
        if order_lookup_reply is not None:
            return {
                "question": question,
                "region": region_code,
                "answer": order_lookup_reply,
                "route": "rule_order_lookup",
                "provider": "none",
                "model": "rule",
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_inr": 0.0,
                "latency_s": round(time.time() - start, 4),
                "retrieved_ids": ["kb-004"],
            }

        # Layer 2c: Affirmative follow-up memory ("yes" after support offer or order number request)
        if _AFFIRMATIVE_RE.match(clean) and recent_history:
            last_bot = next((h["text"] for h in reversed(recent_history) if h["role"] == "assistant"), "")
            last_bot_lower = last_bot.lower()
            if support_email.lower() in last_bot_lower or "support" in last_bot_lower or "order number" in last_bot_lower:
                if "order number" in last_bot_lower:
                    followup = (
                        f"Please share your Order ID (for example, DB10231) or 10-digit phone number right here "
                        f"so I can check your status immediately, or email {support_email}."
                    )
                else:
                    followup = (
                        f"You can reach Daily Brew customer support Monday to Saturday (9:00 AM – 7:00 PM IST) "
                        f"via email at {support_email} or WhatsApp. Share your Order ID (e.g., DB10231) if it is about an order."
                    )
                return {
                    "question": question,
                    "region": region_code,
                    "answer": followup,
                    "route": "rule_support_followup",
                    "provider": "none",
                    "model": "rule",
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "cost_inr": 0.0,
                    "latency_s": round(time.time() - start, 4),
                    "retrieved_ids": ["kb-018"],
                }

        # Layer 2d: Explicit order-status handoff phrasing (no LLM call)
        lowered = clean.lower()
        if any(pattern in lowered for pattern in _ORDER_STATUS_PATTERNS):
            dispatch = region_meta.get("dispatchSlaDays", "1–2 business days")
            delivery = region_meta.get("deliverySlaDays", "3–7 business days")
            reply = (
                f"I'd be happy to check your order status! Share your order number / Order ID here (e.g., DB10231) "
                f"for an instant lookup, or email {support_email} (dispatch: {dispatch}; delivery: {delivery})."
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
            if not is_contextual:
                self.cache.store(clean, region_code, res)
            return res

        # Layer 3: BM25 + English/Hinglish expansion (+ prior user turn context when follow-up)
        prior_user = next((h["text"] for h in reversed(recent_history) if h["role"] == "user"), "")
        context_hint = prior_user if is_contextual else ""
        query_tokens = _expand_query_tokens(clean, context_hint=context_hint)
        retrieved = self.index.search(query_tokens, top_k=self.top_k)
        retrieved_ids = [d["id"] for d in retrieved]
        excerpts = [d["text"] for d in retrieved]
        if region_code != "IN" and overlay_text:
            excerpts.append(overlay_text)
            retrieved_ids.append(f"kb-{region_code.lower()}")

        history_block = ""
        if recent_history:
            lines = [f"{h['role'].upper()}: {h['text']}" for h in recent_history[-4:]]
            history_block = "\nCONVERSATION HISTORY (recent turns):\n" + "\n".join(lines) + "\n"

        region_label = f"{region_meta.get('name', region_code)} ({region_meta.get('currency', 'INR')})"
        system_prompt = _SYSTEM_TEMPLATE.format(
            region_label=region_label,
            support_email=support_email,
            history_block=history_block,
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
        if not is_contextual:
            self.cache.store(clean, region_code, res)
        return res


_DEFAULT_PIPELINE: BrewBuddyPipeline | None = None


def answer(
    question: str,
    region: str = "IN",
    history: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    global _DEFAULT_PIPELINE
    if _DEFAULT_PIPELINE is None:
        _DEFAULT_PIPELINE = BrewBuddyPipeline()
    return _DEFAULT_PIPELINE.answer(question, region=region, history=history)
