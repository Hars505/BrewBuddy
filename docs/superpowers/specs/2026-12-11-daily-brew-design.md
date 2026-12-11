# Daily Brew — Design Document (Part B + Part A)

**Date:** 2026-12-11
**Workspace:** `/home/harshil/STUDY/Assesment`
**Status:** Draft — awaiting human partner approval before installing skills or writing code

---

## 1. Intent & Why

Daily Brew is a take-home engineering assessment simulating three real startup responsibilities at an Indian D2C coffee brand:
1. **Part B (Mandatory) — Cost & Latency Optimization of "Brew Buddy":** Replace a naive full-handbook, single-big-model prompt (`baseline.py`) with a lean, measurable multi-layer pipeline (`optimized.py`) that slashes token spend and latency without degrading answer accuracy, proven via an honest Before-vs-After benchmark.
2. **Part A (Chosen Track) — Reusable Mobile-First (375 px) Product Storefront:** Build a JSON-driven product page template (`classic-cold-brew.json` / `hazelnut-cold-brew.json`) with an auto-hiding promotional banner (`offer.json` + `?previewDate=YYYY-MM-DD`) and a live floating Brew Buddy chat drawer displaying per-reply routing/token/cost telemetry.
3. **AI Engineering Discipline (Evaluated Directly):** Demonstrate deliberate direction and auditing of AI coding tools via `AGENTS.md` (authored *before* product code), raw session transcripts in `/ai-logs/`, `AI_NOTES.md` (3 caught AI mistakes + 1 decision against AI advice), a `< 5 min` fresh-clone `README.md`, and a 5-minute Loom walkthrough.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Keep `baseline.py` faithful to the starter code (reads all `kb/*`, formats `SYSTEM_PROMPT`, returns `answer`, `input_tokens`, `output_tokens`, `latency_s`).
- Reduce token usage and cost per 1,000 questions dramatically in `optimized.py` while keeping answer quality high (`Good answers / 15`) on a realistic, tricky 15-question eval set.
- Support **Google Gemini (primary, free tier)** with **automatic failover to Groq (free tier)** if Gemini hits `429`, timeout, or error, while tracking estimated cumulative spend against a hard **₹100 total budget cap**.
- Serve both the built React/Vite/Tailwind storefront and `/api/chat` from a single zero-framework Python stdlib server (`server.py`) so fresh-clone execution takes well under 5 minutes.
- Pass mobile layout verification at `375 px` width with zero horizontal overflow, clean accessibility/contrast, and intentional craft-coffee aesthetic polish.

### Non-Goals
- Building Part C ("Where is my order?" support tool with `orders.csv`/`tickets.csv`).
- Setting up vector databases (Chroma, Pinecone, FAISS), LangChain/LlamaIndex orchestration, or heavy Python backend frameworks (FastAPI/Django).
- Real payment checkout, user authentication, or live courier tracking integrations.

### Anti-Goals (Failure even if code "works")
- Inflating benchmark savings by sneaking duplicate questions into the 15-question exam or hiding fallback model switches in metrics.
- False-positive rule shortcuts (e.g., `"I ordered cold brew, how do I store it?"` triggering the order-status handoff instead of storage retrieval).
- Giving medical advice on pregnancy, heart conditions, or medication questions.
- Hard-coding product copy or offer banner text/dates in JSX instead of reading JSON files.
- Leaking `.env` API keys into git or `/ai-logs/`.

---

## 3. Constraints

- **Budget:** Actual API spend `₹0` on free tiers; hard software spend guard at **₹100 total** across simulated/paid runs (assignment limit `< ₹200`).
- **Environment:** Python `3.14.4`, Node `v22.23.2`, npm `10.9.8`, Git `2.53.0`.
- **Fresh-clone rule:** A reviewer cloning the repo must be able to install dependencies and run everything in under 5 minutes following `README.md`.
- **Live-round readiness:** Codebase must remain small, modular, and readable enough to walk through and extend live in a 60-minute interview.
- **Process order:** Write `AGENTS.md` first before product code; install approved web design skills before Part A UI generation; keep raw AI logs in `/ai-logs/`.

---

## 4. Approaches Considered

1. **Approach A — Lean Root + Stdlib Python Server (`server.py`) + React/Vite Frontend *(Selected)***
   - Keep `baseline.py`, `optimized.py`, `llm_client.py`, and `server.py` (Python stdlib `http.server`) at root alongside `kb/`, `eval/`, and `frontend/` (React + Vite + Tailwind + `lucide-react`).
   - *Trade-offs:* Minimal Python dependencies (`google-genai`, `groq`, `python-dotenv`), single-command production preview (`python server.py` serving `frontend/dist/` + `POST /api/chat`), zero logic duplication between CLI eval and live Brew Buddy drawer, and very small surface area for the 60-minute live round. Requires ~50 lines of manual HTTP routing in `server.py`.
