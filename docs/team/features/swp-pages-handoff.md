# Handoff: pages chosen to suit the photos (feat/swp-pages, slice S1b)
Spec: `start-with-photos-logic.md` section 11, on main. **Not finished: nothing calls `pages.ts` yet.** It waits for S1 (`feat/swp-engine`, not pushed when this was written).

## Done
- `src/engine/design/pages.ts`: `pageSets(tpl, m)` gives the allowed sets of middle slides, likeliest first. `pickPages(tpl, m, fit, stay)` judges them and gives `{ seq, made }`, or null. `fit(seq, stay)` is the caller's own `arrange`, so S1's new options do not touch this file.
- The first set without a fault ends the search (it would win in any case). At most 16 sets are judged; if the winner still has a fault the best 3 are arranged in full.
- `needs` on a middle slide of a design (1 = the first after the cover): this page makes no sense without those. Draws nothing. Checked by `validate.ts`, carried to `Template.design.needs` (there counted from 0).
- Marks: one-long-sentence 2+3 (one sentence), her-hands 4+5 (a pair), two-cities 3 needs 2, window-seat 2 needs 1, just-one-photo 4 needs 3, december 2, 3 and 5 need the number before.
- `qa/design-engine/pages.test.mjs`: P1 to P6 (P4 only on the page, not through the worker).

## Neutral designs that fit
| Photos | Last page first (today, with slots <= 2m) | `pageSets` |
|---|---|---|
| 3 | 4 | 6: two-days-udaipur and window-seat are new |
| 4 | 7 | 8: two-cities is new |
| 5 | 8 | 8 |

Out, with the reason: december at 3 to 5 (cover and end alone hold 10 spots; it needs 6 photos). just-one-photo at 3 (at least 7 spots, the limit is 6). two-cities at 3 (at least 4 large spots; cover and end alone would be a bare post of 2 slides).

## Left to do
1. Merge `feat/swp-engine`. In `rank.ts`: `rankOne` calls `pickPages(tpl, shots.length, (seq, stay) => arrange(...), stay)`; `hopes` takes `pageSets(tpl, m)[0]`; `seqFor` goes, or becomes `pageSets(tpl, m)[0] ?? null` (`arrange.test.mjs` imports it).
   In `rankSteps`, `settle` returns early when `made.was` is empty: still right. A design's pages may change between judging and arranging; the result carries its own `seq`.
2. P4 through the worker, `arrange.test.mjs`, and `best.mjs` before and after (limit: 20 % longer to the first design). Not run yet.
3. Pictures for 3 and 4 photos, old choice beside new, on `design/swp-pages` only. `qa/design-engine/singles.mjs` draws a design file with given sample photos. Not made: **nobody has looked at any shortened post yet.**

## Checked
`npx tsc -b`, `npx vite build`, `check.mjs` (14 live, 6 waiting, no fault), `pages.test.mjs` 7 of 7, `arrange.test.mjs` 17 of 17.
`old.mjs` against `feat/photo-singles`: 126 rows. Run in three parts side by side, one differed (d-dabba, Hindi, a file not changed here); that part run twice more by itself: 0 differ. Run it alone.
Time in node only, invented photos, all 9 designs, ms before -> after. Judging: 7 -> 4 (3 photos), 8 -> 6 (4), 9 -> 10 (6), 6 -> 10 (8), 5 -> 5 (12). Arranging in full was not slower. This does not replace `best.mjs`.

## Look at these
- Repeats count before number of pages (section 11.2), so from 5 photos on pages go too, where today photos repeat: two-days-udaipur with 10 photos loses pages. The "+k" in section 2 of the logic document gets smaller.
- window-seat: page 4's print crosses both joins, page 1's crosses one. `pull.ts` pulls them back when the neighbour is gone. Look at that first in the pictures; two-days-udaipur 2 and two-cities 1 and 2 also cross.
- two-days-udaipur page 5 ("and then") straight after the cover is allowed, but reads thin.
- 16 judged sets: with faults in all of them, a better one further down is not seen. Only sea-line (up to 63 sets) and two-days-udaipur can reach that.
