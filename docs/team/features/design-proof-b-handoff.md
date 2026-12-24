# Proof B "One more light": handoff 6 (redrawn after proof-judge-3, waiting for a judge)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg` (all redrawn).

## Changed since handoff 5
- Nine `night-*` photos (all but `night-pour`) regraded, colour only: skin less red, a little lighter. Noted in `CREDITS.md`.
- Slide 5 is now `night-clink` (hands and glasses, the lighter photo); it fills the slide from the top and the large bulb hangs left of the sleeve. `night-hug` went to the end of the samples.
- `wire.ts`, only with `thread.each`: a paler lamp colour (`PALE`), sides fade over 84 instead of 44 units, to a blue-black; the photo's top fades softer, and less of a hat is covered (`MEET`).

## Known limits
- Slide 5 has no face; its hands are still warm pink.
- Slide 3 is the darkest slide. Dark bands remain between photos: softer, not gone.
- Plain with slide 2 taken out (`--keep 2,3,4 --plain-set`): the older woman's face is cut at the edge of the slide before the man. Not fixed.
- From 9 slides on `added` runs out: some slides have no number or words.
- Photo licences were not read on the pages (an earlier session got 403 from Pexels).

## Checks, on the final code
Pass: `tsc -b`, `check.mjs`, `joins.mjs` (no problems), `shape.test.mjs`, `thread.mjs`, `old.mjs` against origin/main (147 rows, 0 differ).
Not run: `show.mjs --alone`, the other tests, the app, the Hinglish and faces sets by eye, sets of 9 and more.
