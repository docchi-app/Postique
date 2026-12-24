# Proof A "Out all day": handoff 5 (after judge 2)
**True now.** Bolder cover taken instead of the judge's small moves: photo 1 fills the cover and runs to x 200 of slide 2 (560 wide), title 122 in cream, about 320 wide, on the sand. The place behind everything first shows on slide 2.
- Slides 2 to 5: hug photo from x 348 to x 324 (336 wide), cliff strip 84. Largest to smallest photo: 6.7 times. The couple runs over 5|6 by 40, last words start at x 64.
- `shade: foot` on the cover photo is needed by check.mjs (light words on a photo). It turns the orange sand brown; its `light` is paler to make up for some of that.
- The "drawn ground" the judge saw was not drawn: `show.ts` stretched a 1200 px copy of the ground photo over the whole strip, which the app never picks (`groundFit`). The plain set now follows that rule and shows the real drawn ground: three flat paper bands (pale sky, warm band, sea), replacing the sideways fade.
- Added slides: the two women from behind took the wide spot, the picnic the narrow one, so nobody is cut in the 8 and 10 slide pictures.
- Pictures: `proof-a` (6), `-3` (light last words; `-3-ink` is gone), `-8-words`, `-10`, `-plain`, `-plain-whole`, `-cover-110`.

**Still weak:** at 3 slides only the cover photo is left; at 8 and 10 slides two photos touch at a join; a person's own cover photo with somebody low in the left half gets the title over their body; a slice still cuts people who stand wider than it (`rain-umbrella`, group selfies: engine not changed).
**Not run:** editor.mjs, saved.mjs, saving time, bad.mjs, drift, `--no-finder`, `--faces`, Hindi set, real phone photos.

---
# Proof A "Out all day": handoff 4 (slices keep people whole)
**True now.** `slice` photos of a person's own files find their sideways place with `src/engine/design/whole.ts`: height and zoom stay, and a hand-set sample is untouched (the 6-slide picture has the same bytes as before). `slice` is used by this design only.

- **How:** `nearOf` (clear.ts) sets `whole`, `joinCrop` (crop.ts) lets such a photo through without faces, `solveNear` asks `wholeAt`. It goes by faces, unsure boxes and figures (what stands apart from the photo's edges).
- **No face found:** figures count only when four fifths of them stand in at most 42% of the columns (`FEW`). Measured: most photos of people 0.13 to 0.34, busy scenes 0.45 and up (`rain-umbrella` 0.54, `saree-walk` 0.51); those keep the crop of before. The limit comes from about 28 samples, not from real phone photos.
- **Added on the way:** a slice with nobody whole in it now shows the most of one person; the first version could pick the empty place beside them.
- **Test photo changed (the lead agreed):** `plain()` in `show.ts` cut the woman out of `shore-hands` itself. Its window is now centred between the two people (`BOTH`, 0.665). No other photo's window moved.

**Pictures** (`docs/team/research/proofs/`): `proof-a.jpg` (6 slides, hand-set), `proof-a-3.jpg` (a true 3 slides: `--bodies 1`; `--bodies` counts middle slides), `proof-a-plain.jpg`, and `proof-a-plain-whole.jpg` (the whole sample files read as a person's own, `strip(d, 2, true)`). No face or body is cut in an ugly way in any of them; the hugging woman's hat touches the edge in two.

**Still weak**
- A slice cuts somebody when the people stand wider than it, or when a busy scene has no found face: `rain-umbrella` cuts the couple, `saree-walk` misses them. In group selfies someone at the edge is cut. At w 130 two people never fit.
- When the finder answers "no face", the slice may move at once instead of easing (seen in the code, not tried in the editor).
- 3 slides: the closing words are dark on the sea. Added slides repeat words and photos. Both are being done on feat/proof-a-b.

**Checks**
- `tsc -b`, `check.mjs` (live designs and this one), the design-engine shape test: pass. `joins.mjs` passes, also with this design copied into `designs/` for the run (it does not look in `proofs/`). Plain slides drawn alone match the strip: 0 pixels differ on all 6.
- `old.mjs` against main: `d-dabba hindi` flickers between two hashes from run to run, on main's own code too (each tree gave each hash at least once), so a single "1 differ" there is not a change. Drawn 14 times on its own it is the same in both trees. Cause not looked for.
- Not run: editor.mjs, saved.mjs, saving time, bad.mjs, drift, `--no-finder`, real phone photos.

---
# Proof A "Out all day": handoff 2 (drawn)
Design `qa/design-engine/proofs/proof-a.json`, pictures `docs/team/research/proofs/proof-a*.jpg`. Not registered as live. Handoff 1 below has the photo search.

- New opt-in fields: photo `light` (two pale colours, sky to horizon, multiplied in: photos of different days share one evening), photo `slice` (cut at its slide's edge, never made smaller), ground `inks` (words take the dark or light one from the photo really there, a soft glow where neither reads), `side` in samples.json (a larger sample for a ground).
- Changed from the brief: no small slice on slide 2 (it read as a sticker), title 81 not 92 and 217 wide not 252, slice 1 w 300 at x 262 (both people and their joined hands fit), slice 4 at x 290 w 130, slice 5 w 248, ground `fy` 0.565, `light` in place of a flat warm tint (flat turned skies khaki).
- Weak: added slides repeat "4:40, still not hungry" (8 slides); at 3 slides the last words turn dark on the sea; a person as ground is readable, not good; letters and a logo on clothes; the 8-slide sample pool ends in an old chai photo.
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
