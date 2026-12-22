# Builder r1f4-polish: fix-2 design leftovers + 3 bugs (branch feat/r1f4-polish, from feat/creator-r1-fix3 @ 625a89b)

## Part A: triage (rendered: creator-diff, 1 and 3 items, K1/K2/K3, feed + status, before = 625a89b)
Source: `r1-fix2-port-review.md` (commits 7bb8908d + 0ab69961 on da/r1-fix2); list from handoff s2d.md.

| # | Item | State @625a89b | Action / result |
|---|---|---|---|
| R2 | Restock K2 polaroid leaned the wrong way | STILL-OPEN | FIXED: photo layer `rot` (new optional field), Restock 1-item = +1.6 deg like D-A4 |
| R4 | Feed 3-up slivers, stamp on item 3 | DONE-already | L1/L2 layouts: hero + 2 tiles, stamp on the hero's top-right corner |
| R5 | 3 items: headline last, flat ground | DONE-already | hero layout gives the photo-led look; headline at the 1-item size and below the photos, same order as the 1-item post |
| R6 | Status 3-up: photos on margin, stamp floating, 24 px gap | DONE-already | photos on the 72 margin, stamp on item 1's corner, headline moved down 30 px in L2 |
| R7 | K3 ring ends in a broken partial repeat | DONE-already (checked zoomed, feed 1-up and status 3-up) | whole repeats only; the squashed look is upside-down text at the bottom of the ring |
| N5 | 3 items: no loud title, K2 had no "new in" signal | STILL-OPEN (K2 part) | FIXED: `defaultLine skipOnPrint` only for 1 item, so K2 3-up shows the "New in · December" kicker. The loud element at 3 items is the hero's name by design (L1) |
| N6 | Scallop beads on dark tiles | STILL-OPEN | FIXED: scallop tile < 420 px keeps the scallop outline but the photo takes a plain rounded window inside it (mat colour between) |
| N7 | K2 polaroid caption "new in · december · christmas special" + "december" | STILL-OPEN | FIXED: foot = "new in ✦" left, ONE kicker segment right (last segment; month if only one). `printCaption` in doc/draw.ts |
| N9 | K3 title breaks "राजस्थानी दुल्हन / मेहंदी", a size below D-A4 | STILL-OPEN | FIXED: title box h 205 -> 258 (D-A4's fith), `drawWord` balances display titles (CSS text-wrap: balance). Latin titles now match D-A4 too. Counter moved to x 880 so it never sits under a 2-3 line title |
| N10 | K3 roundels were ellipses | DONE-already / N/A | small tiles are circles (L1: square to the short side); the 3-up hero keeps the D-A4 oval (the 1-item mockup is an oval too) |

Counts: 10 items = 5 DONE-already/N/A (R4, R5, R6, R7, N10), 5 STILL-OPEN, all 5 fixed (R2, N5, N6, N7, N9). 0 left open.

## Part B
1. Share chips: they were already >= 44 px (S2, fix-2 F1; measured 44 px at 390 x 844). The real defect was a jump: the pressed chip went bold and both chips changed width (Photo 118.6 -> 123 px). Fixed in share.css (weight 600 on both, radius 22). New creator-share checks: chips >= 44 px, no jump (boxes and sheet height equal before/after).
2. Price list Status D2: passes here (creator-share 91/91 with the 2 new B1 checks). No stale assertion found and none edited; the app sends one .mp4 for Status (video is the default). Earlier "stale" runs likely timed out under load (one cold run died waiting for `.shd h2`; a rerun was green).
3. Long song: `longSong()` in qa/fixtures/audio/make.mjs makes a 6 min synthetic groove (124 BPM kick + hat, 64 kbit/s mono, ~2.9 MB) in the fixtures tmp dir at test time, nothing committed. qa/beat-marks.mjs (360 x 800 en personal) loads it and, with the box at start / middle / end, checks ticks are present, none on the 2 px border, no lime outside, ring clear, and legible (nearest two ticks >= 2 px apart, >= 0.5 px of clear air, <= 60 % of the track width is tick).

## Checks
tsc 0, build 0, creator-check 1344/1344 + docs 720/720, r1f3-layouts 0 fail, same.mjs: Personal / stories 0 diff (126 identical), carousels/grids 221 identical; only `cr-restock` and `cr-restock-feed45` differ (4/4 each) = the R2 tilt, intended. creator-share 91/91. beat-marks (360 x 800 en personal): all long-song checks ok (6 of 6); 3 old "neutral ticks at start/middle/end" checks fail identically on the base build (not caused by this branch).
Sheets (before | after): design/r1f3-shots `r1f4-polish/` (r2, n5, n6, n7, n9 x2, b1). Regenerate: `ITEMS=3 ONLY=cr-newin,cr-restock OUT=dir node qa/creator-diff.mjs` (omit ITEMS for 1 item).

## Gotchas / left
- Existing beat-marks check "neutral ticks outside the box at start / middle / end" fails in this container for the 40 s "confident" song (ticks only in the first third); it fails the same on the base build (identical numbers on 625a89b); the picker (src/ui/reels/*) was not touched.
- Caveat on the tick scan (old and new): it finds neutral ticks by colour (white ~0.5 alpha over the dark ground), so ticks lying over a loud waveform bar are not seen; in this container ticks are only found in the first third of the track for every song. The long-song legibility numbers therefore come from the visible ticks only. Worth a proper check (draw-call spy or a flat wave) before trusting it for the border claim on loud sections.
- The 6 min song is detected at 83 BPM (true 124): the picker thins ticks to ~114 runs; the track is dense (~56 % tick coverage) with ~1 device px of air between ticks at 2x. Legible by the app's own 2 px rule; a 3 px minimum would be airier (picker is the other builder's, not changed).
- Editor.tsx:428 still lacks `text` for inputPages (S3-2), not in scope.
- cr-newin counter moved from (72,1262) to (880,1262) for all item counts.
