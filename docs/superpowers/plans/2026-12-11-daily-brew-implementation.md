# Daily Brew (Part B + Part A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development if subagents are available) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify the complete Daily Brew take-home submission: Part B (`baseline.py` vs. 4-layer `optimized.py` with Gemini + Groq failover and ₹100 spend guard), Part A (mobile-first 375 px React + Vite + Tailwind JSON storefront + live Brew Buddy drawer), Dubai expansion blueprint, and AI-management documentation (`AGENTS.md`, `AI_NOTES.md`, `README.md`, `ai-logs/`).

**Architecture:** Lean root Python codebase (`llm_client.py`, untouched-logic `baseline.py`, 4-layer `optimized.py`, stdlib `server.py`) sharing flat `kb/kb-*.md` files and `eval/` scripts, paired with a React + Vite + Tailwind CSS + `lucide-react` SPA in `frontend/` reading `public/data/*.json` and calling `POST /api/chat`. `regions/` stays outside `kb/` so `baseline.py`'s `glob("kb/*")` never opens a directory.

**Tech Stack:** Python 3.14 (`google-genai`, `groq`, `python-dotenv`, stdlib `http.server` + `unittest`/`pytest`), Node 22 / React / Vite / Tailwind CSS v4 / `lucide-react`, plus curated web design skills (`frontend-design`, `web-design-guidelines`, `vercel-composition-patterns`, `impeccable`).

