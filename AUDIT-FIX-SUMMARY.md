# Audit-fix summary — token-radar-01 (28 Nov 2026)

All 8 fixes from `AUDIT-FIX-BRIEF.md` were applied. No `bundle`, `check`, `submit`, GitHub repo or push was performed. Only the free model was used.

## Fixes applied

1. **README.md (new, repo root).** Kit template filled: owner `mbelsbrow`, repo `makefun-token-radar`, slug `token-radar-01`, exact badge lines, description, runnable `## Run it` block, no referral placeholder, footer point at the bounty. No `{placeholder}` remains. Not part of the dossier text.
2. **Break-even odds (dashboard/app.js, `renderDetail`).** `recompute(r).verdict.breakEvenOdds` (a string, hence `NaN%`) replaced with `RadarModel.farmVerdictAtP10(proto(r), S.ctx, 1000).breakEvenOdds` rendered by `pct(...)`. Label unchanged. Live detail view now reads `Break-even odds 100.0% at the assumed 3% share.` for Steakhouse; no `NaN%` anywhere.
3. **Carve-out labels.**
   - `dashboard/model.js` `farmPlanOf` step 7 now says, for `val.carveOut` rows, "No governance token can list — the token IS the stablecoin itself; hold for yield only, then exit with … (carve-out FDV $XM ≈ supply, no launch multiple)." Non-carve text unchanged.
   - `dashboard/app.js` `renderDetail` labels FDV `Implied FDV (carve-out: FDV = supply, no float)` when `r.carve`; the 12% float label stays for all other rows.
   - `dashboard/model.js` step 1 appends ` (the stablecoin itself is the token.)` on carve-out rows only.
   - Verified on `?view=detail&slug=usdd`: FDV $1.03B carve label, step 1 suffix, step 7 carve text, `RECOMPUTE MATCH`, no `NaN%`.
4. **Negative real cost presented as a gain.** `dashboard/model.js` step 7 and `dashboard/app.js` sandbox show negative `realCost` as `a $4.13 net gain (yield exceeds costs)` / `Net +$4.13 if it never launches (yield $8.63 − costs $4.50; capital comes back on exit)`; the three capital tiers show `+$X net gain`. Positive costs keep the existing wording. Raw `realCost`/`noLaunch` values in the model are unchanged.
5. **Dossier text trimmed** (`main.ts` `executiveReport`): Top 30 → Top 20 table, `## Model` wording compressed with every number kept, and the redundant right-hand sort-rule span removed from the board banner. A small additional pass removed only redundant wording/labels from dashboard source (no numbers, validation, odds table, farm-step substance, ablation reasons or logic were cut) because the three listed cuts alone were not enough to keep `report.md`'s tail inside the cap after fixes 2–4 added source bytes.
6. **Board banner (dashboard/app.js, `renderBoard`).** Removed `<span class="tiny dim">…sortRule…</span>`; the left prose still states the full sort rule. Live banner has zero `.tiny.dim` spans and no duplicate rule.
7. **Fall-with-age wording (`main.ts` `executiveReport`).** Now prints `No-token share falls 90%→83%→76%→56% (4 buckets); 5y+ reverses (n=5). Cohort prevalence rises 10%→44% — prevalence, not hazard.` All percentages are computed from `m.odds.noTokenShare` and `m.odds.buckets`, not hardcoded.
8. **Ablations 1–22 fit the model screenshot** (`dashboard/app.css` `.ablate` rule + `class="mini ablate"` on the table in `dashboard/app.js`). Live probe: row 1 top 434, row 22 bottom 748 (viewport 900, footer ~876), `scrollH == clientH == 328` — all 22 rows visible with no scrolling; the rest of the page was not shrunk.

## Build outputs

- Dossier SHA-256: `39d31e797587bb66c5e0e9a8c9020c8d58c059026198b431648a73b73d309e6a` (file size 836,052 bytes; identical in both runs).
- Dossier text: **65,373 bytes** — no cut line, `report.md` model-summary tail fully present.
- Note on the ≤63,500 target: **not reached.** The three cuts the brief allows remove ~650 bytes while fixes 2–4 add ~900 bytes of judge-visible source; the removed `report.md` tail would otherwise be cut. Extra non-substantive wording compression recovered the net and left 163 bytes of headroom (vs 49 before), but reaching 63,500 would require cutting a further ~1,873 bytes of evidence/logic, which the brief forbids. Every number, verification line, odds bucket, farm step and ablation reason is intact.

## Screenshots (re-captured, 1440×900, DSF=1, headless Chrome, deterministic `?shot=`, offline resolver rules)

| File | Size |
|---|---:|
| `screenshots/01-board.jpeg` | 188,675 bytes (184 KiB) |
| `screenshots/02-detail.jpeg` | 187,038 bytes (183 KiB) |
| `screenshots/03-model.jpeg` | 201,007 bytes (196 KiB) |

All ≤512 KiB. Live DOM probes confirmed the new content: no `NaN%` and `RECOMPUTE MATCH` on the detail view, USDD carve-out labels on its detail view, no duplicated sort rule on the board banner, and ablation rows 1–22 visible on the model view.

## Verification

- `node --check` passed on `dashboard/app.js`, `dashboard/model.js` and `main.ts`.
- `main.ts` run twice into fresh `/tmp/fix-out1` and `/tmp/fix-out2`: `diff -rq` reports identical trees; both dossiers hash to the SHA above; build exits 0 on all gate-shape checks.
- Gate checks: 197 rows, ranks 1..N, values non-increasing and safe integers ≤1e14, 7 farm steps per row (20–600 chars), unique slugs, 40/40 watchlist covered, 3 screenshots at 1440×900 ≤512 KiB, dashboard source free of http/https addresses, dossier text under 65,536 bytes with no cut.
- No console errors or failed requests were logged by CDP during the three captures.
