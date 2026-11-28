# KIT CHECK 27 Nov 2026 (~12:35 WIB) — corrections from the downloaded kit (RULES.txt is authoritative; brief corrected where it differed)

- Snapshot inspected from the kit itself (`input/snapshot.json`, as_of 2026-11-14, DefiLlama fetch 2026-11-14T01:18:33Z): **758 protocols** (≥$5M TVL), **40 on the watchlist** (floor $50M), 342 no-token overall. The "six protocols" mention below is wrong; the starter writes 200 board rows (40 watchlist + 160 pre-token below floor).
- **Screenshots: 3–4 images, max 512 KiB each, long side max 1440, short side min 800** (NOT exactly 3 / 256 KiB / 1280 / 480 as written below — a 1280x480 shot fails the gate on the short side). Keep each shot 300–350 KB: three at the 512 KiB cap exceed the 1.5 MiB dossier.
- **Dashboard folder is `dashboard/` (not `radar/`), max 400 files / 4 MiB** (not 993 / 48 MiB), no network references in any file. Board goes to `/output/board.json`.
- **Vendor file is `vendor/makefun-board.ts`** (not `makefun-radar.ts`); `main.ts` imports `buildDossier` from it.
- **Dashboard source budget: keep under 64 KB** (dossier text cap 65,536 bytes, or the judge reads a cut-off source).
- Board: 100–4,000 rows, ranks exactly 1..N, `implied_value_usd` positive whole ≤ $1e14 and non-increasing with rank, `farm_steps` 3–12 strings of 20–600 chars, every watchlist slug covered (≥60 rows outside the watchlist).
- Full findings: `warmup-snapshot-report.md` in this folder. Kit tarball + extracted kit kept here (`token-radar-01-kit.tar.gz`, SHA-256 `e71ba27817d689fa724c8ab8eb7fc66e7bfe61557ef658cf381336c6ef2d7fd4`).
- Reference repo `fynix39/token-radar` confirmed public on GitHub (27 Nov 12:37 WIB).

# BUILD BRIEF — make.fun bounty "Build the best token launch radar"

Slug: `token-radar-01`
Bounty: https://make.fun/bounty/token-radar-01
Kit: https://make.fun/c/token-radar-01/kit
Pot: $1,325 USDC, 10 paid places (1st $1,000, 2nd-5th $50 each, 6th-10th $25 each)
Deadline: Mon 14 Dec 2026, 17.00 WIB. No intermediate rounds shown — Development 14 Nov to 14 Dec, Final 14-15 Dec. Late entry is no weaker for it; final is judged afresh.
Leader at check 27 Nov 05.16 WIB: @kiencx 96.7%, then @beni-1997 96.7%, @kevin 96.7%.
Account: @mbel-gds / GitHub mbelsbrow. Free to enter, no deposit.
Repo dir (on main01, to be created by opencode): /data/home/makefun-opencode/bounties/makefun-token-radar/

## Critical correction — what this bounty actually is

This is NOT a live pump.fun / Solana new-token feed. Do NOT build a live DexScreener / PumpPortal dashboard as the entry.

From the live brief: read a sealed snapshot of protocols, work out which ones still record no token, rank them by what their launch would be worth, and hand in a web dashboard that shows the board, a detail view for each protocol and the steps to farm it. An AI judge compares dashboards two at a time.

Official brief wording: it ranks the protocols in the snapshot by token-launch value, and reads the 2026-11-14 snapshot in data/snapshot.json (do not hardcode answers; the model you fit from those figures is judged on a held-out snapshot, and this is the main thing the judge looks at).

FIRST STEP before any modelling: open the kit and inspect data/snapshot.json as supplied. Record: how many protocols are in that file, their fields (TVL, 7-day growth, time with no token, share of farm capital, chains, category, age), and whether the reference table in the kit (4 protocols) matches the snapshot or not. The brief text mentions six protocols in the snapshot; competitor repos built from a wider DefiLlama snapshot show 198-289 ranked rows from 758 protocols. Do NOT assume either number — report what the kit file actually contains, and build the ranking from that file only. If the kit file differs from the brief summary, follow the file + the kit RULES, and flag the discrepancy in the final summary.

## Value model — the main thing the judge looks at

- Terms come from snapshot figures only: TVL, seven-day growth, time with no token, each protocol's share of farm capital.
- Each term's coefficient is fitted by least squares, with a value term for every protocol, and tested on data the model never saw (held-out test). The fit must be reproducible from data/snapshot.json in a file the kit builds — not a fitted number typed in by hand.
- The model must separate a token's trading value from a protocol's pre-token value.
- Show the model honestly: formula printed on the page, calibration source, validation numbers (leave-one-out / split / walk-forward errors), what was rejected and why (ablation). Show uncertainty: ranges, not fake precision. Never invent a launch date or a promised airdrop yield.
- Exclusion rule FIRST, before any ranking: wrapped / staked / bridged products of a token that already trades are out. List every excluded protocol with its reason in an audit panel. A wrapped token at the top kills credibility instantly.
- Reference for what good looks like (learn, do not copy): fynix39/token-radar — log-log comps curve fitted on the snapshot itself, launch odds as empirical cohort rates by category x age, validation printed in dashboard, farm verdicts at P10. Beat it on cleaner uncertainty display, better farm economics, and faster comprehension in 3 screenshots — do not just stack extra multipliers without ablation evidence.

