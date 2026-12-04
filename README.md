# news-image-agent-1204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/RyanZGY307/news-image-agent-1204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/RyanZGY307/news-image-agent-1204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

A hand-coded newsprint poster that sums up 4 December 2026's world news in one 1024x1024 image. `main.ts` renders the page with a tiny in-repo rasteriser and a 5x7 bitmap font (no canvas, no browser, no network): a masthead dated 4 DEC 2026, six lead panels across Middle East, US Congress, tech investment, Israel, Russia and Europe, plus a four-item ticker — every headline taken from that day's wire reports (Al Jazeera, Reuters, AP).

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024x1024, about 25 KB). Requires Node 22 or newer; standard library only.

---

<sub>Entered on [make.fun](https://make.fun/?ref=RyanZGY307&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>