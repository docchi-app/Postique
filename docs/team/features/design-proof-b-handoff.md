# Proof B "One more light": handoff
Branch `feat/proof-b`. Design: `qa/design-engine/proofs/proof-b.json`. Pictures: `docs/team/research/proofs/proof-b*.jpg`.

## Done
- One family, one night (Askar Abayev, Pexels). Samples `night-*`, sources in CREDITS.md. Slides 4 and 5 share one 720 wide photo.
- `clear.ts`: a `night` photo never moves its box, and the words on it keep their place. Only its crop moves.
- Cover sample: the photo's own bulbs and cord are painted out, the big soft light stays.
- Toast sample: the source cuts the father's crown. Dark garden is added above the photo and its top is darkened evenly over the whole width. Nothing is painted on him. The wire has a nail above his head.
- `show.ts`: the plain test photo of `night-toast` had lost its people (empty garden), so its window is moved, for this sample only.

## Red, in order
1. **Slide 4 taken out leaves slide 5 as bare wall with words.** Not started. Idea: a second form of slide 5 with its own photo, used when the slide before it is not slide 4. Slots are counted in `seq.ts` (`slotsOfBody`, used by `slideList`, `seqSlots`, `slotMap`, `samplesOf`); `seqEdit.ts` moves photos when a slide goes. A slide kept only for its photo must not ask the person for one that is never seen.
2. Plain slides 4 and 5: the test photo is upright in a very wide box, so one face fills most of it, soft, with bulbs over the forehead. The zoom was not measured.
3. Plain slide 3 cuts a face: waits for the people-aware crop of `feat/proof-a`.
4. The 5-slide version was not looked at large. Only 5 samples.

## Tried and dropped
Fading only the crown (changes the shape of his head) and a faster dark over the seam in `wire.ts` (a second crown and a hard band).

## Checks
See the last commit's report. Not run: `editor`, `saved`, saving time, phone.
