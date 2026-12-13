# Daily Brew — Full-Stack AI Assistant, Cinematic Storefront & Support Desk

Complete Daily Brew take-home implementation combining:
- **Part B:** 4-layer cost-optimized Python AI concierge (**Brew Buddy**) with **Google Gemini** (primary, free tier), **xAI Grok / Groq** automatic failover, and a `₹200` spend guard.
- **Part A:** Scroll-choreographed **React 19 + Three.js WebGL + Lenis + GSAP ScrollTrigger + Tailwind CSS** storefront (`"From bean to bottle. From bottle to your glass."`) driven by JSON files in `frontend/public/data/` (`?previewDate=YYYY-MM-DD`, cart `localStorage`, and live Brew Buddy chat).
- **Part C:** Internal **Support Orders & Tickets Triage Desk** (`orders.csv` with 1,000 rows + `tickets.csv` synced into B-Tree indexed **SQLite**, accessible via CLI and `/support` web UI).

---

## Quick Start (< 5 Minutes)

```bash
# 1. Clone & configure keys (free tier)
git clone https://github.com/Hars505/BrewBuddy.git && cd BrewBuddy
cp .env.example .env
# Add GEMINI_API_KEY (and optional XAI_API_KEY / GROQ_API_KEY) inside .env

# 2. Backend & Support Tool setup + automated tests
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/pytest tests/ -v

# 3. Frontend build & unit tests
cd frontend && npm ci
node --experimental-strip-types --test src/utils/*.test.ts
npm run build && cd ..

# 4. Run Storefront (/), Support Desk (/support) & /api/chat on http://127.0.0.1:8000
.venv/bin/python server.py
```

Open:
- Storefront: `http://127.0.0.1:8000/?previewDate=2026-12-11` (active offer) or `?previewDate=2099-01-01` (auto-hidden banner)
- Internal Support Desk (Part C): `http://127.0.0.1:8000/support`
- CLI Support Tool: `.venv/bin/python -m support_tool.cli search 9876500011` / `tickets` / `flags`

---

## Part B: Brew Buddy Optimization & Benchmark

### Architecture (`optimized.py`)
1. **Layer 1 — Persistent SQLite Semantic Cache (`route="cache"`):** Persists normalized exact matches (`sqlite-exact`) and stemmed Hinglish/English cosine + trigram paraphrases (`sqlite-semantic`) in `support_tool/chat_cache.db` across worker restarts (`0` tokens, `₹0`).
2. **Layer 2 — Deterministic Rules (`0` tokens):**
   - `rule_medical`: Pregnancy, heart/BP, and medication keywords immediately refer to a doctor (`kb-003`).
   - `rule_order_status`: Explicit tracking/delivery-status phrases (`"where is my order"`, `"track order"`, `"not arrived"`, etc.) hand off to support while preventing false triggers on `"I ordered cold brew, how do I store it?"`.
3. **Layer 3 — BM25 + Hinglish Retrieval (`top_k=3`):** Pure-Python BM25 over flat `kb/kb-001.md`..`kb-018.md` with Hinglish synonym expansion (`kitne din` → shelf life/days, `ghar pe` / `kaise banaye` → home recipe/brew/steep).
4. **Layer 4 — Smart Model Router (`llm_lite` vs. `llm_strong`):** Routes routine/Hinglish/off-topic questions to `gemini-3.5-flash-lite`, escalating only angry/damaged or complex multi-part queries to `gemini-3-flash-preview` (with automatic failover to configured xAI/Groq providers).

### Cost Formula
Using `USD_TO_INR = 85.0` and published pay-as-you-go rates (dev calls remain `₹0` on Gemini free tier; `eval/.spend_ledger.json` enforces a hard `₹200` cap):

$$\text{Cost per call (₹)} = \frac{\text{input\_tokens} \times \text{rate}_{\text{in}} + \text{output\_tokens} \times \text{rate}_{\text{out}}}{1{,}000{,}000} \times 85.0$$

- `gemini-3-flash-preview` (Baseline & `llm_strong`): `$0.50 / 1M` input, `$3.00 / 1M` output (output includes thinking tokens reported in `usageMetadata`)
- `gemini-3.5-flash-lite` (`llm_lite`): `$0.30 / 1M` input, `$2.50 / 1M` output
- `grok-3-mini` (failover option): `$0.30 / 1M` input, `$0.50 / 1M` output

### Baseline vs. Optimized (15-Question Cold-Cache Exam)
Measured with `.venv/bin/python eval/run_eval.py`, hand-graded against `eval/expected.md`, and cross-checked with `.venv/bin/python eval/judge.py`:

| Version | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |
|---|---:|---:|---:|---:|---:|
| Baseline (`baseline.py`) | 1236.1 | 568.8 | ₹197.58 | 4.321 | 14 / 15 |
| Mine (`optimized.py`, cold-cache) | **255.3** (−79.3%) | **57.2** (−89.9%) | **₹20.20** (−89.8%) | **1.288** (3.35× faster) | **15 / 15** |