**Spec:** [2026-12-11-daily-brew-design.md](file:///home/harshil/STUDY/Assesment/docs/superpowers/specs/2026-12-11-daily-brew-design.md)

## Global Constraints

- `baseline.py` must preserve the exact `load_kb()`, `SYSTEM_PROMPT`, `call_llm(system, user) -> (text, input_tokens, output_tokens)`, and `answer(question)` logic from the assignment PDF.
- `kb/` must remain strictly flat containing only `kb-001.md`..`kb-018.md` (`kb-001`..`kb-005` verbatim from the PDF).
- Total actual API spend must be `₹0` on free tiers, with a hard software ledger cap at `₹100.00` (`eval/.spend_ledger.json`, gitignored).
- Never commit `.env`, API keys, or secrets in code or `/ai-logs/`.
- `AGENTS.md` must be written before generating product code; web design skills must be installed before generating Part A frontend UI.
- Product copy and offer dates must live exclusively in `frontend/public/data/*.json` (never hard-coded in JSX), and `375 px` width must have zero horizontal scrolling.

## Review Focus

1. Empty or whitespace-only input (`""`, `"   "`) to `optimized.answer()` or `POST /api/chat` -> return polite prompt with `0` tokens and `route="validation"` without crashing BM25 or calling any LLM.
2. Tricky phrasing (`"I ordered cold brew, how do I store it?"` vs `"Is hazelnut cold brew safe during pregnancy?"`) -> storage question must NOT match `rule_order_status` (must reach Layer 3 retrieval); pregnancy must ALWAYS hit `rule_medical` first.
3. Missing both API keys or primary `429`/network failure -> deterministic Layer 1–2 rules still work (`0` tokens), LLM routes fail over cleanly to secondary provider or return HTTP `503` guidance when both keys are missing.
4. Invalid `?previewDate=not-a-date` or expired date range -> `OfferBanner` safely falls back to local current date or stays hidden without throwing or rendering `Invalid Date`.
5. `375 px` mobile viewport with long words/telemetry pills in `BrewBuddyDrawer` -> `document.documentElement.scrollWidth <= 375` holds across both products and open drawer states.

---

### Task 1: Workspace Initialization, `AGENTS.md`, Flat Knowledge Base & Eval Rubric

**Files:**
- Create: `.gitignore`, `.env.example`, `requirements.txt`, `AGENTS.md`
- Create: `kb/kb-001.md` through `kb/kb-018.md`
- Create: `eval/questions.txt`, `eval/expected.md`

**Interfaces:**
- Produces: Flat `kb/kb-001.md`..`kb-018.md` (with `kb-001`..`kb-005` verbatim from PDF), 15-line `eval/questions.txt`, 15-item `eval/expected.md`.

- [ ] **Step 1: Initialize git & environment scaffolding**
  Create `.gitignore` (ignoring `.env`, `__pycache__/`, `.venv/`, `eval/.spend_ledger.json`, `frontend/node_modules/`, `frontend/dist/`, `results_*.json`—wait: check whether `results_*.json` should be tracked or regenerated; track `results_baseline.json` & `results_optimized.json` so reviewers can inspect them immediately, ignore `.env` and `eval/.spend_ledger.json`), `.env.example` (`GEMINI_API_KEY`, `GROQ_API_KEY`, `PRIMARY_PROVIDER=gemini`, `GEMINI_STRONG_MODEL`, `GEMINI_LITE_MODEL`, `GROQ_STRONG_MODEL`, `GROQ_LITE_MODEL`, `BUDGET_CAP_INR=100`), and `requirements.txt` (`google-genai`, `groq`, `python-dotenv`, `pytest`). Run `git init` if not already initialized.
- [ ] **Step 2: Author `AGENTS.md` before any product code**
  Document folder layout, run commands, strict rules (`baseline.py` immutability, flat `kb/`, no medical advice, no vector DBs, no hard-coded JSX copy, ₹100 budget cap, honest benchmarking).
- [ ] **Step 3: Create `kb/kb-001.md`..`kb-018.md`**
  Save `kb-001`..`kb-005` verbatim (`storage`, `brewing`, `health-safety`, `orders`, `caffeine`) and author 13 realistic entries (`kb-006`..`kb-018`) covering Classic Cold Brew pack details (`₹540`, MRP `₹600`, 200 ml × 6), Hazelnut Cold Brew (`₹590`, MRP `₹650`, allergen/nut-flavor note), instant coffee prep, bean grind sizes, `BREW15` offer rules, cancellations/refunds, shipping SLAs, bulk/corporate orders, and caffeine comparison.
- [ ] **Step 4: Create `eval/questions.txt` & `eval/expected.md`**
  Write 15 distinct questions (2 medical, 1 off-topic `"Who won the IPL?"`, 1 angry damaged/delayed delivery, 2 Hinglish `"cold brew kitne din chalega?"` & `"ghar pe cold brew kaise banaye?"`, 1 unanswerable `"Do you have a cafe in Mumbai?"`, 1 order-status `"Where is my order?"`, 1 false-trigger trap `"I ordered cold brew, how do I store it?"`, and 6 normal coffee/offer/product questions) plus 1-line expected grading criteria per question in `eval/expected.md`.
- [ ] **Step 5: Verify structure & commit**
  Run: `ls kb/ | wc -l && wc -l eval/questions.txt` -> Expected: `18` files in `kb/` (zero subdirectories) and `15` lines in `eval/questions.txt`.
  Commit: `git add .gitignore .env.example requirements.txt AGENTS.md kb/ eval/questions.txt eval/expected.md && git commit -m "chore: add AGENTS.md, starter+extended kb, and 15-question eval set"`

---

### Task 2: LLM Adapter (`llm_client.py`) with Failover, ₹100 Guard & Baseline (`baseline.py`)

**Files:**
- Create: `llm_client.py`, `baseline.py`
- Test: `tests/test_llm_client.py`

**Interfaces:**
- Consumes: `.env` configuration.
- Produces:
  - `llm_client.call_llm(system: str, user: str) -> tuple[str, int, int]`
  - `llm_client.call_llm_with_meta(system: str, user: str, tier: str = "strong") -> dict` returning `{"text": str, "input_tokens": int, "output_tokens": int, "provider": str, "model": str, "cost_inr": float}`
  - `llm_client.BudgetExceededError`, `llm_client.MissingCredentialsError`, `llm_client.estimate_cost_inr(model: str, in_tok: int, out_tok: int) -> float`
  - `baseline.answer(question: str) -> dict`

- [ ] **Step 1: Write failing tests in `tests/test_llm_client.py`**
  Test:
  1. `test_call_llm_returns_3_tuple` (mocking Gemini client response -> returns `(text, in_tok, out_tok)`).
  2. `test_failover_gemini_to_groq_on_error` (mock Gemini raising 429/Exception -> automatically calls Groq mock and returns `provider="groq"`).
  3. `test_budget_guard_aborts_at_100_inr` (seed temporary ledger at `99.99` + small call or `100.0` -> raises `BudgetExceededError` before calling provider).
  4. `test_missing_credentials_raises_clean_error` (both keys empty -> raises `MissingCredentialsError`).
- [ ] **Step 2: Run tests to verify failure**
  Run: `pytest tests/test_llm_client.py -v` -> Expected: FAIL (`ModuleNotFoundError: No module named 'llm_client'`).
- [ ] **Step 3: Implement `llm_client.py` and `baseline.py`**
  - `llm_client.py`: Loads `.env` via `dotenv`, dynamically resolves/caches active Gemini & Groq model defaults (respecting `.env` overrides), implements `estimate_cost_inr()` using an explicit published per-1M-token USD pricing table × `USD_TO_INR = 85.0`, enforces `BUDGET_CAP_INR` via `eval/.spend_ledger.json`, tries primary provider then falls back to secondary provider on rate limit / timeout / 5xx.
  - `baseline.py`: Exact starter `load_kb()`, `SYSTEM_PROMPT`, `answer(question)` wired to `llm_client.call_llm(system, user)`.
- [ ] **Step 4: Run tests to verify pass**
  Run: `pytest tests/test_llm_client.py -v` -> Expected: 4 passed.
- [ ] **Step 5: Commit**
  `git add llm_client.py baseline.py tests/test_llm_client.py && git commit -m "feat: add Gemini/Groq failover llm_client with 100 INR guard and baseline.py"`

---

### Task 3: Part B 4-Layer Pipeline (`optimized.py`)

**Files:**
- Create: `optimized.py`
- Test: `tests/test_pipeline.py`

**Interfaces:**
- Consumes: `kb/kb-*.md`, `llm_client.call_llm_with_meta`, `llm_client.MissingCredentialsError`
- Produces:
  - `optimized.BrewBuddyPipeline` (class holding in-memory normalized cache & pre-indexed BM25 corpus)
  - `optimized.BrewBuddyPipeline.answer(question: str) -> dict` returning `{"question": str, "answer": str, "route": str, "provider": str, "model": str, "input_tokens": int, "output_tokens": int, "cost_inr": float, "latency_s": float, "retrieved_ids": list[str]}`
  - Module-level singleton `answer(question: str) -> dict`

- [ ] **Step 1: Write failing tests in `tests/test_pipeline.py`**
  Include Review Focus #1, #2, #3:
  1. `test_empty_query_returns_validation_zero_tokens` (`""`, `"   "` -> `route == "validation"`, `input_tokens == 0`, no LLM call).
  2. `test_medical_rule_skips_llm_even_with_coffee_words` (`"Is hazelnut cold brew safe during pregnancy?"` -> `route == "rule_medical"`, mentions doctor, `0` tokens).
  3. `test_order_status_rule_skips_llm` (`"Where is my order?"` -> `route == "rule_order_status"`, asks for order number, `0` tokens).
  4. `test_order_storage_trap_does_not_trigger_order_rule` (`"I ordered cold brew, how do I store it?"` -> does NOT return `rule_order_status`; retrieves `kb-001` via BM25 and calls `tier="lite"`).
  5. `test_hinglish_retrieval_finds_storage_and_brewing` (`"cold brew kitne din chalega?"` retrieves `kb-001`; `"ghar pe cold brew kaise banaye?"` retrieves `kb-002`).
  6. `test_angry_or_multipart_escalates_to_strong_tier` (`"Worst delivery! My bottle arrived damaged and leaking!!"` -> `tier == "strong"`, `route == "llm_strong"`).
  7. `test_cache_hit_on_normalized_repeat` (second call `"  Cold Brew Kitne Din Chalega?! "` -> `route == "cache"`, `0` tokens).
- [ ] **Step 2: Run tests to verify failure**
  Run: `pytest tests/test_pipeline.py -v` -> Expected: FAIL (`ModuleNotFoundError: No module named 'optimized'`).
- [ ] **Step 3: Implement `optimized.py`**
  Pure-Python BM25 scorer (`k1=1.5, b=0.75`) with Hinglish-to-English synonym expansion map, ordered 4-layer routing (`cache` -> `rule_medical` / `rule_order_status` -> `bm25(top_k=3)` -> `tier="lite"|"strong"`), concise system prompt enforcing KB-only grounding + polite off-topic refusal + uncertainty admission.
- [ ] **Step 4: Run tests to verify pass**
  Run: `pytest tests/test_pipeline.py -v` -> Expected: 7 passed.
- [ ] **Step 5: Commit**
  `git add optimized.py tests/test_pipeline.py && git commit -m "feat: implement 4-layer Brew Buddy pipeline with BM25+Hinglish and routing"`

---

### Task 4: Evaluation Harness, Cache Simulation, Optional Judge & Dubai Expansion Blueprint

**Files:**
- Create: `eval/run_eval.py`, `eval/cache_sim.py`, `eval/judge.py`
- Create: `regions/regions.json`, `regions/global/kb-global.md`, `regions/in/kb-in.md`, `regions/ae/kb-ae.md`
- Test: `tests/test_eval_and_regions.py`

**Interfaces:**
- Consumes: `baseline.answer`, `optimized.BrewBuddyPipeline`, `eval/questions.txt`, `eval/expected.md`
- Produces: `results_baseline.json`, `results_optimized.json`, `eval/cache_sim_results.json`, and `regions/` config structure.

- [ ] **Step 1: Write failing tests in `tests/test_eval_and_regions.py`**
  Test:
  1. `test_regions_json_has_in_and_ae_without_touching_kb` (asserts `regions/regions.json` defines `IN` (`INR`) and `AE` (`AED`, `en`/`ar`), and `kb/` has zero subdirectories).
  2. `test_summarize_metrics_computes_cost_per_1000` (tests summary helper on mocked baseline vs optimized results).
  3. `test_cache_sim_reports_hit_rate` (runs `cache_sim.run_simulation` with mocked `call_llm_with_meta` and verifies >0 cache hits on repeated queries).
- [ ] **Step 2: Run tests to verify failure**
  Run: `pytest tests/test_eval_and_regions.py -v` -> Expected: FAIL.
- [ ] **Step 3: Implement `eval/run_eval.py`, `eval/cache_sim.py`, `eval/judge.py`, and `regions/` files**
  - `eval/run_eval.py`: Runs `baseline.py` and cold-cache `optimized.py` on `eval/questions.txt` (with configurable inter-request sleep for free-tier RPM), saves `results_baseline.json` & `results_optimized.json`, prints the 5-column comparison summary table.
  - `eval/cache_sim.py`: Simulates a 20-query stream (10 unique + 10 repeated/re-cased/re-spaced queries) to measure Layer 1 cache hit rate separately.
  - `eval/judge.py`: Optional LLM-as-judge script cross-checking answers against `eval/expected.md` as a supplement to hand grading.
  - `regions/`: `regions.json` + `/global`, `/in`, `/ae` markdown overlays illustrating zero-duplication Dubai expansion.
- [ ] **Step 4: Run tests to verify pass**
  Run: `pytest tests/ -v` -> Expected: all tests pass.
- [ ] **Step 5: Commit**
  `git add eval/ regions/ tests/test_eval_and_regions.py && git commit -m "feat: add eval runner, cache simulation, optional judge, and Dubai regions config"`

---

### Task 5: Install Web Design Skills, Build Stdlib `server.py`, and Scaffold Part A React/Vite App

**Files:**
- Create: `server.py`
- Create: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/index.html`, `frontend/src/index.css`
- Create: `frontend/public/data/classic-cold-brew.json`, `frontend/public/data/hazelnut-cold-brew.json`, `frontend/public/data/offer.json`
- Test: `tests/test_server.py`

**Interfaces:**
- Consumes: `optimized.BrewBuddyPipeline`, `frontend/dist/` (for production preview)
- Produces:
  - `POST /api/chat` accepting `{"question": str}` and returning `{"answer", "route", "provider", "model", "input_tokens", "output_tokens", "cost_inr", "latency_s"}` (or `400` on empty question, `503` if both API keys are missing)
  - `GET /api/health` returning `{"status": "ok"}`
  - Static serving of `frontend/dist/` on `http://localhost:8000`

- [ ] **Step 1: Install approved web design skills**
  Run:
  ```bash
  npx skills add anthropics/skills --skill frontend-design -y
  npx skills add vercel-labs/agent-skills --skill web-design-guidelines -y
  npx skills add vercel-labs/agent-skills --skill vercel-composition-patterns -y
  npx skills add pbakaus/impeccable --skill impeccable -y
  ```
  Read the installed `SKILL.md` files before building Task 6 UI components.
- [ ] **Step 2: Write failing tests in `tests/test_server.py`**
  Test `server.py` request handler (using `ThreadingHTTPServer` on port `0` in a test fixture):
  1. `test_health_endpoint_returns_200`
  2. `test_chat_empty_question_returns_400`
  3. `test_chat_rule_route_succeeds_even_without_api_keys` (`"Where is my order?"` -> `200`, `route == "rule_order_status"`, `0` tokens)
  4. `test_chat_missing_keys_returns_503_on_llm_route` (when keys unset, `"Tell me about Daily Brew caffeine"` -> `503` with JSON `error` field)
- [ ] **Step 3: Run tests to verify failure**
  Run: `pytest tests/test_server.py -v` -> Expected: FAIL.
- [ ] **Step 4: Implement `server.py` and scaffold `frontend/` + JSON data files**
  - `server.py`: Python stdlib `ThreadingHTTPServer`, CORS-safe for Vite dev, serves `frontend/dist/` with SPA fallback.
  - `frontend/`: Vite + React + TypeScript + Tailwind CSS v4 + `lucide-react` (`npm create vite@latest` or minimal clean `package.json`), `vite.config.ts` proxying `/api` -> `http://127.0.0.1:8000`.
  - Author `classic-cold-brew.json` (₹540, MRP ₹600, 200 ml × 6 pack, 3 benefits, ingredients, serving steps, 4 FAQs, reviews, `visualTheme`), `hazelnut-cold-brew.json` (complete second product), and `offer.json` (`"Flat 15% off with code BREW15"`, `startDate`, `endDate`).
- [ ] **Step 5: Run backend tests & verify Vite build**
  Run: `pytest tests/ -v && cd frontend && npm install && npm run build` -> Expected: all Python tests pass and `frontend/dist/` builds cleanly.
- [ ] **Step 6: Commit**
  `git add server.py tests/test_server.py frontend/ && git commit -m "feat: add stdlib server.py and scaffold React/Vite frontend + JSON product data"`

---

### Task 6: Part A Mobile-First Storefront UI, Brew Buddy Drawer & 375 px Verification

**Files:**
- Create: `frontend/src/types/storefront.ts`
- Create: `frontend/src/utils/offerDate.ts`
- Create: `frontend/src/components/OfferBanner.tsx`, `frontend/src/components/ProductSwitcher.tsx`, `frontend/src/components/ProductBottleSvg.tsx`, `frontend/src/components/ProductHero.tsx`, `frontend/src/components/BenefitsGrid.tsx`, `frontend/src/components/IngredientsAndPrep.tsx`, `frontend/src/components/FaqAccordion.tsx`, `frontend/src/components/ReviewsSection.tsx`, `frontend/src/components/BrewBuddyDrawer.tsx`
- Modify: `frontend/src/App.tsx`, `frontend/src/index.css`, `frontend/index.html`
- Test: `frontend/src/utils/offerDate.test.ts` (via Node test runner or Vitest)

**Interfaces:**
- Consumes: `/data/offer.json`, `/data/classic-cold-brew.json`, `/data/hazelnut-cold-brew.json`, `POST /api/chat`
- Produces: Complete `375 px` mobile-first storefront with zero hard-coded product copy, active/expired `?previewDate=YYYY-MM-DD` banner toggle, JSON switcher, and live Brew Buddy drawer with telemetry badge (`route`, `provider/model`, `tokens`, `₹ cost`).

- [ ] **Step 1: Read & apply installed design skills**
  Follow `frontend-design` + `vercel-composition-patterns` to lock typography (e.g., editorial serif display + crisp sans body), oat-cream `#FAF6F0` / espresso `#1C1410` / terracotta `#C86D3B` palette, and component composition.
- [ ] **Step 2: Write unit test for `offerDate.ts` (`getEffectiveDate` & `isOfferActive`)**
  Cover Review Focus #4: valid `?previewDate=YYYY-MM-DD` active, before `startDate`, after `endDate`, and malformed `?previewDate=invalid` safely falling back without throwing.
- [ ] **Step 3: Run test to verify failure, then implement `offerDate.ts` & `storefront.ts`**
  Run: `cd frontend && node --test src/utils/offerDate.test.ts` (or `npx vitest run`) -> FAIL -> implement -> PASS.
- [ ] **Step 4: Build storefront components + `BrewBuddyDrawer` + `App.tsx`**
  - Render `ProductBottleSvg` dynamically from `product.visualTheme` (and `<img>` when `product.imageUrl` is set).
  - Ensure all copy (price, MRP, benefits, ingredients, serving steps, 4 FAQs, reviews) comes from fetched JSON.
  - Ensure Brew Buddy drawer shows subtle telemetry badge (`route · model · N tokens · ₹X.XX`) under each reply and wraps cleanly at `375 px`.
- [ ] **Step 5: Build & audit with `web-design-guidelines`, `impeccable`, and Chrome DevTools at `375 px`**
  - Run `cd frontend && npm run build`.
  - Start `python server.py`, inspect via Chrome DevTools MCP at `375x812`:
    - Check `?previewDate=2026-12-11` (active banner) vs `?previewDate=2099-01-01` (banner hidden) vs `?previewDate=bad-date` (graceful).
    - Toggle Classic ↔ Hazelnut Cold Brew and verify all sections update.
    - Open Brew Buddy drawer, test deterministic rule query + live query, verify zero console errors and `document.documentElement.scrollWidth <= 375`.
- [ ] **Step 6: Commit**
  `git add frontend/ && git commit -m "feat: build 375px JSON-driven Daily Brew storefront and Brew Buddy drawer"`

---

### Task 7: Run Live Part B Benchmarks, Finalize Docs (`AI_NOTES.md`, `README.md`, `ai-logs/`), & Fresh-Clone Verification

**Files:**
- Create/Update: `results_baseline.json`, `results_optimized.json`, `eval/cache_sim_results.json`
- Create: `AI_NOTES.md`, `README.md`, `ai-logs/README.md` (plus exported transcripts)

- [ ] **Step 1: Configure `.env` (gitignored) with user's Gemini + Groq keys and run `eval/run_eval.py` + `eval/cache_sim.py`**
  Capture exact `Avg input tokens`, `Avg output tokens`, `Est. cost per 1,000 questions (₹)`, `Avg latency (s)`, and hand-graded `Good answers (out of 15)` against `eval/expected.md` (and optionally run `eval/judge.py`). Verify ledger stays well under `₹100`.
- [ ] **Step 2: Author `AI_NOTES.md` and `README.md`**
  - `AI_NOTES.md`: 3 real mistakes/sub-optimal proposals caught and fixed during the build + 1 documented decision against AI advice with rationale.
  - `README.md`: `< 5 min` fresh-clone setup instructions, Baseline vs. Optimized results table + exact cost formula, cache simulation summary, Dubai expansion note (`regions/`), Part A Safe Rollout Plan, and next-week roadmap.
- [ ] **Step 3: Export & scrub `/ai-logs/` and verify zero leaked secrets**
  Check `git status` and scan repo with `grep -rn "AIza\|gsk_\|sk-" .` (excluding `.env`) to guarantee zero leaked keys.
- [ ] **Step 4: Fresh-clone `< 5 min` end-to-end test**
  Clone into a separate temporary directory (outside workspace or verify with a clean venv), follow `README.md` step-by-step, run `pytest tests/ -v`, `python server.py`, verify HTTP `200` on `/` and `/api/chat`, then clean up temp clone.
- [ ] **Step 5: Final commit**
  `git add results_baseline.json results_optimized.json eval/cache_sim_results.json AI_NOTES.md README.md ai-logs/ && git commit -m "docs: add Part B benchmarks, AI_NOTES, README, and ai-logs"`
