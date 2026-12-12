# AGENTS.md — Daily Brew AI Coding Instructions

## Project Overview
Daily Brew is an Indian D2C coffee brand assignment combining:
- **Part B (Mandatory):** Optimizing the "Brew Buddy" AI assistant (`baseline.py` vs. `optimized.py`) over a flat `/kb` handbook and 15-question `/eval` exam.
- **Part A (Storefront):** A mobile-first (`375 px`) React + Vite + Tailwind product template driven by JSON files in `frontend/public/data/`, served alongside `/api/chat` via `server.py`.

## Folder Layout
- `llm_client.py` — Shared Gemini primary + Groq automatic failover adapter + `₹100` spend guard.
- `baseline.py` — Untouched starter logic (`load_kb`, `SYSTEM_PROMPT`, `answer`) wired to `llm_client.call_llm`.
- `optimized.py` — 4-layer pipeline (`cache` -> `deterministic rules` -> `BM25 + Hinglish retrieval` -> `lite/strong router`).
- `server.py` — Python stdlib HTTP server serving `POST /api/chat`, `GET /api/health`, and `frontend/dist/`.
- `kb/` — Flat knowledge base files (`kb-001.md`..`kb-018.md`). **Never put subdirectories inside `kb/`.**
- `regions/` — Dubai expansion config (`regions.json`, `global/`, `in/`, `ae/`). Kept outside `kb/` so `baseline.py` `glob("kb/*")` never opens a directory.
- `eval/` — `questions.txt` (15 distinct questions), `expected.md`, `run_eval.py`, `cache_sim.py`, `judge.py`.
- `frontend/` — React + Vite + GSAP ScrollTrigger + Tailwind + `lucide-react` 375 px storefront + `BrewBuddyDrawer`.
- `support_tool/` — Part C SQLite-indexed internal orders (`orders.csv`) & tickets (`tickets.csv`) triage CLI and `/support` web dashboard.

## Commands
- Install Python deps: `pip install -r requirements.txt`
- Run unit tests: `pytest tests/ -v`
- Run Part B benchmark: `python eval/run_eval.py`
- Run Layer 1 cache simulation: `python eval/cache_sim.py`
- Build & serve full app: `cd frontend && npm ci && npm run build && cd .. && python server.py`

## Non-Negotiable Rules
1. **Never alter `baseline.py` logic or prompt.** Only wire `call_llm` through `llm_client.py`.
2. **Keep `kb/` strictly flat.** No nested folders or non-KB config files inside `kb/`.
3. **Never give medical advice.** Pregnancy, heart conditions, blood pressure, or medication queries must immediately refer to a doctor (`0` LLM tokens).
4. **Prevent false-positive order shortcuts.** `"I ordered cold brew, how do I store it?"` must route to storage retrieval, not order-status handoff.
5. **Keep code lean.** No vector databases (Pinecone/Chroma/FAISS), no LangChain, no FastAPI bloat.
6. **Never hard-code product copy or promo dates in JSX.** Everything comes from `frontend/public/data/*.json` and respects `?previewDate=YYYY-MM-DD`.
7. **Protect secrets & budget.** Never commit `.env` or keys. Stay within the `₹100` spend cap.
8. **Honest measurement.** Keep the 15 eval questions unique (cold-cache) and record real provider/model/token counts per run.