*Note on Q13:* `baseline.py` hedged on whether Hazelnut Cold Brew contains dairy (spending 2,568 output/thinking tokens), whereas `optimized.py` retrieved `kb-011` + `kb-007` cleanly and answered both allergen and dairy points accurately (`15/15`).

### Layer 1 Cache Simulation (`eval/cache_sim.py`)
- **Cache hits:** `10 / 20` (**50.0%**) on repeat/punctuation-variant traffic.
- **Total Zero-LLM responses (cache + deterministic rules):** **60.0%**.

### Bonus: Dubai Expansion Plan (`regions/`)
Instead of duplicating the handbook per country, [regions.json](regions/regions.json) maps `IN` and `AE` to shared facts in `regions/global/` plus country-specific pricing, delivery SLAs, and English/Arabic overlays in `regions/in/` and `regions/ae/`. Kept outside `kb/` so `baseline.py`'s `glob("kb/*")` remains unaffected.

---

## Part C: Internal Orders & Tickets Support Tool (`support_tool/`)

- **Datasets:** [orders.csv](orders.csv) (1,000 rows seeded with `DB10231`–`DB10234`) and [tickets.csv](tickets.csv) (36 tickets seeded with `T501`–`T502`), reproducible via `.venv/bin/python -m support_tool.generate_data`.
- **Capabilities (`/support` web UI & `support_tool/cli.py`):**
  1. **Lookup:** Search by customer phone, Order ID, or AWB and display all matching customer orders sorted newest first (`created_at DESC`).
  2. **Status-Aware Editable Suggested Replies:** Generates tailored replies for `packed`, `shipped`, `delivered`, and `returned` orders; agents can edit text before sending (`POST /api/support/reply`).
  3. **Operational Flags:** Automatically flags orders shipped `> 7 days` ago still not marked delivered, and customers with `> 1` open support ticket.

### Scaling Question: Would Search Still Be Fast at 1 Lakh (100,000) Orders?
- A naive linear CSV scan reads all `100,000` rows per query (measured `205.67 ms` for 1 lookup on a 100k-row CSV — `O(N)` and bottlenecks quickly under concurrent agents).
- In `support_tool/store.py`, we backed `orders.csv` and `tickets.csv` with **thread-safe SQLite WAL + B-Tree indexes** verified via `EXPLAIN QUERY PLAN` on a 100,000-row dataset (`p50 = 1.18 ms`, `p95 = 1.30 ms`, `~175x` faster than CSV scan):
  - `order_id TEXT PRIMARY KEY COLLATE NOCASE` and `idx_orders_awb ON orders(awb COLLATE NOCASE)` queried via an indexed `UNION` (`search_orders`, avoiding `OR UPPER(...)` scans),
  - Composite **`idx_orders_phone_created ON orders(customer_phone, created_at DESC)`** so customer timelines return newest-first in `O(log N)` without sorting,
  - **`idx_orders_status_created ON orders(status, created_at)`** so 7-day delayed shipment counts (`list_open_tickets`: `1.03 ms`) and listings execute as SQL index range scans instead of Python loops,
  - **`idx_tickets_status_phone ON tickets(status, customer_phone, created_at DESC)`** scoped to matched phones, plus `sync_meta` signature persistence (`0.47 ms` warm boot) and `WAL` mode under an `RLock`.
  - At 10 lakh+ rows in production, the same B-tree composite index design transfers directly to Postgres (`CREATE INDEX ON orders (customer_phone, created_at DESC)`).

---

## Part A: Safe Rollout Plan
1. **Staging Preview:** Deploy PR branch to staging and validate `offer.json` visibility with `?previewDate=2026-12-11` (active) and `?previewDate=2099-01-01` (expired).
2. **Mobile & Telemetry Checks:** Verify `375 px` layout (`scrollWidth <= 375`), zero console errors, GSAP `prefers-reduced-motion` fallback, and `/api/chat` fallback handling when keys are absent.
3. **Gradual Rollout:** Route 10% → 50% → 100% of product-page traffic while monitoring `/api/chat` error rate and `eval/.spend_ledger.json`.
4. **Instant Rollback:** Disable the promo immediately via `"enabled": false` in `offer.json`, or run `git revert` / promote the previous deployment.

---

## Shipped Upgrades (Post-MVP)
- **Persistent SQLite Semantic Cache (`optimized.py`):** `SQLiteSemanticCache` persists exact + canonical-token cosine/trigram semantic matches in `support_tool/chat_cache.db` across worker restarts (with variant/entity guards and strict `:memory:` isolation for `eval/run_eval.py`).
- **Live Order Tracking in Chat (`optimized.py`):** `rule_order_status` / `_lookup_order_reply()` queries `SupportStore.search_orders()` directly when an Order ID, AWB, or phone number is shared in conversation.
- **Playwright Visual Regression CI (`.github/workflows/ci.yml`):** `frontend/tests/visual.spec.ts` asserts `375 px` and `1280 px` layout stability, variant switching, Cart drawer controls, offer gating, and visual baselines.
