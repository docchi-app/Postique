# Design fog: handoff 2
Branch `feat/design-fog`, from feat/design-ink a830371. **Done: `thicken`. **Fog steps 1 to 4 and the soft edge: done, but saving is too slow (below).****
The session hit its token limit: startup and the reading list used about 166K of the 170K allowed.

## `thicken` (on a word)
`"thicken": 7`: a round line 7 wide in the letters' own colour, so each letter grows by 3.5 on every side. 0 to 12; absent or 0 = as before.
- Counted in `w`, `ink` and the measured box (`layWord` in parts.ts). Works with `ink`, `lines`, `align`, `loose`, `track`; `vertical` is written but not tested.
- Letters that shrink get a thinner line in the same proportion.
- Needs a solid colour (validate.ts says so): a clear one would show the line through the letter.
- Drawn in `paintText` (option `thick`, engine/text.ts), so words the person has moved should keep it. That path was not tested.
- Above about a tenth of the letter size the letters fill up: 12 on size 30 cannot be read. 7 on 126 looks like a fingertip. Not checked by validate.
- Test: `node qa/design-engine/fog/thick.mjs` (painted pixels against the room). Design and picture: `qa/design-engine/fog/t-thick.json`, `.jpg`.

## Checked
tsc, build, check (21 live designs), joins; old.mjs 147 rows, 0 differ; t-thick alone against the strip at 3, 5 and 8 slides, 0 px;
thick.mjs: 16 words, English and Hindi, none past its room by more than 0.33 unit.
**Not checked:** save time; the editor (moved words, type styles with effects or motion); the face `finger`; a phone; bad.mjs.

## The fog (`fog.ts`; hook in `drawPhoto`, `placed` in `cover` tells it the crop)
`"fog": { "col": "#C3CED2", "k": 0.4, "clear": [ { "points": [[-40,350],[60,350],[300,350],[400,350]], "width": 46 }, { "circle": [180,200], "r": 48 } ] }` on a `full` or `thin` photo, units from the photo's corner. Wiped glass is 26% darker, or the photo's own `dim`.
- **Joins:** `fogJoinFaults` (called by validate.ts): every stroke over a join is level there, one height and width in the whole design, and every fogged slide has it on each side that meets another. A slide without `fog` counts as clear.
- Sample, picture, checks: `qa/design-engine/fog/t-fog.json`, `t-fog-sheet.jpg`, `node qa/design-engine/fog/fog.mjs [--sheet]` (crop, alone against strip, 19 bad examples).
- **Too slow:** `time.mjs`: 5 slides 1689 ms with fog, 848 without (+99%, about 170 ms a slide; goal +10%). Fewer dabs and edge steps took only 1800 to 1689, so the time is elsewhere, not yet measured where. Time the steps of `layerOf` first: `blurOf` (resize, getImageData, `boxes`), the drops pattern, `wipe`.
- **old.mjs:** first run 1 of 147 rows differed, the same half run again 0. Not explained; run that row on origin/main against itself.

## Handoff 3: faster layer, wet edge, wiped words, proof E
Design: `qa/design-engine/proofs/proof-e.json` (not live, not in `designs/`). Pictures: `docs/team/research/proofs/proof-e.jpg`, `proof-e-cover-110.jpg`.
- **Speed** (`time.mjs`, 5 slides): 743 ms before, 551 now, 362 to 411 without fog: +81% became +52%, about 38 ms a slide. The +10% goal is NOT met.
  Where it goes: laying the layer on the 1080 picture about 12 ms, blur 7, map of the wipes 4, pixels 4, the rest in drawing small pictures up. A coarser copy (112, step 3) gave +38% but failed fog.mjs (fog moved 1 px), so it was taken back.
