# Design ground: handoff 5
This part holds where the older ones below differ. Numbers are lead 17's order of this session.

## Done
1. `ground-editor.mjs` runs to its end: 19 checks, 0 bad. Replace was the script's fault (the half sheet's buttons are `.h-actions`, not `.pg-actions`). New in it: tap, move and zoom of the ground, saved and opened again with them, slides removed, a photo placed by hand before "Another design".
   Found with it and fixed in the app: "Another design" lost the ground photo whenever it kept a copy of the open draft (`groundAlong` in fromPhotos.ts, used in useAgain.ts). A ground placed by hand alone no longer makes it keep a copy. The Photos title said 5/5 for 4 counted photos.
2. Build passed and `old.mjs` against main gave 147 rows, 0 differ, both before the edits to `validate.ts` and `shape.ts` (after those: build again, check, bad and the tests named here; `old.mjs` and the editor scripts not again).
   `editor.mjs`: ground-bands 11 of 11, ground-fade 11 of 11. ground-photo: only the three undo checks fail. "drag a photo" was the script touching beside the photo; fixed there.
3. `validate.ts` refuses `holes`; ground-windows.json is now `bad/holes.json`. `shape.ts` records a photo ground on slide 1; `shape.test.mjs` 5 of 5, `check.mjs` passed.

## Open
- **Ink by the real ground: not started.** `drawWord` in parts.ts (`colour(w.col ?? 'ink')`). `engine/luma.ts` already records every drawn photo and has `contrast` and `colourLuma`: look there first. One choice for preview and saved file.
- `editor.mjs` on ground-photo: undo after an add, after a remove, and both. The picture after Undo differs by up to 13 of 255 inside a tilted print of the next slide. It also fails with the ground taken out of the design, and once with all of `src/` from main. With main's own worktree it passed 2 of 2, and once with main's `src/ui` and `src/drafts` on this branch's engine. So it is not steady and the ground photo is not needed for it; the cause is not known.
- Sheet line under the Photos title: "5 in, 2 not used" still counts the ground, next to 4/4.
- Not run: saving time, joins, saved, drift, pictures at 3, 5 and 8 slides, a person's photo as ground. `groundFit` still has no caller and no 2x rule.
- `bad.mjs`: 13 of 14 refused as they should be (holes included). `face-on-join` passes the judge; main's own code lets it through as well. The cause was not looked for. (`bad.mjs` also prints "passed" when the judge itself crashed.)

---
# Design ground: handoff 4
This part holds where the older ones below differ. Step numbers are lead 17's order of this session.

## Step 1 (prove the optional slot): half done
- `npm run build` passed, before the edits below; only `tsc -b` ran after them. `old.mjs` against origin/main: 147 rows, 0 differ, before the edits in `Editor.tsx`, `ExportSheet.tsx`, `codec.ts`, `ground.ts`.
- `saved.mjs <main>` was cut off before its end. All 20 FAIL lines seen are `ground-*` designs, which main draws without a ground, so that comparison means nothing for them. No other design had failed. Run it again to the end.
- `editor.mjs`, `again`, `arrange`, `pages` tests: not run.
- New `qa/design-engine/ground-editor.mjs` (real editor on `swp-draft.html`; `SHOTS=folder`). Passed: opens with an empty ground last; added; the picture shows it. It then STOPS at Replace: no file chooser opens within 15 s. Not known whether the script or the app is wrong (first look: is the tile already selected after a pick, so that `pick()` presses something else?). Everything after it has never run: replace, remove, slide added and removed, Again, another design, only the ground saved and reopened, a draft from before.
- The editor has no "move a slide"; the script moves the ground photo into a slide and back instead.

## Fixed on the way, only type-checked
- `codec.ts`: a draft saved without the ground spot gets an empty one; the ground does not count for the size photos are opened at. The same in `Editor.tsx`.
- `ExportSheet.tsx` `prepare`: the ground does not count for the size of the others, is itself prepared at the full 4096 (2560 for video), and never fills another empty spot. Saving time and memory with it were not measured.

## Step 3 (a hand-picked photo is always used): drawing done
`drawGround` draws any real photo. `groundFit` now has no caller: give it the 2x stretch rule (max(slides x 1080 / original width, 1350 / original height)) for automatic filling, which nothing does today.

## Not started
Step 2 (`validate.ts` refuses `holes`: move `ground-windows.json` to `bad/` and add it to `bad.mjs`), step 4 (ink by the real ground, not sized), step 5 (`shape.ts`: record a photo ground), drift, check, joins, bad on the final code, saving time, pictures at 3, 5 and 8 slides, the sample sheet. `check.mjs` passed with `ground-photo.json` in its first form; the sample, words and colours changed after that.
`designs/ground-photo.json` is the new photo example without windows. Its final picture was not looked at.

---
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
