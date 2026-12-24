# Proof D "House full": handoff (judge 2's MUST fixed)
Design `qa/design-engine/proofs/proof-d.json`, pictures `docs/team/research/proofs/proof-d*.jpg` (all redrawn).

- **Slide 2, every set:** the photo is now `selfie-shout` (a lit man in front, both eyes clear). The old one, `selfie-notready`, is small on slide 7 of the 10-slide set. `sampleAt` on slide 2 sets the crop so that join 2|3 passes between the two men; it is not put on the sample's focus because the live design just-one-photo uses that photo.
- **Shadows opened before the dots** (`around` and `OPEN` in `ink.ts`): dark areas of any photo with `pasted` are lifted as a whole. Only this design uses `pasted`. On the old photo alone it was not enough: the man's eyes are nearly shut.
- **Also:** "same gang" in the poster face; the dark cake in the 10-slide set is now the fist bump (`hands-linked`).
- **Redraw:** `node qa/design-engine/show.mjs <design> <out> --big` with `--only en`, `--only plain`, or `--bodies 1 / 4 / 8` for the 3, 6 and 10 slide pictures (`--bodies` counts middle slides); `--covers <design> <out>`, first cell, for cover-110.

**Checks:** tsc, `check.mjs` (live designs and this one), `joins.mjs`, `shape.test.mjs` pass; `old.mjs` against main: 147 rows, 0 differ. `joins.mjs` does not look in `proofs/`, so it did not test this design.

**Still weak:** in the plain set the second man on slide 2 has dark eyes; so has the front man on the small slide 7 of the 10-slide set, and the man at the back of slide 4. The label covers the front man's chin. In the 3-slide set the tear cuts the second man's face at its edge. The fold cross still sits at one height on every poster. Slide 9 of 10 (popcorn) is a lot of solid red.
**Not checked:** the redrawn cover-110 was not looked at (the cover's photo and words are the same, its shadows are a little lighter); editor, saving time of the new shadow step, Hindi, real phone photos.

## Face crops (last pass)
- New opt-in `sampleAtOf` on a photo part (also inside `beside`): `sampleAt` for one sample id, so an added slide that repeats the layout keeps its own crop.
- Slide 2: the woman in the hat is whole, and the join falls between faces. The man in front moved to the slide 3 side. The top of the cap is cropped; no face is.
- Slide 4: the woman in the hat and the man behind are whole. Slide 7 of 10 is now `shore-hug` (was `selfie-thumb`, sun flare).
- 3-slide set: slide 2 has its own crop, no face cut by the tear; the label still covers the front man's chin.
- Plain set: unchanged, because `sampleAt` is for samples only. Its slide 2 still cuts heads at the top.
