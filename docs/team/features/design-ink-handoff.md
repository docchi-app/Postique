# Design ink: handoff 1
Branch `feat/design-ink`, from main fa0f253. Done: gaps 2 (ink print) and 5 (join part). Fields: `design-ink.md`.
**Left:** 1 clear shape in fog, 9 stamp edge and torn edge over a photo, 10 Anton and Unbounded, then the last full round of checks.
## Plan for 1 (new file `fog.ts`; no code yet)
- Photo field, e.g. `fog: { col, k, clear: [{ points, width }, { word: key }] }`. Paint the sharp photo, then a fog layer over it with the shape cut out (`destination-out`).
- No canvas filters (iPhones). `soft()` in draw.ts is too coarse (28 px): make a kept copy about 64 px, box-blurred, scaled up in steps.
- Keep the finished fog layer by photo, shape, text, font, crop and scale, so it is not made per frame.
- Word: the part stays in `fields` but is not painted; draw its letters with `layWord` into the mask, thickened by 7. Edited words must refit.
- Still to solve: a known face must be wholly clear or wholly fogged, never cut (head plus 20).
## Plan for 9 and 10
Tear: `torn` in strip-b already gives the ragged line. Faces: `ANTON`, `DISPLAY` in templates/fonts.ts; add to `FACE` in parts.ts, types and validate.
## Changes from lead 17 (win over the text above)
- 10: open only Unbounded. Anton comes from feat/design-type (d5d1706) as face `narrow`; `finger` there is E's title face. No need to merge it.
- New, not started: optional `thicken` on a word, 0 to 12 units: a round stroke in the letters' own fill, also when letters are the fog mask (this replaces the fixed 7 above). In types, validate, compile, the width and box measuring (`layWord`, `layInk`, clear, joins) and the saved file. Absent = old drawing. E's title: `finger`, about 126, thickened 7.
## Checked at f56e287
tsc, build, check, joins; old.mjs 147 rows, 0 differ; drift 0 px at 3, 5, 8 slides; saving t-ink 1386 ms against 1373 without ink.
bad.mjs: `face-on-join` wrongly passes, and does the same on main. Run judge jobs one at a time: two at once can time out.
## Not checked
Ink on a clear front-facing face (my photos are backs and hands); speed.mjs; the other qa/design-engine tests; `tint` was drawn but not looked at up close; a real phone.
