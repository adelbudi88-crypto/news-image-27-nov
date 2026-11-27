# The World in One Page — Friday 27 November 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/adelbudi88-crypto/news-image-27-nov/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/adelbudi88-crypto/news-image-27-nov/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A make.fun entry for **news-image-20261127**: sum up 27 November's world news in one image.

The program (`main.ts`, Node 22, standard library only) draws a 1024×1024
newspaper front page — masthead, "The Day in UTC", "The Day in Numbers",
3 lead stories with drawn pictograms, a "Where It Happened" world map,
12 picture stories, 35 numbered briefs and a "Date Check" footer — and
writes it to `/output/entry.png`. Every story was first reported on
Friday 27 November 2026 (in some time zone) and verified live against
AP, Reuters, BBC, NYT, NDTV, Times of India, Newstalk ZB, Mint and the
Guardian. Older news is kept out of the news columns and listed only in
the Date Check — including the correction that Macy's 100th Thanksgiving
Day Parade was postponed to Saturday 28 November, 08:30 ET, because of
the storm; it did not "step off" on Thursday.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical PNGs. The image is at most 1 MiB and
1024×1024 pixels. Verification: `sha256sum` of two runs matches, and a
Playwright pass over the rendered image reports 0 console errors.
