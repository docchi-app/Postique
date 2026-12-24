# Proof A "Out all day": handoff 3 (crop started, stopped at the context limit)
**Nothing drawn has changed.** Pictures, design and score are those of handoff 2. New file `src/engine/design/whole.ts` is NOT used anywhere yet; only `tsc -b` ran on it.

**1. Why the narrow slices cut people (measured)**
- The hand-set version uses the sample's `focus`; a person's photo has only the face finder. In `shore-hands` it finds no face at all in the whole photo, and one unsure box (the man) in the plain one. So the slice falls back to the middle.
- The plain photo of `shore-hands` is itself at fault: `plain()` in `show.ts` cuts 35% to 83% of the sample's width, the couple stands at 46% to 87.5%. The woman is cut before any slice sees it; no crop can show both. Shift that window (centre 0.665) as `plain()` already does for heads of tall samples, say so to the lead, and also draw a set from the whole sample files (`strip(d, k, true)` in `show.ts` does that).
- `shore-blanket`: three faces known; losing the woman or the standing one costs the same (`harmOf`: 0.7 x 0.6 each), so the smaller move wins.

**`whole.ts`:** `figureOf` (columns where something stands apart from the photo's edges) and `wholeAt` (start of the slice from faces, unsure boxes and figures). Tried on 24 samples, looked at small, once:
- Good: `shore-hands` at w 300 holds both, `shore-blanket` at w 248 holds the seated couple whole, `shore-hug`, `friends-sunset-backs`, `vintage-then`, `friends-three`.
- Bad: `rain-umbrella` and `saree-walk` miss the people (busy scene, no face), `move-in-floor` at 248 and `selfie-best` cut someone. Idea: with no face, trust figures only when they fill few columns, else keep today's crop.

**To hook it in:** `Near` (place.ts) gets `whole?: true`, set in `nearOf` (clear.ts) for `slice` photos; `joinCrop` (crop.ts) must not return null for it when there are no faces; `solveNear` then takes `wholeAt` for the sideways place, zoom 1, height as today. Joins in shares of the slice. Samples have no `info`, so the hand-set picture keeps its pixels. `slice` is used by this design only.

**2. Added slides, not started.** The words come from `bank` in `compile.ts` (an added slide repeats its layout's words) and the photos from `samplePool` (spare samples, then `MORE`, which ends in the chai photo). Needs an opt-in list of words for added slides, or none, and more spare samples of the same day.

**3. Closing words at 3 slides, not started.** `inkOn` (ground.ts) picks one ink for the whole word from its hardest tenth; at 3 slides the strip is 2.4:1, so horizon and sea lie elsewhere. Measure it first. `proof-a-3.jpg` in the repo shows 5 slides, not 3.

**Not run in this session:** build, check, joins, old.mjs, any redraw.

---
# Proof A "Out all day": handoff 2 (drawn)
Design `qa/design-engine/proofs/proof-a.json`, pictures `docs/team/research/proofs/proof-a*.jpg`. Not registered as live. Handoff 1 below has the photo search.

- New opt-in fields: photo `light` (two pale colours, sky to horizon, multiplied in: photos of different days share one evening), photo `slice` (cut at its slide's edge, never made smaller), ground `inks` (words take the dark or light one from the photo really there, a soft glow where neither reads), `side` in samples.json (a larger sample for a ground).
- Changed from the brief: no small slice on slide 2 (it read as a sticker), title 81 not 92 and 217 wide not 252, slice 1 w 300 at x 262 (both people and their joined hands fit), slice 4 at x 290 w 130, slice 5 w 248, ground `fy` 0.565, `light` in place of a flat warm tint (flat turned skies khaki).
- Weak: added slides repeat "4:40, still not hungry" (8 slides); with blurred plain photos slices can cut the second person; at 3 slides the last words turn dark on the sea; a person as ground is readable, not good; letters and a logo on clothes; the 8-slide sample pool ends in an old chai photo.
- Not run: editor.mjs, saved.mjs and saving time, bad.mjs, drift, `--no-finder`.

---
# Proof A "Out all day": handoff 1
Branch `feat/proof-a`, from feat/design-ground b4e8af5 with feat/design-next merged in. **No design is drawn yet**: only the merge and the photo search are done.

## Done
- Merge: five files conflicted, not one (`design-engine-tool.md`, and `compile.ts`, `parts.ts`, `types.ts`, `validate.ts` in `src/engine/design`). Every conflict was two additions; both kept. Only `tsc -b` ran on it (clean). Dropped from the tool doc: the older, shorter `bad.mjs` line. `types.ts` and the `parts.ts` stand/onto lines were joined by script and only type-checked: `old.mjs` is the test that matters.

## Photos
unsplash.com refuses curl and the browser here (bot wall; not worked round). The WebFetch tool opens its search, photo and profile pages; `images.unsplash.com/photo-<id>?w=..` loads with curl. All below said "Unsplash License" or were not marked Unsplash+ in the list; open each photo page again before use.

**Ground (seen, recommended):** `1635120331908-f738ebf955b2`, page unsplash.com/photos/1pkXE0wcIAA, Andre Frueh (@andrefrueh), Point Dume, Malibu, licence read on its page. About 3.2:1: a wide, almost empty evening sky, scrub and cliffs low on the left, open sea on the right. The title goes on sky at the left, the last slide falls on empty sea.

**People from one day (candidates):**
| Id | Page | By | What | Looked at |
|---|---|---|---|---|
| 1635120375378-ac39da8db5b3 | FUgXzcrdFCY | Andre Frueh | two people walking on the beach; upload number next to the ground's | no |
| 1606697006338-1d0a10b52ecd | yneAy8qJl7w | Katrina Berban (@kattrinnaaaaa) | couple holding hands on a Malibu beach, golden light, wide; letters on the hoodie | yes, good |
| 1608574847808-ec15e3117af5 | 0xpe1lKjYXw | Omar Lopez (@omarlopez1) | friends on a blanket on the sand, one with a camera; letters on the hoodie | yes, good for slide 3 |
| 1530047139082-5435ca3c4614 | 0-uzdU3gUYw | Omar Lopez | two women hugging, laughing, beach | no |
| 1560982535-53d62646d312 | roLsntkQbis | Roberto Nickson | two pairs of legs, picnic on a cliff over the sea | yes, good small slice |
| 1601325561150-3102333057f5 | dTb9QbtjaWM | Samantha Fernandes | picnic from above, hands and food | yes |
Look next at the other pages of Berban's profile (69 photos, 20 seen as a list) and Lopez (304). Passed over: Ball Park Brand and Digital Reach (company accounts, visible logos), silhouettes (no faces). It is not yet proven that the set reads as one day; if it does not, say so.

## Sizes of the originals (px)
- 1635120331908-f738ebf955b2 (6454, 2007)
- 1635120375378-ac39da8db5b3 (2253, 3373)
- 1606697006338-1d0a10b52ecd (5267, 3511)
- 1608574847808-ec15e3117af5 (5472, 3648)
- 1530047139082-5435ca3c4614 (5472, 3648)

## Found on the way
- The strip of 6 slides is 4.8:1. A 16:9 ground keeps only 37% of its height, this one about two thirds: choose `fy` so the horizon sits near y 300 and the sky stays above it. At 3 slides it is 2.4:1 and the sides are cut instead.
- `scripts/samples.py` makes samples 1440 px wide (`FULL_SIDE`), stretched 4.5 times over a 6-slide strip: a ground sample needs an opt-in larger side in `samples.json`.
- `drawGround` with `shade` or `dim` changes the whole strip. Try the title on this sky without either first; ink by the real ground may not be needed.
- Copy `--only` for `show.mjs` from feat/proof-d. Proof-f sits in `designs/`, not `proofs/`.

## Left
Everything else in the brief: samples, `qa/design-engine/proofs/proof-a.json`, pictures and scores, build, check, joins, old, saving time, show at normal, 3 photos, 5 and 8 slides, plain, faces, a person as the ground.
