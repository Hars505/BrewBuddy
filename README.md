# Daily Brew — Brew Buddy Optimization (Part B) & JSON Storefront (Part A)

Mobile-first (`375 px`) React + Tailwind product storefront paired with a 4-layer cost-optimized Python AI assistant (**Brew Buddy**) using **Google Gemini** (primary, free tier) with automatic **xAI Grok / Groq** failover and a `₹100` spend guard.

---

## Quick Start (< 5 Minutes)

```bash
# 1. Clone & configure keys (free tier)
git clone <your-repo-url> && cd <repo-folder>
cp .env.example .env
# Add GEMINI_API_KEY (and optional XAI_API_KEY / GROQ_API_KEY) inside .env

# 2. Backend setup & automated tests
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/pytest tests/ -v

# 3. Frontend build & unit tests
cd frontend && npm ci
node --experimental-strip-types --test src/utils/offerDate.test.ts
npm run build && cd ..

# 4. Run storefront + live /api/chat on http://127.0.0.1:8000
.venv/bin/python server.py
```

Open `http://127.0.0.1:8000/?previewDate=2026-12-11` (banner active) or `?previewDate=2099-01-01` (banner auto-hidden).

---

## Part B: Brew Buddy Optimization & Benchmark

### Architecture (`optimized.py`)
1. **Layer 1 — Normalized Memory Cache (`route="cache"`):** Lowercases, strips punctuation/spaces, and serves repeated queries instantly (`0` tokens, `₹0`).
2. **Layer 2 — Deterministic Rules (`0` tokens):**
   - `rule_medical`: Pregnancy, heart/BP, and medication keywords immediately refer to a doctor (`kb-003`).
   - `rule_order_status`: Explicit tracking/delivery-status phrases (`"where is my order"`, `"track order"`, `"not arrived"`, etc.) hand off to support while preventing false triggers on `"I ordered cold brew, how do I store it?"`.
3. **Layer 3 — BM25 + Hinglish Retrieval (`top_k=3`):** Pure-Python BM25 over flat `kb/kb-001.md`..`kb-018.md` with Hinglish synonym expansion (`kitne din` → shelf life/days, `ghar pe` / `kaise banaye` → home recipe/brew/steep).
4. **Layer 4 — Smart Model Router (`llm_lite` vs. `llm_strong`):** Routes routine/Hinglish/off-topic questions to `gemini-3.5-flash-lite`, escalating only angry/damaged or complex multi-part queries to `gemini-3-flash-preview` (with automatic failover to configured xAI/Groq providers).

### Cost Formula
Using `USD_TO_INR = 85.0` and published pay-as-you-go rates (dev calls remain `₹0` on Gemini free tier; `eval/.spend_ledger.json` enforces a hard `₹100` cap):

$$\text{Cost per call (₹)} = \frac{\text{input\_tokens} \times \text{rate}_{\text{in}} + \text{output\_tokens} \times \text{rate}_{\text{out}}}{1{,}000{,}000} \times 85.0$$

- `gemini-3-flash-preview` (Baseline & `llm_strong`): `$0.50 / 1M` input, `$3.00 / 1M` output (output count includes thinking tokens reported in `usageMetadata`)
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
To measure repeat-query caching honestly without padding the 15 unique eval questions, `eval/cache_sim.py` runs a 20-query stream (10 unique + 10 varied-case/punctuation repeats):
- **Cache hits:** `10 / 20` (**50.0%**)
- **Total Zero-LLM responses (cache + deterministic rules):** **60.0%**

### Bonus: Dubai Expansion Plan (`regions/`)
Instead of duplicating the handbook per country, [regions.json](regions/regions.json) maps `IN` and `AE` to shared facts in `regions/global/` plus country-specific pricing, delivery SLAs, and English/Arabic overlays in `regions/in/` and `regions/ae/`. Kept outside `kb/` so `baseline.py`'s `glob("kb/*")` remains unaffected.

---

## Part A: Safe Rollout Plan
1. **Staging Preview:** Deploy PR branch to staging and validate `offer.json` visibility with `?previewDate=2026-12-11` (active) and `?previewDate=2099-01-01` (expired).
2. **Mobile & Telemetry Checks:** Verify `375 px` layout (`scrollWidth <= 375`), zero console errors, and `/api/chat` fallback handling when keys are absent.
3. **Gradual Rollout:** Route 10% → 50% → 100% of product-page traffic while monitoring `/api/chat` error rate and `eval/.spend_ledger.json`.
4. **Instant Rollback:** Disable the promo immediately via `"enabled": false` in `offer.json`, or run `git revert` / promote the previous deployment.

---

## Next Week's Roadmap
- Add persistent Redis/SQLite semantic cache for near-duplicate phrasing across worker restarts.
- Connect `rule_order_status` directly to an internal order lookup API (bridging Part B with Part C).
- Add Playwright visual regression tests at `375 px` and `1280 px` in GitHub Actions.
