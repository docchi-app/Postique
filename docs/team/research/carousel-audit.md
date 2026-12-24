# Carousel audit (design-thinking.md Part A) · IN PROGRESS
Drawn from main 3e542d99.

## A1 What a person can reach (from code: `SPLIT` in src/ui/homeSplit.ts, templates with `format` carousel)
- 40 carousels: 14 `d-*`, 12 `w5-*`, 14 older (w3-wrapped12, w3-threelights, w0-dump, w0-tips, w0-wrapped, w1-trip, w1-besties, w1-birthday, w1-scrapbook, w1-beforeafter, w1-festive, dumpgrid, monthrecap, catalogue). The w1 scrapbook, before/after and festive cards open on 1 slide; their 3-slide look is judged here.
- The app has no search. Trending only puts a chip on cards already on Home. "Start from photos" picks from DESIGNS with `about: any` (src/engine/design/rank.ts `forAny`).
- Not carousels, not judged: 7 single posts in designs/ (right-here, look-again, round-again, round-again-b, this-and-this, open-book, both-kept), Profile puzzle, stories, Reels.
- Not reachable, not judged: old carousels with `hidden: true` (shoreline, scrapbook, editorial, gridrun, frames, panorama, cutouts, filmroll, journal); `cr-*` Creator posts (`creatorR1` is off by default, 7 taps).

## A2 How it was drawn
`mkdir -p /tmp/audit/strips /tmp/audit/big; node docs/team/research/carousel-audit/draw.mjs id,id` then `python3 sheet.py out.jpg id id id` (35 s for all 40 in 4 jobs). Rows: own samples, Hindi, plain phone photos (same recipe as show.mjs, real face finder); right: plain with the nearest count to 3, 4 and 6 photos.
- Smallest photo count is often above 3: the count drawn is in the strip's name (`p5` = 5 photos).
- The 14 older ones have no Hindi words of their own (only `w0-dump`, `w0-tips` and the w5/d ones do): there the Hindi row is made-up test lines, as if the person typed Hindi.

## Judge (script, d-* only; not a verdict)
Lookalike under 0.50: window-seat ~ one-long-sentence 0.36, two-cities ~ six-yards 0.44, new-keys ~ sea-line 0.46, hold-my-hand ~ six-yards 0.47, her-hands ~ one-long-sentence 0.47. Cut faces on the faces set: december-kept, didi-ki-shaadi, sea-line. Face on a join: two-days-udaipur, december-kept. Weak word contrast: six-yards 2.91.

## Eye notes (as looked at)
