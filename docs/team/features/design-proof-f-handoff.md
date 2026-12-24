# Proof F "Inland letter": handoff (judge 2's points NOT started)
Only read and looked at so far; design and pictures are as at 5a5f1129. Design: `qa/design-engine/designs/proof-f.json` (not in `proofs/` as on D).

**To do**
1. Slide 3: carver photo `x` 60 to -30, same w 300, h 450, so it starts at x 330 on slide 2. Slide 2's words end near x 180 in English; check hinglish and Hindi too. Paper then shows at x 270 to 360 of slide 3. See what the 30 units left of the join hold, and what a new neighbour does (3 slides, `--keep`).
2. Plain set, slide 3: the head fills over half the height and the hands are out. `plain()` in `show.ts` cuts sample 3 to a wide 1200 x 900 photo and keeps the top of a tall sample, then the tall slot crops it again. Fix the crop for real photos or the test photo's window (as `BOTH` there does for another sample), and say which in the report.
3. 8 and 10 slides (`--bodies 6` and `--bodies 8`, saved as proof-f-8.jpg and proof-f-10.jpg). `samples` has 8 entries and the list of `added` words (`added` in `types.ts` on feat/proof-d) is NOT on this branch: added slides repeat their layout's words here. Bring it over from feat/proof-d, or the long sets repeat lines.
   Samples not used yet that could suit: carver-hands, hands-over-hands, old-bench, tool-wall, walk-go, move-in-keys, home-porch, call-her-laugh. Not opened: look at each first.
4. Redraw all: proof-f, -3 (how it was made is not written down; `--keep` in `show.mjs` looks like the way), -8, -10, -plain, cover-110. `--big`; six slides are 4320 x 900.
5. Checks: tsc, check, joins, `old.mjs <folder of main>`. `shape.test.mjs` is not on this branch.
