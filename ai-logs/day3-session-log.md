# Day 3 AI Steering & Verification Transcript (Sanitized)

## 1. WebGL Full-Color Cutout Particle Morph & Unconstrained Scroll
- **User Prompt:** Preserve the 3D WebGL stage but replace monochrome dots with full-color studio photography cutouts fading cleanly into dark `#1D110B` canvas (`PNG without background`), restore the liquid-wave + progress-bar preloader, render a borderless stationary top-to-bottom progress bar (`Roast`, `Grind`, `Steep`, `Filter`, `Bottle`), switch particles to in-place random scatter with a generous image hold window, rename `Ask Brew Buddy AI` -> `Ask Brew Buddy`, replace brand bean icon with a steaming coffee cup, and optimize for big screens, medium tablets, and `375 px` phones with continuous scroll-scrubbing.
- **Debugging & Fixes Caught:**
  - *GPU Texture Reload Bug:* `stages.map(...)` in `PinnedVisualStage.tsx` regenerated a new array reference on step change, disposing and reloading WebGL textures mid-transition (black frame). Fixed by memoizing `imageUrls` and keying Three.js textures by `urlsKey` in `PhotoParticleMorph.tsx`.
  - *Preloader `-1%` Clamping Bug:* Initial `requestAnimationFrame` timestamp before `performance.now()` produced `-1%` on frame 1; clamped `p` in `Preloader.tsx`.
  - *Vanishing Image Plateau:* Extended transition curve `morphT = smoothstep(0.24, 0.76, rawT)` with `solidAlpha >= 0.36` floor so studio cutouts stay crisp around chapter stops and retain recognizable shape at peak scatter.
- **Verified:** Chrome headless WebGL checks (`1680x960`, `820x1180`, `375x812`) -> zero GLSL/JS runtime errors, zero horizontal overflow (`scrollWidth === 375`).

## 2. Honest Audit & Fix of `support_tool/store.py` at 1,00,000 Orders
- **User Prompt:** Evaluate whether the README scaling claims hold literally on `store.py`, then fix all gaps and verify with `EXPLAIN QUERY PLAN` + a 100k-row benchmark.
- **5 Defects Caught & Fixed:**
  1. `WHERE customer_phone = ? OR UPPER(order_id) = ? OR UPPER(awb) = ?` forced a full table scan (`SCAN orders`). Fixed with `COLLATE NOCASE` columns + indexed `UNION` (`search_orders`) and primary-key lookup (`send_reply`).
  2. `sync_from_csv()` wiped and re-inserted all rows on startup/mtime changes; added `sync_meta` (`schema_v = '2'`, `(st_mtime_ns, st_size)` signature).
  3. `list_open_tickets()` & `list_delayed_shipments()` loaded all `'shipped'` rows into Python loops; pushed `created_at < cutoff` into SQL using `idx_orders_status_created`.
  4. `_open_ticket_counts()` grouped the entire `tickets` table per search; added status-leading `idx_tickets_status_phone` scoped to `phones`.
  5. Added `threading.RLock()` and SQLite `WAL` mode (`busy_timeout=5000`).
- **Measured Result (`100,000` temporary rows):** Warm boot `0.47 ms`, `search_orders` (300 lookups) `p50 = 1.177 ms`, `p95 = 1.299 ms` vs naive CSV scan `205.67 ms` (`175x` speedup); zero `SCAN orders` in `EXPLAIN QUERY PLAN`.

## 3. Persistent SQLite Semantic Cache + Playwright Visual CI + ₹200 Budget Cap
- Replaced in-memory `self.cache` in `optimized.py` with `SQLiteSemanticCache` (`support_tool/chat_cache.db`, entity/variant guard + cosine/trigram matching) while keeping `eval/run_eval.py`, `eval/cache_sim.py`, and pytest (`tests/conftest.py`) isolated on `:memory:`.
- Added Playwright visual regression suite (`frontend/playwright.config.ts`, `frontend/tests/visual.spec.ts`, baselines at `1280x800` & `375x812`) and `.github/workflows/ci.yml`.
- Updated `BUDGET_CAP_INR` from `100` to `200` across `llm_client.py`, `.env`, `.env.example`, `tests/test_llm_client.py`, `AGENTS.md`, `README.md`.
