# Token launch radar — warm-up: kit + snapshot check (27 Nov 2026, ~12:35 WIB)

Done by Muse as warm-up research, before any opencode build. Read-only: kit
downloaded, snapshot inspected, nothing built, nothing submitted.

## Kit

- Kit downloaded from https://make.fun/c/token-radar-01/kit — file
  `token-radar-01-kit.tar.gz`, 16,721,962 bytes, SHA-256
  `e71ba27817d689fa724c8ab8eb7fc66e7bfe61557ef658cf381336c6ef2d7fd4`
  (matches the `x-kit-tarball-sha256` header). Extracted to `token-radar-01-kit/`.
- Kit level 58. Bounty: https://make.fun/bounty/token-radar-01 — $1,325 USDC,
  10 paid places (1st $1,000, 2nd–5th $50, 6th–10th $25).
- Deadline: Mon 14 Dec 2026, 17:00 WIB. No intermediate rounds; final 14–15 Dec.
- Leaders at the 05:16 WIB check in the brief: @kiencx, @beni-1997, @kevin —
  all 96.7% (three-way tie at the top).

## Snapshot — the brief's open questions, answered from the file

File: `token-radar-01-kit/token-radar-01-kit/input/snapshot.json`
(README: `input/README.md`). Frozen DefiLlama fetch, `as_of` 2026-11-14,
source `DefiLlama https://api.llama.fi/protocols, fetched 2026-11-14T01:18:33.201Z`.

- **758 protocols** at or above $5,000,000 TVL, sorted by slug.
- **40 on the watchlist**, floor $50,000,000. The brief's "six protocols"
  mention is wrong; the "198–289 ranked rows" guess is also off — the
  starter writes 200 rows (40 watchlist + 160 pre-token below the floor).
- Each protocol carries exactly 10 fields, no others: `slug`, `name`,
  `category`, `chains`, `tvl_usd`, `change_7d`, `mcap_usd`, `listed_at`,
  `gecko_id`, `symbol`.
- **342 protocols record no token** (`gecko_id` and `symbol` both null).
  All 40 watchlist entries are no-token and all are at/above the floor.
- Watchlist `change_7d` present for all 40; `listed_at` null for 2 of 40.

### Top 10 watchlist by TVL

| # | Protocol | Category | TVL | 7d |
|---|----------|----------|-----|----|
| 1 | Steakhouse Financial | Risk Curators | $2,753,981,495 | −2.19% |
| 2 | Gauntlet | Risk Curators | $1,577,685,462 | +5.65% |
| 3 | Veda | Onchain Capital Allocator | $1,563,415,482 | −8.29% |
| 4 | USDD | CDP | $1,055,793,606 | −2.81% |
| 5 | Nonce Capital | Risk Curators | $513,783,671 | −9.74% |
| 6 | Upshift | Onchain Capital Allocator | $499,083,733 | +8.31% |
| 7 | Bittensor dTAO | Dexs | $376,026,255 | −6.56% |
| 8 | OnRe | RWA | $308,882,355 | +0.11% |
| 9 | RockawayX | Risk Curators | $292,506,628 | −2.55% |
| 10 | Symbiotic | Collateral Markets | $253,923,299 | −12.03% |

### Watchlist categories

Risk Curators 12, RWA 7, Onchain Capital Allocator 3, Basis Trading 2,
Lending 2, Chain 2, Yield 2, Restaking / Dexs / CeDeFi / Insurance /
Payments / Governance Incentives / Staking Pool / Stablecoin Wrapper /
Collateral Markets / CDP 1 each.

Note for the model: USDD (a CDP stablecoin) is on the house watchlist —
the "no token" call comes from DefiLlama's null `gecko_id`/`symbol`, and the
model must still price its launch value honestly rather than assume every
watchlist row is a future governance token.

## Corrections to brief-opencode.md (from the kit's RULES.txt — authoritative)

The local build brief's limits are wrong in four places. The brief itself
says to follow the kit file + RULES when they differ; these are now recorded
in the brief's "KIT CHECK 27 Nov" section.

1. **Screenshots — brief wrong.** Brief: exactly 3, max 256 KiB, long side max
   1280, short side min 480. Kit RULES.txt: 3–4 images, max **512 KiB** each,
   long side max **1440**, short side min **800**. A 1280×480 shot would fail
   the gate on the short side. RULES also advises keeping each screenshot
   300–350 KB, because three at the 512 KiB cap exceed the 1.5 MiB dossier.
2. **Dashboard folder + size — brief wrong.** Brief: `radar/`, max 993 files /
   48 MiB. Kit: output is **`dashboard/`**, at most **400 files and 4 MiB**,
   no network references in any file.
3. **Vendor file — brief wrong.** Brief: `vendor/makefun-radar.ts`. Kit:
   **`vendor/makefun-board.ts`** (starter's `main.ts` imports
   `buildDossier` from it). Board goes to `/output/board.json`.
4. **Dashboard source budget — brief silent.** Dossier text cap is 65,536
   bytes; RULES says keep the dashboard's source under 64 KB or the judge
   reads a cut-off source.
5. **Board shape — confirmed.** 100–4,000 rows, ranks exactly 1..N,
   `implied_value_usd` positive whole ≤ $100,000,000,000,000 and
   non-increasing with rank, `farm_steps` 3–12 strings of 20–600 chars each,
   every watchlist slug covered (so ≥60 rows outside the watchlist).
   Starter pattern: 200 rows = 40 watchlist + 160 highest-TVL pre-token
   protocols below the floor.

## Reference repo

- `fynix39/token-radar` exists and is public (GitHub API confirmed 27 Nov
  12:37 WIB). The brief names it as the "what good looks like" reference
  (log-log comps curve, cohort launch odds, validation printed in dashboard).
  Learn from it at build time; do not copy it.
- The kit's own starter is a working entry as-is (the house's 2-plain anchor
  dashboard). The build must beat it on model, uncertainty display and farm
  economics — not just re-skin it. RULES: the transcript gate counts only
  code the uploaded agent sessions wrote, so opencode must write main.ts and
  the dashboard files itself, not copy the starter in.

## What remains before the build

- Opencode build slot: the flight game used today's 1-per-day opencode slot
  (submitted 12:16 WIB). Earliest build start is tomorrow, 28 Nov — still
  16 days before the 14 Dec 17:00 WIB deadline.
- Build needs a browser on main01 for the three screenshots (board, detail,
  filtered view) — check headless Chrome availability at build time; Node
  22.23.3 on main01 already meets the Node 22.18+ requirement.
- Decision for the user: confirm the corrected gate numbers above and say
  "gas" for the opencode build tomorrow, or hold.
