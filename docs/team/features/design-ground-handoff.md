# Design ground: handoff 2
Branch `feat/design-ground`, main merged up to 455b7f4. The ground is built; two points fail (below). Read `ground.ts`, then only what you change.

## Built
- `ground.ts`: `fade`, `bands`, `photo` (+ `sample`, `fy`, `dim`, `shade`, `else`), painted once per post in `before`. `seq.ts` hands the photos to `before`.
- The ground photo is the last fixed slot (`SeqSpec.ground`), no slide lists it. It shows last in the Photos tab. A pick of several photos and `savedDraft` leave it alone. `groundFit`: wider than tall, original at least 2700 px, no known face; else `else` is drawn.
- `holes` on a sheet (windows), `stand` on `thin` and edgeless `arch` photos, checks for all of it in `validate.ts`, `drift.mjs`, three example designs `ground-*.json`.

## Fails
1. **Saving time** (`saved.mjs --quick`, 3 runs): ground-windows 548-574 ms against 422-449 ms for the same design with no ground, about 26% more; the limit is 10%. Before the ground was clipped to the slide (`alone`) one run gave 646 against 431. The cause was not looked for: photo scaling, windows (the design without a ground has them too) or `cover`. Fade and bands were not compared with a version without a ground.
2. **Editor**: `ONLY=ground-windows node qa/design-engine/editor.mjs` fails "drag a photo"; every other line was ok. Cause unknown. One guess: the ground takes the drag, as `cover` notes it as movable.

## Drift
`drift.mjs`, slide alone against the strip, largest colour difference near the joins, at 3, 5, 8, 10, 5+1, 5-1 slides: bands 0; fade and photo 2 of 255. It measures colour, not a shift in px. The cause of the 2 was not looked for.

## Not checked
- `old.mjs` gave 147 rows, 0 differ, before `alone` was added to `slide.ts` and `ground.ts`: run it again. The build also ran before that; tsc ran after.
- editor.mjs for fade and bands; a real person's photo as ground; drafts saved and opened with one; torn sheets with holes; arch and round windows at small size; `useAgain` and the photo chooser with a ground slot (they do not know it; slice E); `bad.mjs`, `check.mjs`, `joins.mjs`.
- `check.mjs` does not notice when a live design gains or loses a photo ground, which would shift the photos of saved drafts.

## Verify
`git worktree add <dir> origin/main` (fetch main first), link `node_modules`, `old.mjs <dir> --part 1/3` … `3/3` side by side (all in under 9 minutes).
