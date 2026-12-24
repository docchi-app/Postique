# Proof B "One more light": handoff 5 (drawn, waiting for a judge)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg` (all redrawn).

## Changed since handoff 4
- `wire.ts`, only with `thread.each`: a photo's sides fade to black (`SIDE`), a large bulb lights what is near it (`NEAR`), the foot of a middle slide goes dark lower (`LOW`).
- `pull.ts` `stillAt`, only for full `night` photos: cut at a join they were not drawn for; slide 4 without slide 3 fills the gap with the photo's own soft dark copy.
- Slide 5 is a full night photo; slide 3 has a number and words (moved from `added`); the last photo starts lower, clear of the wire.

## Known limits
- From 9 slides on `added` runs out: some slides have no number or words.
- Plain slide 5: a wide phone photo with nothing below the chins, so one chin is near the dark.
- Slide 4 without slide 3: that soft copy shows a faint second figure beside the man.
- Not judged by anyone else. Photo licences were not read on the page (Pexels answers 403).

## Checks, on the final code
Pass: `tsc`, `check.mjs`, `joins.mjs` (no problems), `shape.test.mjs`, `thread.mjs`, `old.mjs` against origin/main (147 rows, 0 differ).
`show.mjs --alone` gave 0 differing pixels on the main set, before the last `pull.ts` change (the main picture is byte-identical since).
Not run: the other tests in `qa/design-engine`, the app itself, the Hinglish and faces sets by eye, sets of 9 and more slides after the last change.
