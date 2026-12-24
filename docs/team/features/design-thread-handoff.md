# Design thread (G2, G3 for thread, G5, optional Hindi): handoff 1
Branch `feat/design-thread`, from ee5b892 (main + ground's handoff note). Built: `src/engine/design/thread.ts` and small hooks. No ground here.

## How it works
- The line is a periodic cubic spline over one slide's points; pattern counts are whole per slide. `before` marks the frame, the first slide drawn in pass 1 paints the thread for the whole strip.
- `hang()` runs on the parts at compile, after `pullBack` and after `clearJoins`. `over` paints the thread again, clipped to that photo.
- `light`: `underLight()` in `strip-b.ts` sets it round a slide's prints; without it `shadow()` makes the same call as before.
- Shared files touched, for the join with ground: `types.ts`, `validate.ts`, `compile.ts` (makeSlide has a new argument `first`), `parts.ts` (`colour` exported, `photoEdge` added), `strip-b.ts` (`shadow`), `show.ts` and `faults.ts` (missing Hindi is skipped).

## Checked
- `old.mjs` against origin/main: 147 rows, 0 differ. That run was before the last thread.ts and validate.ts edits (ribbon shape, rounding, 17° rule); no file old carousels draw with changed after it.
- tsc and build clean. `check.mjs` ok for the four examples. All four were looked at as strips (cord and stitch in their first version, ribbon and road in the last): joins look smooth, the ribbon now reads as flat cloth. On the road's cover the road hides one of the two people.

## Left
1. **`thread.mjs` fails: drift is not 0.** At 3, 5, 6, 8 and 10 slides, pixels differ from slide 1 by up to 17 (cord), 26 (road), 37 (ribbon), 11 (stitch) of 255 levels. Probably edge smoothing, not a shift, but the place of those pixels was not looked at. Rounding points to 1/64 did not fix it and made the ribbon worse (15 before). Already there at 3 slides. Try: paint slide by slide with `translate`, or look where the pixels are (joins or everywhere).
2. `editor.mjs` (all examples, one after another) was stopped at 115 s with no result: opening, editing and saving an example is **not proven**. Run it in parts side by side, with a longer limit. Not run: `saved.mjs`, `speed.mjs`, `bad.mjs`, `judge.mjs`, `drag.mjs`, `joins.mjs`.
3. Look at `over` and the pegs at 2x (`show.mjs --big`), at real added and removed slides with hung photos, and at the plain and faces sheets. Only the default strips were seen, at small size.
4. The examples show the fields; their taste is not at the L4 bar (titles small, many plain boxes).
5. No bad design in `bad/` for the new validator messages.