## Farm plans

- A farm plan for each protocol, different per protocol, built from snapshot figures.
- Each plan names the protocol, capital, cost and time. Cost is every cost to farm it. Plan is scored by cost and time.
- 6-7 concrete steps per protocol, cost + time per step, gas fitted to chain, netted to $ (capital + gas over hold), verdict FARM / THIN / SKIP at P10 (not point estimate). Generic "join Discord, use protocol" steps lose.

## Dashboard

- radar/ as static files: index.html that opens in desktop Chrome and works, sortable and filterable board, detail view for every protocol in the snapshot (never other protocols, never the same protocol twice), value model and farm plans visible as a page or panel.
- Every figure shown must match the snapshot; every computed figure must come from a figure in the snapshot.
- Design: one palette, spacing and type that read as one design. Dark terminal / dense table, one accent colour, monospace numbers right-aligned, sparklines. No external images, fonts or CDN — dashboard must render with no network. No lorem, no empty states.
- Differentiator beyond the board (pick one and do it well): portfolio planner (capital + hours/week -> optimal farm set, deterministic), or nearest traded comparable per row, or category breakdown + movers. Do not crowd the board screenshot.
- Screenshots (exactly 3, each max 256 KiB, long side max 1280, short side min 480, real renders of this dashboard's own code):
  1. board view — every protocol ranked, Top-10 + KPIs above the fold
  2. detail view — one protocol, snapshot figures + value breakdown + farm plan
  3. value model or farm plan panel
- main.ts at repo root, Node 22 stdlib only, copies radar/ and screenshots/ to output and writes dossier.json with buildDossier from vendor/makefun-radar.ts (copy vendor file from kit unchanged). Run twice, identical bytes.
- serve.ts for local play-testing in Chrome.

## Files

- LICENSE (OSI-approved, MIT), main.ts, vendor/makefun-radar.ts (unchanged), serve.ts, radar/ (index.html + css + js + generated data from snapshot), data/snapshot.json read from kit (do not hardcode answers), screenshots/, README.md with Run it section. No placeholder strings.
- radar/: max 993 files / 48 MiB, no symlinks, no network references.

## Verification (do all before finishing)

1. Node check every JS file; run main.ts twice, confirm identical bytes.
2. Recompute at least 3 rows by hand from snapshot.json and confirm dashboard figures match.
3. Serve + headless Chrome screenshots: each exists, correct size, under 256 KiB, legible at judge size, no console errors, renders with network off.
4. Determinism: no Date.now / Math.random / live API calls at build time. Live APIs (DexScreener, PumpPortal, Birdeye) are NOT part of the entry — if a live tab is considered, it must be clearly labelled as a separate optional supplement that does not affect ranking, and must degrade offline. Safer: skip live entirely.
5. Git: init, commit in logical steps, revise at least one file in a later turn.
6. Final summary: snapshot row count + fields found, model formula + validation numbers, files written, screenshot sizes, verification results, how to run it. DO NOT run bundle, check, or submit — another step handles those after user review. DO NOT create GitHub repos, do not push, do not touch ~/.makefun.

## Rules

- All code written by opencode in this session. Do not copy competitor repos verbatim. Kit starter is a static skeleton with fake names / numbers — do NOT reuse its fake data or its four protocols.
- If a free-model limit appears, say so and stop — do not switch to a paid model without user approval.

## IMPROVISASI #1 — Day 1 research synthesis (27 Nov 2026, from research/01–04 + improvisasi-01.md)

Read `research/improvisasi-01.md` first. Prioritised differentiators for this build (do all 10; the "standard package" below is the entry bar, not the edge):

1. Honest conditional launch odds: age-bucket cohort rates + shrinkage κ (chosen by Brier time-split), show k/n + Wilson intervals per bucket, TEST whether odds fall with age in this data and report the result as-is. Do NOT claim a fitted Kaplan–Meier curve — this snapshot has no token launch dates (listed_at is the DefiLlama listing date, 2 null on watchlist). Hazard framing is interpretation only.
2. Per-category log-log curves shrunk to the global curve — keep only if held-out improves.
3. Full Monte Carlo P10: bootstrap curve × Beta odds posterior × airdrop% distribution × expensive gas, seeded deterministic. Farm verdict FARM/THIN/SKIP from P10, not point estimate.
4. Two-way farm economics: subtract yield from cost; dated upper-end gas per chain; state cross-chain bridging cost; per row show "cost if it never launches" + cancel trigger ("cancel if TVL < $X / gas > $Y").
5. Explicit USDD/stablecoin handling: its token IS the stablecoin (≈1× supply), not a governance token from the curve. Show this handling.
6. Break-even airdrop-share sandbox ON BY DEFAULT in the detail view + verdicts per 3 capital tiers.
7. Downside-first sort toggle: sort the board by P10 as well as expected value.
8. Named-miss backtest: list NAMES of protocols the model would miss + why, not just average error.
9. Weekly sequential farming calendar as the ONE beyond-the-board differentiator: week-by-week order under an hours/week cap (not just a farm set).
10. File-size discipline (official tie-break is smaller judged file): 3 shots 300–350 KB each (if 4 shots, ~230–250 KB each), dashboard source <64 KB, dossier ≤1.5 MiB. Screenshots DSF=1, 1440×900, deterministic `?shot=` mode.

Standard package (must match top-3): log-log OLS fitted from ~128 live-token comps; every term passes 2 held-out tests (LOO via PRESS + seeded split + time-split by listed_at — name the time-split correctly, it is NOT a genuine historical walk-forward on a one-date sample); 17-configuration ablation + rejection table; full 758 audit with wrapped/staked/bridged exclusion BEFORE ranking; p10–p90 ranges per row; cover self-check + KPI strip; separate fitted implied-mcap from implied-FDV (FDV = mcap/float 8–18%, labelled assumption); farmer share `allocation ≈ P_launch · (FDV/TVL) · airdrop% · (C/TVL)`; transcript bundle must name EVERY code-writing session, never re-type code byte-identical (counts as "copied").

## IMPROVISASI #1 — PUTARAN 2 patch (27 Nov sore, from research/05, 06, 07 — read research/improvisasi-01.md "Tambalan Putaran 2")

Architecture fact that decides whether any of the above is visible to the judge: **the judge reads ONLY the three screenshots + the `dashboard/` source text.** `main.ts`, `lib/`, `board.json`, `data.js` are NOT in the dossier text. So: ONE model runs in BOTH `main.ts` and the page; name the functions clearly (`impliedValueOf`, `launchOddsOf`, `farmVerdictAtP10`); the detail view recomputes and matches board.json. Add a "verify this entry in 60 seconds" panel mapping criteria 1–5 to evidence + function names (RULES explicitly allows judge-addressed text) — show it on the board screenshot and in source. The 4th screenshot may never be seen by the judge; all validation proof must live in the 3 shots or the source. Cover = first screenshot by name.

New differentiators: (11) diluted EV / crowd factor — third ranking axis, `crowd = TVL/$1,000`, `diluted_EV = EV/crowd`, diluted-first sort toggle, crowd step per farm plan, crowd lab (sensitivity ×0.5/×1/×2/×5), labelled a proxy not a census. (12) Judge-first ordering — first screen answers criterion 1 first (decision → evidence → model); submit early + iterate dev (playoff-12 target). (13) Two-coin compare + executive report.md (top-30) inside `dashboard/` so the judge reads it as dossier text. (14) NO sparklines — the snapshot has only a scalar `change_7d`, no time series; use log-log scatter + residual histogram + calibration plot instead. (15) New ablations: Gaussian-kernel comps, asymmetric growth (down ×0.8 / up ×0.5), exponential maturity, 3D odds buckets (age × TVL × growth), 12-month odds horizon, κ chosen by validation. (16) ONE exclusion matrix applied IDENTICALLY to board, comps, and odds cohorts + audit table per excluded slug.

Hard corrections from the code autopsy: stablecoin/CDP carve-out — 7 of 7 competitor repos price USDD as a governance launch (Billsmokes $194.2M at #4; siguzam ~$600M+); USDD is separated (its token IS the stablecoin, value ≈ supply), stablecoins & L1s out of comps. Board value from a FITTED curve, never a hand-typed multiple (two repos with the same statistical label report 0.2138 vs 0.1691 — 21% apart from comp filtering alone; one includes mcap ≤ 0 in its median). Real dated gas (ETH ~$0.125 Nov 2026 — fynix $8 = 64×, OlosLabs $4 = 32×), cheapest chain (not `chains[0]`), full netting (gas+bridge+slippage+yield give-up), verdict on P10 expected (not point), stop-TVL, break-even odds. NEVER convert prevalence into a hazard (OlosLabs unit error: 1/odds years as "expected wait"); do NOT use PAVA smoothing for the fall-with-age test (it erases the signal). Sort the board by P10 expected value; displayed numbers must equal the formula output exactly (ties broken by slug); dashboard text must state the same sorting rule as the code (fynix39's text claims EV sort while its code sorts by implied). Honest validation: tie band LARGER than split noise (fynix used 0.03 against 0.2–0.4 noise), multi-seed splits, primary metric declared before tuning, never tune thresholds after seeing results. Forensics (verified from the file): OLS reproduces fynix39 exactly (6.96 + 0.52, R² 0.194, 128 comps); per-category MdALE RWA 0.46 vs Lending 1.97; `change_7d` is in PERCENT units, median -8.23%, outlier +4448% → winsorize; `listed_at` null in 113; `mcap_usd == 0` in 15 live-token rows; exclusion decides the board top (binance-staked-eth $7,448M, coinbase-bridge $7,230M). Build rule: opencode writes ALL code itself (thinking_own_work thresholds); do not read competitor repos during the build.