2. **Approach B — FastAPI + Pydantic Backend + React/Vite Frontend**
   - Wrap Part B in FastAPI/Uvicorn with Pydantic schemas under `backend/`.
   - *Trade-offs:* Provides OpenAPI `/docs` and schema validation, but adds multiple framework dependencies and boilerplate for a single chat endpoint.
3. **Approach C — Node/Express API + React/Vite Frontend (split from Python `baseline.py`)**
   - Keep `baseline.py` in Python and implement the live API in Node/TS.
   - *Trade-offs:* Either duplicates retrieval/routing logic across Python and TypeScript or adds fragile Python subprocess calls.

**Why Approach A was chosen:** The human partner selected Approach A for maximum simplicity, single-source-of-truth execution between Part B evals and Part A's live drawer, and fast fresh-clone setup.

---

## 5. Architecture & Decisions

### 5.1 Repository Layout *(Builder call, aligned with assignment deliverables)*
```text
.
├── AGENTS.md                   # AI instructions & strict guardrails (written BEFORE code)
├── AI_NOTES.md                 # 3 caught AI mistakes + 1 decision against AI advice
├── README.md                   # <5 min setup, benchmark table, cost formula, Dubai + Rollout plans
├── .env.example                # GEMINI_API_KEY, GROQ_API_KEY, budget/model overrides
├── .gitignore
├── requirements.txt            # google-genai, groq, python-dotenv (minimal)
├── llm_client.py               # Gemini primary + Groq failover + token/₹100 spend guard
├── baseline.py                 # Untouched starter load_kb/SYSTEM_PROMPT/answer + llm_client
├── optimized.py                # 4-layer Brew Buddy pipeline + structured telemetry return
├── server.py                   # Stdlib HTTP server: /api/chat, /api/health, static frontend/dist/
├── kb/                         # Strictly flat files ONLY so baseline.py glob("kb/*") never fails
│   └── kb-001.md ... kb-018.md # 5 exact starter entries + 13 realistic coffee/policy facts
├── regions/                    # Dubai expansion bonus (separate from kb/ to protect baseline.py)
│   ├── regions.json            # IN vs AE currency, language, and overlay selector
│   ├── global/                 # Shared product/brewing/safety facts
│   ├── in/                     # India pricing, shipping, BREW15 overlays
│   └── ae/                     # Dubai/UAE AED pricing, delivery SLA, EN/AR config
├── eval/
│   ├── questions.txt           # 15 distinct questions (strict cold-cache)
│   ├── expected.md             # 1-line grading rubric per question
│   ├── run_eval.py             # Runs baseline & optimized, outputs results_*.json & markdown table
│   ├── cache_sim.py            # Separate repeat/near-duplicate traffic simulation for Layer 1
│   └── judge.py                # Optional LLM-as-judge cross-check (supplement to hand grading)
├── frontend/                   # React + Vite + Tailwind CSS + lucide-react
│   ├── package.json
│   ├── vite.config.ts          # Dev proxy /api -> http://localhost:8000
│   ├── public/data/
│   │   ├── classic-cold-brew.json
│   │   ├── hazelnut-cold-brew.json
│   │   └── offer.json
│   └── src/
│       ├── components/         # OfferBanner, ProductSwitcher, ProductHero, ProductBottleSvg,
│       │                       # Benefits, IngredientsAndPrep, FaqAccordion, Reviews, BrewBuddyDrawer
│       └── App.tsx
└── ai-logs/                    # Raw session transcripts (scrubbed of any secrets)
```

### 5.2 LLM Adapter, Failover & Budget Guard *(Human partner decision + Builder details)*
- **Primary Provider:** Google Gemini API (`google-genai` SDK) — free tier.
  - Baseline & complex/angry escalated model: `gemini-2.5-flash` *(builder call: verify exact free-tier model ID available via API at implementation time, configurable via `.env`)*.
  - Optimized routine model: `gemini-2.5-flash-lite` *(configurable via `.env`)*.
