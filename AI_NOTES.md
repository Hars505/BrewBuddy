# AI Engineering Notes — Daily Brew

## 3 Mistakes Caught & Fixed

### 1. `IsADirectoryError` Risk in Untouched `baseline.py`
- **What went wrong:** The initial design placed the Dubai expansion subdirectories (`global/`, `in/`, `ae/`) inside `/kb/`.
- **How I caught it:** Checked untouched `baseline.py` line-by-line during design review: `for path in sorted(glob.glob("kb/*")): open(path)` assumes every entry in `kb/` is a plain text file and crashes with `IsADirectoryError` on subdirectories.
- **Fix:** Moved the multi-region blueprint into a sibling `regions/` folder (`regions/regions.json`, `regions/global/`, `regions/in/`, `regions/ae/`) and added a unit test (`tests/test_eval_and_regions.py::test_regions_json_has_in_and_ae_without_touching_kb`) verifying `kb/` stays strictly flat.

### 2. Visual Overlap & SVG Text Clipping at `375 px`
- **What went wrong:** `npm run build` and `tsc -b` passed cleanly, but inspecting the rendered `375×812` headless Chrome screenshot revealed `"DAILY BREW"` overflowing the 50px SVG bottle label and the floating `"Brew Buddy"` button overlapping the bottom-right corner of the Hero `"Ask AI"` button.
- **How I caught it:** Captured real `375×812` screenshots via headless Chrome CDP and inspected them visually.
- **Fix:** Widened the bottle SVG label (`x="81" width="58"`, adjusted font size to `7.5`), removed the redundant `"Ask AI"` button in `ProductHero.tsx` so `"Add 6-Pack"` spans full width, and re-captured the screenshot to verify zero overlap and `scrollWidth === 375`.

### 3. `pytest` Import Path & Banker's Rounding in Eval Summary
- **What went wrong:** Running `.venv/bin/pytest` directly failed with `ModuleNotFoundError` because the repo root wasn't on `sys.path`, and `summarize_results()` used `round(avg, 2)` which rounded `0.605s` down to `0.6s` due to Python banker's rounding.
- **How I caught it:** Ran TDD cycles for every module (`tests/test_llm_client.py` and `tests/test_eval_and_regions.py`).
- **Fix:** Added `pyproject.toml` (`pythonpath = ["."]`) so bare `pytest` works immediately on fresh clones, and switched latency rounding in `eval/run_eval.py` to 3 decimal places.

---

## 1 Decision Against AI / Default Suggestions

- **Decision:** Skipped `shadcn/ui` component scaffolding (`components/ui/*`) and FastAPI/Uvicorn in favor of lean custom Tailwind React components + a zero-framework Python stdlib `ThreadingHTTPServer` (`server.py`).
- **Why:** Installing a dozen generated Radix/shadcn wrapper files and an ASGI framework for a 1-page storefront and a single `/api/chat` endpoint adds boilerplate that slows down reading and live extension during a 60-minute technical interview. Keeping every component and HTTP route small and self-contained makes the whole codebase transparent in minutes.
