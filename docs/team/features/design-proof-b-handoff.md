# Proof B "One more light": handoff
Branch `feat/proof-b`. Design: `qa/design-engine/proofs/proof-b.json`. Pictures: `docs/team/research/proofs/proof-b*.jpg`.

## Done
- New photos, one shoot by one photographer (Askar Abayev, Pexels, 3200 to 8213 px): one family, one night. Samples `night-*`, cropped by hand, sources in CREDITS.md.
- Slide 2 now says "someone found the pasta". Slides 4 and 5 share one 720 wide photo, joined between mother and father. Slide 5 has no photo of its own.
- `wire.ts`, `night` only: the room above a photo is darker, so a red hat does not glow over the wire.
- `joins.mjs` read only its own three folders and ignored files given to it. It now reads the given files. On proof B: no problems.

## Red, in order
1. **Plain version, slides 4 and 5**: the shared photo moves left, leaves bare wall at the right of slide 5, crosses onto slide 3 and pushes the words of 4 onto the "4". Start at `clearJoins` / `pulledClear`; a `night` photo should move only its crop, never its box.
2. **Plain slide 3** still cuts a face (now the older woman, at the right). Item 3 of the brief is not started.
3. Slide 5: the father's crown touches the photo's top edge, so a soft reddish patch shows above him and one bulb hangs right over his head.
4. Slide 1: the photo's own bulbs show behind the drawn wire, so the cover has more than one light.
5. Slide 4 taken out leaves slide 5 as bare wall with words. Only 5 samples; longer posts need more from the same shoot (5638745, 5638820).
6. Not looked at large: the 5-slide and 3-slide versions, and the 110 px cover.

## Checks
tsc, build, `check`, `joins` (proof B only, not the whole list again), `old` (147 rows, 0 differ) ok. `thread`: its last lines are ok, the rest was not read.
Not run, as asked: `editor`, `saved`, saving time, phone.
