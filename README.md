# The World in One Page — Friday 27 November 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/adelbudi88-crypto/news-image-27-nov/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/adelbudi88-crypto/news-image-27-nov/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A make.fun entry for **news-image-20261127**: sum up 27 November's world news in one image.

The page (`entry.png`, 1024×1024, ≤1 MiB) is rendered by `tools/draw.py`
(Python + Pillow, real DejaVu Serif/Sans vector fonts, measured wrapping,
and a text registry that refuses to build if any two ink boxes touch).
`main.ts` (Node 22, standard library only) validates the rendered PNG
(signature, IHDR 1024×1024, IEND, size) and the 50-story manifest —
3 leads + 12 pictures + 35 numbered briefs, region quotas, at most one
market chart (never in the top 3), at most three sport stories, and a
DATE CHECK that never overlaps the headlines — then copies the image to
`/output/entry.png`.

Every story on the page was first reported on Friday 27 November 2026
(UTC) and verified live against Reuters, AP, BBC, GOV.UK, UNI Global,
the NZ Electoral Commission, FAO/WFP, the Guardian and SCMP. Older news
is kept out of the news columns and listed only in the Date Check —
including the correction that Macy's 100th Thanksgiving Day Parade was
postponed to Saturday 28 November, 08:30 ET (decided 25 November, the
first weather postponement in its 100-year history); it did not
"step off" on Thursday.

## v2 — why this is a rebuild

v1 drew the page with a hand-made 5×7 bitmap font, bolded by painting
each pixel twice 1px apart, and packed lines at pitch == glyph height
(zero leading). Text read as double-printed in every block. v2 throws
that renderer away: real vector fonts, leading ≥1.25×, and per-crop
visual QA of the finished image (masthead, UTC strip, numbers strip,
3 leads, 12 pictures, map, 35 briefs, DATE CHECK) with zero overlaps.

## Run

```sh
python3 tools/draw.py          # render entry.png (deterministic)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical PNGs. Verification: `sha256sum` of two
runs matches. Verified entry.png for this commit: sha256
`3b9659fd0684a6b59ea73f9f580ebd58dbe4a437b0dbf1a1192f6bea49d147fd`
(223,912 bytes).
