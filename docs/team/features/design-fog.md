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

## Left
Words as a wipe (skip in compile.ts, paint into the mask with `layWord` and `paintLines`, `thick` 7; validate.ts must let words on fog through), faces (head box `U`, `V` in place.ts plus 20; never from faces still `pending`), rim, drips.
**Not checked:** a phone, Safari, the live editor, a photo moved or zoomed by the person, video, memory.