- **Automatic Failover:** Groq API (`groq` SDK) — free tier (`openai/gpt-oss-120b` for strong/baseline fallback, `openai/gpt-oss-20b` for routine fallback, verified against `GET /models` at implementation time).
  - If Gemini raises a `429`, network error, timeout, or `5xx` (after 1 brief retry on transient hiccup), `llm_client.call_llm()` automatically falls back to Groq and vice versa if Groq is primary.
  - `call_llm(system, user)` preserves the exact 3-tuple `(answer_text, input_tokens, output_tokens)` expected by untouched `baseline.py`, while `call_llm_with_meta(...)` exposes `provider`, `model`, and `cost_inr` for `optimized.py` and `eval/run_eval.py`.
  - If neither `GEMINI_API_KEY` nor `GROQ_API_KEY` is configured at runtime, Layer 1–2 deterministic responses in `server.py` still work (`0 tokens`), while LLM-dependent routes return a clear `503` guidance message without crashing.
- **₹100 Spend Guard:** Maintain a local ledger (`eval/.spend_ledger.json`, gitignored) tracking cumulative theoretical/paid cost across runs using a published per-1M-token price table (`USD_TO_INR` documented explicitly in `README.md`). Abort before making an API call if cumulative tracked spend reaches `₹100.00` (while actual free-tier billing remains `₹0`).

### 5.3 Part B — 4-Layer Pipeline (`optimized.py`) *(Human partner + Playbook spec)*
Each incoming question passes through 4 ordered layers and returns `{question, answer, route, provider, model, input_tokens, output_tokens, cost_inr, latency_s}`:
1. **Layer 1 — Normalized In-Memory Cache (`route: "cache"`):**
   - Normalize text (lowercase, collapse whitespace, strip trailing punctuation). Exact normalized hit returns cached response immediately (`0 tokens`, `₹0`).
2. **Layer 2 — Deterministic Skip-LLM Rules (`route: "rule_medical"` / `"rule_order_status"`):**
   - **Medical safety:** Keywords/phrases (`pregnant`, `pregnancy`, `breastfeeding`, `heart`, `bp`, `blood pressure`, `medication`, `medicine`, `doctor`, `diabetes`, `cholesterol`) → instant empathetic doctor-referral message (`0 tokens`, `₹0`), never medical advice.
   - **Order status (high-precision intent check):** Match explicit order-tracking/delivery-complaint intent (`where is my order`, `order status`, `track order`, `tracking`, `hasn't arrived`, `not delivered`, `order number`, `awb`, `kab aayega`, `order delayed`) rather than bare `"order"`/`"ordered"` so `"I ordered cold brew, how do I store it?"` passes through to Layer 3! Returns support handoff asking for order number (`0 tokens`, `₹0`).
3. **Layer 3 — Lightweight BM25 + Hinglish Retrieval (`top_k = 3` KB entries):**
   - Pure-Python BM25 (or TF-IDF + keyword boost, zero external vector DB) over `kb/kb-*.md` (top 2–3 entries only).
   - **Hinglish-to-English normalization map** expands query tokens before scoring (e.g., `kitne din` / `kab tak` → `days shelf life last expiry`, `ghar pe` / `kaise banaye` → `home recipe brew make`, `thanda` → `cold refrigerate`, `paisa` / `daam` → `price cost`, `chalta` → `last`).
   - Concise system prompt instructs the model to answer *only* from the 2–3 retrieved entries, decline off-topic questions politely, and admit uncertainty + offer support when `/kb` doesn't cover the question.
4. **Layer 4 — Smart Model Router (`route: "llm_lite"` vs `"llm_strong"`):**
   - **Escalate to strong model** (`Flash` / `120b`) only on angry/frustrated sentiment (`worst`, `pathetic`, `scam`, `refund`, `angry`, `damaged`, `spoiled`, `useless`, `!!`, all-caps) or multi-part/complex queries (e.g., multiple `?` or > 20 words + conjunctions).
   - **Route routine factual / Hinglish / off-topic queries** to lightweight model (`Flash-Lite` / `20b`).

### 5.4 Part B — KB, Eval Set & Honest Benchmarking *(Human partner decision)*
- **Knowledge Base (`/kb/`):** Preserve `kb-001` through `kb-005` verbatim from the official PDF, plus 10–15 new entries (`kb-006`–`kb-018`) covering Hazelnut Cold Brew, instant coffee preparation, bean grind sizes, `BREW15` offer terms, shipping & cancellations/refunds, allergens, bulk/corporate orders, and caffeine comparisons.
- **15-Question Exam (`eval/questions.txt` & `eval/expected.md`):**
  - 15 **distinct** questions matching the assignment mix: 2 medical (pregnancy, BP/heart medication), 1 off-topic (`"Who won the IPL?"`), 1 angry customer (delayed/damaged bottle), 2 Hinglish (`"cold brew kitne din chalega?"`, `"ghar pe cold brew kaise banaye?"`), 1 unanswerable (`"Do you have a cafe in Mumbai?"`), 1 order-status query, 1 tricky false-trigger check (`"I ordered cold brew, how do I store it?"`), and 6 normal coffee/offer/product questions.
