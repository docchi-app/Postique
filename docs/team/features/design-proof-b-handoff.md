# Proof B "One more light": handoff 8 (redrawn after proof-judge-5, waiting for a judge)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg` (`proof-b.jpg` now 720 px per slide). No engine change.

## Changed since handoff 7
- Slide 1: garden behind the person darkened, right side and top run into the dark of slide 2; less orange, highlights held back.
- Slide 4: `night-hug`, "only because it is cold"; larger number, words in the title face (the slide that breaks the pattern).
- Slide 5: new `night-toast`, three faces, clear dark above for the string.
- Slide 6: `night-dad-stands` made again, wider, at dusk, with the woman at the table; all bulbs lit. `night-sparks` and `night-pour` moved to the added slides, `night-clink` removed.

## Photos (Pexels License: commercial use and changes allowed; edits listed in `CREDITS.md`)
- `night-toast`: https://www.pexels.com/photo/5638814/
- `night-dad-stands`: https://www.pexels.com/photo/5638818/ (same photo as before, new crop)
- Pexels pages answer 403 from the build machine: the photographer of 5638814 is taken from the same people and shoot. Open the page once to confirm name and licence.
- `night-toast`: a bulb hid a small edge of the man's head; that edge is filled in.

## Known limits
- Slide 2 shows a boy alone in the frame (older photo, not replaced).
- Plain set: slides 5 and 6 cut people at the edges.
- `scripts/samples.py` rewrites `CREDITS.md` without its Pexels header line and the "Edited by us" notes: put them back by hand.
- From 9 slides on `added` runs out: some slides have no number or words.

## Checks
Pass: `tsc --noEmit`, `check`, `joins`, `shape.test`, `thread`, `old.mjs` against origin/main (147 rows, 0 differ). Not run: `show.mjs --alone`, the app.