- **Edge:** the wipes are a map of distances (`fieldOf`), so touching wipes run together and notches are rounded; soft 2.6 to each side; bright water only where the edge faces down.
- **`"drips": [[x, y, long]]`**, up to 5: starts at the first fogged place under (x, y).
- **`{ "corners": 48, "foot": 50 }`** as a wipe: the pane is clear but for its corners and a strip at the foot. It needs no stroke at its joins.
- **`"wiped": true`** on a word (with `thicken`, no `col`, no `rot`): the letters are painted with the sharp photo, darker. If the person moves the word, the picture in it moves along.
- **Heads:** a wipe over the middle of a face found by the finder grows to the whole head plus 20 (`fieldOf`, `heads`).
- **Photos missing:** a person at a rainy window, hands round a glass indoors, feet in a puddle, a sofa nap in grey light.

## Left
Speed; the live editor (a moved or zoomed photo under its wipe, a moved wiped word); bad.mjs examples for `wiped`, `drips`, `corners`, `foot`.
**Not checked:** a phone, Safari, video, memory, the Hinglish words of proof E.
**Checked:** tsc, build, joins, fog.mjs, thick.mjs; old.mjs twice, 147 rows, 0 differ. bad.mjs: one WRONG, `face-on-join` is let through; it is let through on design-next without the fog too.

## Handoff 4: palm wipes, proof E redrawn
Pictures: `docs/team/research/proofs/proof-e.jpg`, `-plain.jpg`, `-3.jpg`, `proof-e-cover-110.jpg`. All new fields are opt-in:
- **`"palm": true`** on a stroke: many fine lines, dry ends, streaks, water pushed to the sides; later passes lie over earlier ones, so put the pass over the face last. A head it touches is wiped whole, with no streak on it (needs a found face).
- **`[x, y, wide]`**: a stroke's own width at a point; at a join it must be the stroke's `width`.
- **`"cool": 0…1`** on `fog`: the blurred photo turns to the breath's hue. **`"stops": true`** on `fog`: the strip may end on this pane (only with `join` kind `bar`).
- Fixed: check.mjs crashed on any design with a `wiped` word (`parts` read too early in validate.ts), so proof E had never passed it before.
- **Not done:** the real editor (editor.mjs); bad.mjs and fog.mjs examples for `palm`, `cool`, `stops`, `[x, y, wide]`; time.mjs with palms; a phone, Safari.

## Handoff 6: the glass is redrawn; layout, story and words are next
**Done, `fog.ts`:** all wipes are round soft strokes with an uneven edge (no streaks, no white outline); water only here and there where an edge faces down;
runs wander and end in a heavy drop; fine round drops in place of the noise, larger ones near bars, foot and wipes; `corners` are wisps that fade out, with the photo to all four sides.
`palm` now only means: a face it touches is wiped whole. `text.ts` (`wet`): wiped words have the same soft edge and no white line; the font already gives one round finger width, so there is no thinning step.
**Photos:** one taken out for its rights. For proof E: `rain-umbrella, rain-her-window, rain-mug-hands, rain-two-rug, rain-her-laugh`. `samples.json` is back in its old format.
**Pictures:** `docs/team/research/proofs/proof-e.jpg`, `-plain`, `-3`, `-cover-110`, `-wipe` and `-corner` (both at full size).
**`fog.mjs`:** the drops' average was measured again (0.976, 2 in place of 0.957, 6.1); the limit is unchanged and the differences are smaller than before.
**Keep `S` at 1.5:** at 2 the first slide drawn alone differs from the strip by 4 (limit 1), and saving is slower.
**Layout session, `proof-e.json` (unchanged so far):**
- Put in the new photos. Line at y 350, about 30 wide, over every join, as the ground the house stands on.
- 3: wipe about x 68-268, y 75-270, words below. 4: wipe y 95-290; now it reaches both bars and reads as a torn strip, so keep round ends inside the slide.
- 5: roof peak y 34, walls to 335, window about 115 wide at (180,165), her face at about y 146; words at y 410. 6: end words on the lower left wisp.
- The sample photos carry no face boxes in the strip picture, so a few specks can land on a face there. Look at the `faces` set too.
**Not done:** the +10% saving goal, the real editor, a phone, Safari.
