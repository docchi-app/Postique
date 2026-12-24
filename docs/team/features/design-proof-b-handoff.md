# Proof B "One more light": handoff 7 (redrawn after proof-judge-4, waiting for a judge)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg` (all redrawn).

## Changed since handoff 6
- New opt-in field `thread.clean` (`wire`, needs `each`): photos keep straight sides and meet at the join; only top and foot fade. Without it nothing changes.
- Every slide has one photo, 360 wide. Slide 3: girl and older woman, both whole. Slide 4: `night-sparks`, a man and a girl with sparklers, one scene looking into the slide. `night-dad-stands` moved to the added slides.
- `night-girl-gran` and `night-sparks` cropped closer (new files), the light parts of `night-sparks` lifted; noted in `CREDITS.md`. No new photo.
- Slide 1: larger bulb, wider light, person larger. Captions on 2 to 5: weight 600.

## Known limits
- Slide 5 has no face; bulbs and wire still cross the pale sleeve.
- Slide 4: the man looks down at the sparkler, eyes nearly closed; the sparklers lie close to the dark foot.
- Own photos: a bright, daylit cover photo burns out near the large bulb, and the bulb can hang over a face (faces set, slide 1). Plain, slide 3: the back of the older woman's hair is cut by the edge.
- From 9 slides on `added` runs out: some slides have no number or words.
- `scripts/samples.py` rewrites `CREDITS.md` without its Pexels header line and the "Edited by us" notes: put them back by hand after a run.
- Photo licences: confirmed 24/24 in `da/proof-licences`.

## Checks, on the final code
Pass: `tsc -b`, `check.mjs`, `joins.mjs` (no problems), `shape.test.mjs`, `thread.mjs`, `old.mjs` against origin/main (147 rows, 0 differ).
Not run: `show.mjs --alone`, the other tests, the app, sets of 9 and more.
