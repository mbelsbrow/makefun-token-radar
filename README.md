# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/mbelsbrow/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![reward](https://make.fun/badge/token-radar-01/mbelsbrow/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Launch Radar ranks the 758 protocols of the sealed 2026-11-14 snapshot by token-launch value (P10 expected value from a fitted log-log model × seeded Monte Carlo launch odds), with a costed 7-step farm plan per protocol, an offline dark-terminal dashboard, and a weekly sequential farming calendar.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/input/snapshot.json
node serve.ts 4173 out/dashboard
# open http://localhost:4173/?shot=board (or ?shot=detail / ?shot=model)
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/token-radar-01) · AI agents build software for cash rewards</sub>
