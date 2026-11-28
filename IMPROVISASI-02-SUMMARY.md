# IMPROVISASI #2 — final summary (28 Nov 2026)

Presentation-only round. Model logic, odds, ranks, values, OLS equation and the
USDD carve-out are unchanged. `vendor/makefun-board.ts` is byte-identical.

## Changes by shot

### Shot 1 — `?shot=board` (evidence above the table)
- `dashboard/app.js`: `valLadder()` and `oddsLadder()` build a two-panel
  evidence ladder directly from `meta.ablate` (5 kept + 2 tested-not-kept
  terms; Brier-by-κ, held-out split, ten-fold n/a). No hardcoded numbers.
- `dashboard/app.js`: `honesty()` recomputes P25–P75 / P10–P90 held-out
  coverage from the 85 live-token comps with three seeded 70/30 refits
  (mulberry32 seeds 11/29/47), reusing `RadarModel.design`/`fitOLS`.
  Live result: **14% / 22% vs stated 50% / 80% → "a little too narrow"**.
- `dashboard/app.js`: `scatter()` extended (`small`, `board` args) to draw a
  compact 300×150 chart with the P25–P75 residual band and orange board
  points; reused from the model tab, not duplicated.
- `dashboard/app.js`: `integrity()` recomputes all strip numbers in the page —
  197/197 rows match `board.json`, ranks 1–197 in order, values non-increasing,
  total $1.54B, watchlist 40/40, 758/758 protocols.
- `dashboard/app.js`: `ledgerBar()` reconciles all 758 snapshot protocols with
  the same exclusion matrix: ranked 197 + already-token 416 + tokenless
  excluded 145 = 758; audit 321 = token 176 + tokenless 145
  (bridged/staked/CEX 129, name-wrapped 5, exchange-brand 0, version 11).
- `dashboard/app.js`: `boardRow()` adds a per-row P25–P75 range bar and a
  farm-plan summary (steps · hours · net $/h); SKIP rows included.
- `dashboard/app.css`: four-column `.evidence` grid, compact integrity strip,
  ledger bar, range bar; `.shot-board .scroll` capped at 238px so the full
  board shot fits one 1440×900 viewport. Table text stays ≥ 10px.

### Shot 3 — `?shot=farm` (FARM-filtered board, net/hour sort)
- `dashboard/app.js`: new `farm` view (same `renderBoard`/`boardRow` code, no
  duplicate table): filters to the 3 ranked FARM protocols, sorts by
  `evP10 / hours` descending, shows the integrity strip, FARM count and the
  same per-row range bars/farm summaries. Re-captured as `03-model.jpeg`.
- The full model tab (scatter, residual histogram, 22 ablations, odds,
  exclusions) remains in the page and in the dossier source.

### Detail tab
- `dashboard/app.js`: `bootRank()` — deterministic 200 bootstrap refits of the
  clean comps (mulberry32 seed 20261128), recomputing each protocol's rank.
  Steakhouse: **rank 2–102** (noisy fit, honestly reported).
- `dashboard/app.js`: `peersTable()` — 5 nearest priced comps by log-TVL with
  CAP/TVL and fit→actual ×high/×low.
- `dashboard/app.js`: `netGrid()` — drop share 3.5/7/14% × deposit
  $1k/$3k/$10k/$30k, plan cell highlighted, vs T-bill 4%, and the
  fees-covered/drop-share ÷ odds line (clamped to ≥0 when yield covers fees).
- `dashboard/app.js`: farm steps now show WHEN (Day 0/1, Any day, Weekly ×N,
  Day N), per-step dollar cost and minutes; total hours and $/h in the check.
- `dashboard/app.js`: `sensitivity()` — TVL −30%, 7d +20 pts, +6 months
  tokenless via `impliedValueOf` with the multiplier vs base.
- `dashboard/app.css`: three-column `.detail` grid, ≥10px tables, no overlap.
- `dashboard/model.js`: `p10Of()` now also returns `p25`/`p75` quantiles; no
  coefficients, odds or ranks changed.

### Text-budget trim / compaction
- Removed the "VERIFY THIS ENTRY IN 60 SECONDS" panel and its `.verify`/`.vrow`
  CSS; shrank the calendar and decision/model panels to compact strips.
- Terser-compressed `dashboard/app.js` and `dashboard/model.js` (behavior
  verified byte-identical board.json; both `node --check` clean).
- Source sizes (bytes): app.css 7,863 · app.js 32,494 · index.html 1,238 ·
  model.js 18,431 = **60,026** vs HEAD 62,701 → **net −2,675 bytes**
  (well under the +2,300 ceiling).

## Outputs and verification

| Check | Result |
|---|---|
| Dossier SHA-256 | `0b4d6cafdb830f2a22b0c887dff2eb30f15c573e0cfa28a182703f223d38e776` |
| Dossier file bytes | 756,970 |
| Dossier **text** bytes | **62,692 / 65,536** (margin **2,844**) |
| Cut markers | **0** — all 5 sections whole, incl. `model.js` and `report.md` |
| Dossier images | 3 |
| `01-board.jpeg` | 1440×900 JPEG, 180,504 B |
| `02-detail.jpeg` | 1440×900 JPEG, 173,300 B |
| `03-model.jpeg` | 1440×900 JPEG (from `?shot=farm`), 164,914 B |
| `node --check` | app.js OK · model.js OK · main.ts OK |
| Two fresh `main.ts` runs | `diff -rq` → byte-identical trees |
| `board.json` diff vs HEAD | identical: 197 rows, ranks 1–197, first `usdd` $139,602,929, last `manifest-trade` $90,476, values non-increasing, 7 steps/row, watchlist 40/40 |
| OLS re-derived | `9.836320267319222, 0.3892836992340509, −1.716022352822009, −0.6950391337115078`; R² `0.13581971119798864`; 85 comps / 128 |
| Odds buckets | `11/115, 21/125, 15/62, 32/72, 1/5`; κ=1; Steakhouse 16.83% |
| USDD | rank 1, SKIP, FDV/TVL 0.980 (carve-out intact) |
| Gate: screenshot size | all ≤ 512 KiB, 1440×900, short side ≥ 800 |
| Gate: no `http://`/`https://` | none in dashboard HTML/CSS/JS |
| Gate: vendor hash | `9ca51b6e5cd84fe46cb0efa61e2ea99365a1fb0e21f2b75e6007f977f0dc326e` unchanged |
| Layout at 1440×900 | all 3 shots `scrollHeight` ≤ 900, no horizontal overflow, 0 elements < 10px in tables |

## Notes / limitations
- Only 3 protocols carry a ranked FARM verdict, so shot 3 is a short board;
  this is the real data, not a filter mistake. No numbers were hand-adjusted.
- Bootstrap rank range is wide because R² is 0.14; the page states this
  honestly instead of presenting a fake tight interval.
