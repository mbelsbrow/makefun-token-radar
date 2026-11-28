# RUN PROMPT — Token Radar build (28 Nov 2026, slot opencode hari ini)

You are the `build` coding agent on InstaBox main01. Model: opencode/big-pickle (free, workspace default — do NOT switch models).

## FIRST — read everything before writing any code

In this repo dir `/data/home/makefun-opencode/bounties/makefun-token-radar/`:
1. `brief-opencode.md` — the full build brief. **The "KIT CHECK 27 Nov" block at its very top is authoritative and OVERRIDES the older sections below it** (dashboard/ not radar/, vendor/makefun-board.ts, screenshots max 512 KiB each, long side max 1440, short side min 800, dashboard source < 64 KB, dossier ≤ 1.5 MiB).
2. `research/improvisasi-01.md` — Improvisasi #1 + Putaran 2 patch (16 differentiators, architecture facts, forensic numbers). Read it in full; the 16 items are required, not optional.
3. `day-by-day-plan.md` — sprint plan (today = Hari 2, build day).
4. `warmup-snapshot-report.md` — snapshot facts already verified from the kit.

In the kit dir `/data/home/makefun-opencode/bounties/token-radar-01-kit/`:
5. `RULES.txt` — **authoritative over everything** if it conflicts with the brief.
6. `kit.json`, `competition.yaml`, `input/snapshot.json` (758 protocols, 40 watchlist, floor $50M — verify this yourself from the file; do NOT hardcode answers), `starter/` (skeleton only — do NOT reuse its fake names/numbers; copy only LICENSE and the vendor file unchanged).

## WHAT TO BUILD (repo dir = working dir, create it if needed)

- `main.ts` (repo root, Node 22 stdlib only): reads `input/snapshot.json` from the kit dir, fits the value model from the snapshot, writes `board.json` + `output/` dossier inputs; copies `dashboard/` and `screenshots/` to output; writes `dossier.json` with `buildDossier` from `vendor/makefun-board.ts` (copy the vendor file from the kit UNCHANGED).
- `dashboard/` (static files, no network references, total source < 64 KB): `index.html` + css + js + generated data. Sortable/filterable board, detail view for every protocol in the snapshot (never other protocols, never duplicates), value model + farm plans visible as page/panel. One model runs in BOTH `main.ts` and the page — name the functions clearly: `impliedValueOf`, `launchOddsOf`, `farmVerdictAtP10`; the detail view recomputes and must match `board.json`.
- `board.json`: 100–4000 rows, ranks exactly 1..N, `implied_value_usd` positive whole ≤ $1e14 and non-increasing with rank, `farm_steps` 3–12 strings of 20–600 chars, every watchlist slug covered, ≥ 60 rows outside the watchlist.
- `screenshots/` — exactly 3 real renders of this dashboard's own code in headless Chrome on this machine (google-chrome present): 1-board (Top-10 + KPIs above the fold), 2-detail (one protocol: snapshot figures + value breakdown + farm plan), 3-model-or-farm panel. 1440×900, DSF=1, deterministic `?shot=` modes. Each max 512 KiB, target 300–350 KB: convert PNG→JPEG with `/data/home/makefun-opencode/.venv-shots/bin/python` (Pillow 13.0.0, q80–88). First screenshot by name is the cover — make it the strongest.
- `serve.ts` for local play-testing in Chrome. `README.md` with a Run it section. `LICENSE` (MIT, copy from kit starter).
- Farm plans: per protocol, different per protocol, built from snapshot figures; 6–7 concrete steps, cost + time per step, gas fitted to chain (dated, real Nov 2026 levels — ETH ~$0.125/tx, NOT $8), netted to $ (capital + gas over hold, yield subtracted), verdict FARM / THIN / SKIP at P10 (Monte Carlo, seeded deterministic), "cost if it never launches" + cancel trigger per row.
- Weekly sequential farming calendar as the ONE beyond-the-board differentiator (week-by-week order under an hours/week cap). Plus: two-coin compare + executive `report.md` (top-30) inside `dashboard/`; "verify this entry in 60 seconds" panel mapping criteria 1–5 to evidence + function names (RULES allows judge-addressed text) — show it on the board screenshot and in source.
- Exclusion FIRST, before any ranking: wrapped / staked / bridged products of an already-trading token are OUT (binance-staked-eth, coinbase-bridge, base-bridge, …). One exclusion matrix applied IDENTICALLY to board, comps, and odds cohorts + audit table per excluded slug. USDD/stablecoin carve-out: its token IS the stablecoin (≈1× supply), never priced as a governance launch from the curve; stablecoins & L1s out of comps.
- Model: log-log OLS fitted from the ~128 live-token comps in the snapshot itself (never a hand-typed multiple); per-category curves shrunk to the global curve only if held-out improves; honest conditional launch odds (age-bucket cohort rates + shrinkage κ chosen by Brier time-split, k/n + Wilson intervals per bucket, TEST fall-with-age and report the result as-is); full Monte Carlo P10; diluted EV / crowd factor as third ranking axis; sort board by P10 expected value and make dashboard text state the same rule as the code; NO sparklines (snapshot has only scalar `change_7d` — use log-log scatter + residual histogram + calibration plot); ablation table (17 configs + new ones from the patch) with rejections and reasons; named-miss backtest (NAMES of protocols the model would miss + why).
- Design: dark terminal / dense table, one accent colour, monospace numbers right-aligned, one palette, no external images/fonts/CDN, no lorem, no empty states. Deterministic: no Date.now / Math.random / live API calls at build time. No live APIs at all (DexScreener/PumpPortal/Birdeye are NOT part of the entry).

## SELF-VERIFICATION (do all before finishing)

1. Node-check every JS file; run `main.ts` twice, confirm identical bytes.
2. Recompute at least 3 board rows by hand from `snapshot.json` and confirm dashboard figures match exactly.
3. Serve + headless Chrome screenshots: each exists, correct size, under 512 KiB, legible at judge size (1440×900), no console errors, renders with network off.
4. Determinism: no Date.now / Math.random / live API at build time.
5. Git: init repo, commit in logical steps (scaffold, model, dashboard, screenshots, README). Revise at least one file in a later turn after writing it first.
6. Write `BUILD_SUMMARY.md` in the repo dir: snapshot row count + fields found, model formula + validation numbers, files written, screenshot sizes, verification results, how to run it.

## HARD LIMITS — do NOT do these

- Do NOT run kit `bundle`, `check`, or `submit` — verification/submission is a separate step after user review.
- Do NOT create a GitHub repo, do NOT push anywhere.
- Do NOT touch `~/.makefun` (no login, no keypair use).
- Do NOT read or copy competitor repos (fynix39 etc.) — write all code yourself in this session.
- If a free-model limit appears (rate limit / quota / limit error): STOP immediately, write `LIMIT_HIT.md` in the repo dir describing the exact error, and exit. Do NOT switch to a paid model. Do NOT retry silently.

## How to work

Ship a minimal complete v1 first (model + board + dashboard + 3 screenshots, all gates green), then polish. Work efficiently; keep the final summary factual. If any brief requirement is impossible from the snapshot data, say so in BUILD_SUMMARY.md instead of inventing data.
