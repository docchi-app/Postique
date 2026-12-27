# Calm first design for one photo (save-and-first.md, part B): handoff

Branch `feat/calm-first`, from `fix/small-2`. Built, not merged, not reviewed.

**Change** (`src/engine/design/rank.ts`): with exactly one photo, the last number of `score` (colour of the paper against the photo) is now
the place in a set order: Right here, Look again, Round again, Oh, and. Faults come before it as before. 2+ photos: the same code path as before.
`hopes()` and `rankOne()` both go through `rest()`, so they agree. `LEFT_OUT` is unchanged.

**Checks**
- `qa/design-engine/calm.test.mjs`: 3 pass; all 3 fail on the old `rank.ts`.
- `node qa/design-engine/calm-sets.mjs`: 2+ photos, 26 of 26 lists equal to the old code (order, scores, photo places, design told early):
  the nine arrange-sets sets of 2+ photos and 17 two-photo picks from them. The tenth set has one photo and changes as wanted.
- `URL=<dev server> node qa/calm-first.mjs`: 8 of 8 at 360 and 412 (old code at 360: 2 of 4).
- Unit tests: design-engine 48 of 48 (45 before, plus the 3 new); the two creator files 13 of 13 with `--import ./qa/ts-resolve.mjs`.
- `qa/design-engine/choose.mjs`: runs before and after with the same designs; times are within run-to-run noise.
- `npx tsc -b`, `npm run build`: clean.
- Pictures: `qa/shots/calm-first/` (390x844 at 2x).

**For the lead to know**
- One photo: its colour no longer changes the order.
- A face so large that it is cut: Look again shows the cut five times and counts 5 faults, so it comes after Oh, and (1 fault).
  Order then: Round again, Right here, Oh, and, Look again. Left as counted (a face fault counts for more than the set order).
  With ordinary faces there is no such fault: none in Right here or Look again for 300 face places and sizes (up to 0.55 of the width).
- A blurred or dark photo: all four carry the same one photo fault, so the set order holds.
- A design added later that holds one photo comes after the four until it is named in `CALM`.

**Not tested:** a real phone, the Android app, a slowed processor for this case (the change costs one list lookup a design).
