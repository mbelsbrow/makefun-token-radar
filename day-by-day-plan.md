# Token Radar — day-by-day sprint (user-set 27 Nov 2026 13:08 WIB)

Sprint: 27 Nov → 29 Nov 2026, 10:00 WIB. Tiap hari wajib ada improvisasi.
Catatan: 29 Nov 10:00 BUKAN deadline bounty — deadline bounty 14 Des 17:00 WIB.
29 Nov 10:00 adalah akhir sprint riset+build intensif; keputusan submit diambil user setelah laporan final.

## Aturan yang tetap berlaku
- Max 1 bounty via opencode per hari (user-set 25 Nov). Flight game sudah pakai slot 27 Nov → slot opencode token radar = 28 Nov.
- Win-oriented: riset dulu sampai paham, double-check sebelum & sesudah submit, audit setelah submit.
- Tidak ada deposit/entry fee (gratis). Tidak ada fake engagement. Submit hanya via CLI resmi setelah user approve.
- Jangan sentuh ~/.makefun, jangan push repo sebelum user approve.

## Hari 1 — Jumat 27 Nov (sisa hari): riset full
- 4 jalur riset paralel (subagent, hasil di `research/`):
  1. `01-github-repos.md` — repo serupa + fynix39/token-radar (pelajari, jangan copy)
  2. `02-skills-tooling.md` — skill + tooling dashboard offline, least-squares JS murni, screenshot headless Chrome
  3. `03-leaderboard-top-entries.md` — entry top 96.7% (kiencx, beni-1997, kevin), pola skor tinggi, celah
  4. `04-model-farm-economics.md` — valuasi comps log-log, cohort launch odds, farm economics + P10, uncertainty display
- Malam: rangkum jadi Improvisasi #1, update `brief-opencode.md` dengan temuan (angka gate dari RULES kit tetap otoritatif: screenshot 3–4 max 512 KiB, dashboard/ max 400 files/4 MiB, vendor makefun-board.ts, source <64 KB).
- Status awal (sudah beres 12:35 WIB): kit diunduh, snapshot dicek — 758 protokol, 40 watchlist, 342 no-token.

## Hari 2 — Sabtu 28 Nov: build (slot opencode)
- Opencode di main01 (agent `build`, model free big-pickle/hy4-flash-free), repo `/data/home/makefun-opencode/bounties/makefun-token-radar/`.
- Build: main.ts + dashboard/ + board.json + farm plans + 3 screenshot (board/detail/model-atau-farm).
- Malam: verifikasi — kit check, hitung ulang ≥3 baris dari snapshot.json, render ukuran juri, determinisme (run 2x byte-identik). Jadi Improvisasi #2.

## Hari 3 — Minggu 29 Nov, s/d 10:00 WIB: audit + final
- Audit vs leader 96.7%: bandingkan model, validasi held-out, farm verdicts, kejelasan 3 screenshot.
- Improvisasi #3: satu putaran perbaikan terbukti (bukan reskin), re-verifikasi.
- 10:00: laporan final ke user — submission-readiness, apa yang masih kurang, rekomendasi submit / tahan. TIDAK submit tanpa approve user.
