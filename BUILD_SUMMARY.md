# Token Launch Radar — build summary

**Status: built and verified locally. Not submitted.** No `bundle`, `check` or `submit` was run; no GitHub repository was created or pushed.

## What ships

- `main.ts` — Node 22 stdlib entrypoint. Reads the sealed snapshot (default `/input/snapshot.json`), runs the shared model in a `node:vm`, and writes `/output/board.json`, `/output/dashboard/`, `/output/screenshots/` and `/output/dossier.json` via the unchanged `vendor/makefun-board.ts`.
- `dashboard/model.js` — the single model source. The page loads it with `<script src="model.js">`; `main.ts` executes the same bytes in a vm. Named entry points: `impliedValueOf`, `launchOddsOf`, `farmVerdictAtP10` (plus `p10Of`, `farmPlanOf`, `buildRadar`). No `Date.now`, `Math.random`, network or live data: all draws come from a seeded xorshift keyed by slug and `as_of`.
- `dashboard/index.html`, `dashboard/app.css`, `dashboard/app.js` — offline dark-terminal dashboard: sortable/filterable board, a detail view for every ranked protocol that recomputes and prints a MATCH line, value-model charts (log-log scatter, residual histogram, calibration), 321-row exclusion audit, weekly farming calendar, two-coin compare, executive `report.md`, and the "Verify this entry in 60 seconds" panel on the board screenshot.
- `screenshots/01-board.jpeg`, `02-detail.jpeg`, `03-model.jpeg` — real headless-Chrome renders at 1440×900, 300–350 KB each.
- `serve.ts` — local-only static server for play-testing (`node serve.ts 4173 out/dashboard`).

## Model decisions

- Exclusions run first; one matrix is applied to the board, the comps and the odds cohorts. Stablecoins and L1s are also out of the comp set. USDD is a carve-out: its token *is* the stablecoin, so value ≈ supply and no launch multiple is applied; the carve-out changes value, not odds.
- Log-log OLS is fitted from 85 clean comps out of 128 positive-mcap live rows: `ln(mcap) = 9.836 + 0.389·ln(TVL) − 1.716·winsor(7d)/100 − 0.695·ln(1+age)`. Validation: R² 0.14, fit MdALE 1.13, PRESS 1.28, seeded splits 1.99/1.27/1.09, time split 1.32 (listed_at, not a walk-forward). Tie band 0.86 > split noise 0.43. Per-category curves were tried over κ ∈ {0,2,5,10,20}; the best held-out gain (1.38 vs 1.53) is inside the tie band, so they are shrunk to the global curve.
- Odds are honest age-cohort prevalences with shrinkage κ = 1 chosen by Brier time-split. Wilson intervals are reported. Fall-with-age is supported on the four populated buckets and reported as NOT monotone over all five (5y+ has n = 5 and reverses). No expected wait time is inferred.
- Board value is the 10th percentile of 512 seeded Monte Carlo draws of `odds × fitted FDV`; rank is descending by that P10 EV, ties by slug.Diluted EV divides by the TVL/$1k crowd proxy and is labelled a proxy, not a census. No sparklines: the snapshot has only a scalar `change_7d`.
- 22 ablation configs are recorded; unrun variants are marked NOT RUN rather than given invented scores. Named misses are listed with their errors. Seven costed farm steps per row include dated Nov-2026 chain gas (ETH $0.125/tx), bridge, slippage and yield; verdicts use `farmVerdictAtP10` with cost-if-never-launches and a cancel trigger. The calendar packs rows sequentially under a 12 h/week cap.
- Limitations, reported in the page: low R², cross-sectional prevalence rather than hazard, assumption of 12% float and 2–12% airdrop, and a small 5y+ cohort.

## Verification performed

- `node --check` on all dashboard JS; `main.ts` runs clean twice into fresh directories with byte-identical trees (`diff -rq`, including the dossier).
- Gate-shape suite: 197 rows, ranks 1..N, positive whole values ≤1e14 and non-increasing, all 40 watchlist slugs covered, 157 rows outside the watchlist, 7 farm steps per row within 20–600 chars, 3 screenshots (313–315 KB, 1440×900), dashboard source 65,046 bytes with no http/https address, dossier 1,324,945 bytes ≤1.5 MiB and byte-for-byte equal to `buildDossier('/output', {text_max_bytes: 65536})`, text 65,487 bytes with no cut.
- Independent hand recomputation (a separate script that reimplements hash, xorshift, gamma/beta sampling and the quantile without importing `model.js`) matches the board exactly at ranks 1, 2, 3, 50 and 197.
- Headless Chrome with `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1`: CDP captured zero console errors, zero warnings and zero failed requests on all three screenshot views. The board view's verify panel is inside the 1440×900 viewport; the detail view prints `RECOMPUTE MATCH`.
- No live APIs, `Date.now` or `Math.random` in the build path.

## Run locally

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/input/snapshot.json
node serve.ts 4173 out/dashboard
# open http://localhost:4173/?shot=board (or detail / model)
```