- **Two-part honest evaluation:**
  1. **Primary Benchmark (`eval/run_eval.py`):** Runs `baseline.py` and `optimized.py` cold-cache on all 15 questions, saving `results_baseline.json` and `results_optimized.json`. Answers are **hand-graded** (`Good`/`Bad`) against `eval/expected.md` (with optional `eval/judge.py` cross-check). `README.md` shows the exact 5-column table + explicit cost formula.
  2. **Cache Simulation (`eval/cache_sim.py`):** Runs a separate 20-query stream containing realistic repeat/re-spaced queries to measure Layer 1 cache savings without distorting the 15-question exam.
- **Dubai Expansion Bonus (`/regions/regions.json` + `/regions/global|in|ae/` + `README.md`):** Show how shared facts (`brewing`, `caffeine`, `health-safety`) live in `/regions/global/`, while country overlays (`/regions/in/`, `/regions/ae/`) supply AED/INR pricing, UAE vs India delivery SLAs, and English/Arabic locale strings selected by `regions.json` without duplicating the handbook (kept outside `kb/` so `baseline.py`'s `glob("kb/*")` never hits a directory).

### 5.5 Part A — Mobile-First JSON Storefront + Brew Buddy Drawer *(Human partner decisions)*
- **Frontend Stack:** React + Vite + Tailwind CSS v4 + `lucide-react` inside `frontend/`.
- **Visual Direction:** Warm Indian specialty coffee editorial aesthetic — oat-cream `#FAF6F0` background, deep espresso `#1C1410` text, terracotta/amber `#C86D3B` accent, subtle surface cards `#FFFFFF` / `#F3ECE2`, generous touch targets (≥ 44 px), zero horizontal scroll at `375 px` width.
- **Data-Driven Architecture (`frontend/public/data/*.json`):**
  - `offer.json`: `{ enabled, code, bannerText, subtext, startDate, endDate }`. Banner reads `?previewDate=YYYY-MM-DD` (defaulting to current local date) and hides automatically outside `[startDate, endDate]`. Includes a subtle dev/demo hint or clean handling for `?previewDate=` verification in Loom.
  - `classic-cold-brew.json` (₹540, MRP ₹600, 200 ml × 6 pack, 3 benefits, ingredients, serving steps, 4 FAQs, reviews, `visualTheme` + optional `imageUrl`) and `hazelnut-cold-brew.json` (complete second product proving 100% template reusability).
  - **Product Imagery:** `ProductBottleSvg` renders distinct bottle/pack vector art parameterized by each product JSON's `visualTheme` (and seamlessly renders `<img>` if `imageUrl` is provided), ensuring zero broken image paths offline.
- **Live Brew Buddy Drawer:** Floating bottom-right button (`Brew Buddy`) opens a mobile-friendly bottom sheet / drawer connected to `POST /api/chat`. Each assistant bubble displays a subtle telemetry pill: `route` (`cache` / `rule` / `bm25+lite` / `bm25+strong`), `provider/model`, `tokens` (`in+out`), and `₹ cost`.
- **Safe Rollout Plan (`README.md`):** Staging preview deployment → automated/manual `375 px` mobile + `?previewDate=` checks → gradual traffic/feature-flag rollout → instant Git revert / `offer.json` kill-switch rollback.

### 5.6 Web Design Skills to Install (Post-Approval)
Before implementing `frontend/`, install these curated web design skills via `npx skills add`:
- `anthropics/skills --skill frontend-design` (intentional visual direction, palette, typography)
- `vercel-labs/agent-skills --skill web-design-guidelines` (spacing, contrast, touch target & accessibility audit)
- `vercel-labs/agent-skills --skill vercel-composition-patterns` (clean modular React components)
- `pbakaus/impeccable --skill impeccable` (final typography/layout/color polish pass)

Complemented by already-installed plugins: `chrome-devtools-plugin` (375 px viewport & console/overflow audit), `react-best-practices`, `coderabbit`, and `ponytail`.

---

## 6. What Is Left to the Builder

- Exact BM25 hyperparameter tuning (`k1`, `b`) and exact Hinglish synonym dictionary entries.
- Selecting exact currently-active free-tier Gemini and Groq model IDs from provider docs/APIs at setup time (stored in `.env.example` / `llm_client.py` defaults).
- Exact copy for the 10–15 new `/kb` entries, 15 eval questions, and Hazelnut Cold Brew product details (staying realistic and consistent across Part B and Part A).
- Exact component CSS/layout implementation inside `frontend/src/components/`, audited at `375 px` in Chrome DevTools.
