# Design ground: handoff 3
Handoff 2 is below; where they differ, this part holds.

## Done in this step (only tsc was run on it)
New order 1: the ground photo sits in `Draft.raw` after all counted photos (`groundAt` in seq.ts, `countedSpots` in seqEdit.ts); `SeqSpec.ground` is now its sample. `seqSlots`, `tpl.slots` and `photoRange` leave it out, `samplesOf` ends with its sample. Add and remove slide keep it last. `savedDraft` with only a ground photo returns the draft as it is (it would have thrown). Again, another design, the counts in the editor, Save sheet and draft list know it.

## Not built (decisions of lead 17)
1. `validate.ts` refuses `holes`; take ground-windows.json out of the examples (`files.mjs`). To open them later: saving within 10%, and dragging a photo works.
2. `drawGround` still applies `groundFit` to a photo picked by hand. It must draw any real photo; face rule, 2x stretch and `else` are for automatic filling only. Nothing fills it automatically today. Stretch = max(slides x 1080 / original width, 1350 / original height). Open with the lead: does the 2x limit also hold for a hand-picked photo? The two orders can be read both ways.
3. Ink by background: not started. Words get their colour in `drawWord` (parts.ts, `colour(w.col ?? 'ink')`). Idea: brightness under the word from a tiny copy of the whole ground, one choice for preview and saved file.
4. `codec.ts` decode: a draft saved without the extra entry should get an empty one at the end. `shape.ts`: record a photo ground, so `check.mjs` notices when a live design gains or loses it.

## Not run
build, old, saved, drift, check, joins, bad, editor (fade, bands, photo), saving time, pictures at 3, 5 and 8 slides, a person's photo as ground.

---
# Handoff 2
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

## New orders from lead 17 (arrived after the code above; none of it is built)
Source: spec L7 on main. Lead is now lead 17.
1. The ground photo is an optional slot **outside the photo count**. Today it is counted: `spec.fixed`, `seqSlots`, `photoRange` and `Draft.raw` hold one more, before the middle slides' photos. `samples` is untouched (own `sample` field), empty already draws `else`.
2. Past 2x stretch use the drawn ground, accept phone panoramas. Today `groundFit` asks for 2700 px wide whatever the slide count.
3. A word takes dark or light ink from the ground really under it.
4. Bands, holes and standing photos were to wait; they are already in. Leave them as they are.
5. Do not build optional `hindi` or G5: on feat/design-thread. Expect a join in compile.ts, validate.ts, types.ts, `shadow`.
6. Open with the lead: does a hand-picked ground photo with a face count as not good enough? Today it does.
