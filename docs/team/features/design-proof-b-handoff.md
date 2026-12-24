# Proof B "One more light": handoff
Branch `feat/proof-b`. Design: `qa/design-engine/proofs/proof-b.json`. Pictures: `docs/team/research/proofs/proof-b*.jpg`.

## Done
- One family, one night (Askar Abayev, Pexels). Samples `night-*`, sources in CREDITS.md. Slides 4 and 5 share one 720 wide photo.
- `clear.ts`: a `night` photo never moves its box, and the words on it keep their place. Only its crop moves.
- Cover sample: the photo's own bulbs and cord are painted out, the big soft light stays.
- Toast sample: the source cuts the father's crown. Dark garden is added above the photo and its top is darkened evenly over the whole width. Nothing is painted on him. The wire has a nail above his head.
- `show.ts`: the plain test photo of `night-toast` had lost its people (empty garden), so its window is moved, for this sample only.

- **Upright photo in the box of slides 4 and 5** (`night.ts`): it stands at the right, over slide 5, 350 to 430 wide, its left edge melts over 110 units into a dark soft copy of itself. Photos wider than 1.15 × their height are drawn as before (sample strip byte for byte the same).
- CREDITS.md says the cover and toast samples were edited.

## Red, in order
1. **`check.mjs` fails on proof-b.json, not caused by `night.ts`** (design and validator untouched by it): "thread, middle 4: its first and last nail must be the thread's own". The six `"lit" needs a thread of kind wire` lines only follow from it. Fix the nails of the fourth entry of `thread.mids`, then look at the wire over the father's head again.
2. **Slide 4 taken out leaves slide 5 bare.** Not built. Plan, read through the code but untested:
   - Design: slide 5 gets `alone: <photo part>` (`types.ts`, `validate.ts`). `compile.ts` adds a hidden last body with those parts in front, same `at`, same word key, with `samples` = the toast photo. The first `made` list, `def`, `total` and the bank must not count it.
   - `seq.ts`: `variantOf`, `defaultSeq` count only the normal bodies. A function `fit(spec, seq)` gives a slide its alone form when the one before it is not slide 4. Use it in `nextSlide`, too ("+" can bring b4 back at the end).
   - `seqEdit.ts` `takeOut`: slide 5 follows slide 4, so its new spot has the same slot number: slide 4's photo, crop and hold just stay in place, nothing goes to spare. The spot is shown, so asking for a photo there is honest. Never turn it back to the bare form (its photo would be lost).
   - `show.ts` `--keep` filters `defaultSeq`: pass it through `fit`. Two uses of the toast sample in one post would blur the second: take the pool's when slide 4 is there as well.
3. 3 and 5 slides, drawn and plain, not looked at large; `proof-b-5.jpg` not made (`show.mjs --bodies 3`, `--bodies 1`; `--keep 1,2,3 --plain-set` for plain).
4. Slide 2: red glow above the hat (`roomAbove` in `wire.ts` turns the hat over) and the bulb on the hat. Not started.
5. Slide 4 with an upright photo is calm but plain: only lights and a brown haze. A sharper copy (22 px and up in `softOf`) shows a ghost of the face: tried, worse.
6. Plain slide 3 cuts a face: waits for the people-aware crop of `feat/proof-a`. Only 5 samples.

## Tried and dropped
Fading only the crown (changes the shape of his head) and a faster dark over the seam in `wire.ts` (a second crown and a hard band).

## Checks
See the last commit's report. Not run: `editor`, `saved`, saving time, phone.
