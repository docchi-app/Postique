# Big sets, final round: handoff (30 Dec 2026, branch `feat/big-sets-final`)
Stopped at the context limit. Done: A1, A2, A4, step 4 except notify ids. Not done: A3, steps 5 to 8, old.mjs, joins.mjs.

## Changed
- `d-all-of-it`: cover sample `walk-park` (was `friends-citylights`); tall photo of slides 5/6 is `saree-wind`, clear of the join.
  The failing line `men-in-caps` came from the judge's own test photos (placed by spot number), not from a sample. Fixed by
  swapping slides 4 and 7, putting the wide spot first on slide 6, and four-photo slide cells 204/136 -> 170/170.
- `d-one-then-many`: slide 4's bottom band is 324x162 (2:1) crossing into slide 5; slide 4 rows moved up.
  `arrange.test` rule 5 failed (also with the JSON from before this round; it had never been registered): one cell on
  slide 2 is now 168x196 (was 126x126). Slide 5's photo is 390x270 (was 426x330).
- Both JSONs moved to `src/templates/designs/`, in `LIVE` and `RETIRED`, worker ids, first-seen, `live.json`, count 49.

## Checks
- `check.mjs` passes both. Build passes. `arrange.test` 25/25. `test:trending` 25/25.
- `judge.mjs` (with the two `live.json` lines taken out): one-then-many clean; all-of-it fails only the accepted lines.
  With the ids in `live.json`, judge treats them as old and fails one-then-many on `d-one-long-sentence-c` (0.46):
  for a new design that pair is only a warning.
- `node qa/notify-ids.mjs` FAILS, 4 lines: both ids are in `RETIRED` but never were on Home, so they are not in
  `qa/notify-known-ids.json` and have no Home or notification name. Nothing was done about it. For the lead to decide:
  `WAITING` in `designs/index.ts` instead of `LIVE` + `RETIRED` (note: `hidden.mjs` and `rankOne` then need the design
  taken from `WAITING`), or names in `src/ui` (outside a builder's limits).

## Template page lines (drafts)
- All of it: your whole trip as one wall of photos, edge to edge; good for 10 to 18 photos.
- One then many: one big photo, then a slide of several, turn about; for a trip or a season of 10 to 18 photos.

## Left to do
- A3: look at the first page sets for 5, 10, 12 photos for touching photos. Slide order changed, so the sets printed in
  `big-sets-wall-handoff.md` are out of date. Any spot change needs the id's `live.json` line removed and re-added.
- Steps 5 to 8 (`qa/design-engine/big-sets.mjs` is not written).

## Weak, not checked
- `walk-park` on the cover: the man's head is close to the top edge. Slide 4 of one-then-many has bare paper bottom left.
- `w5-gutter` distance for one-then-many is only just at 0.50.
- Hindi, plain-photo and test-face renders were not looked at. Samples in the new slide order were seen only in the full strip.
