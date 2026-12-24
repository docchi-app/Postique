# Proof B "One more light": handoff 2
Branch `feat/proof-b`. Design: `qa/design-engine/proofs/proof-b.json`. Pictures: `docs/team/research/proofs/proof-b*.jpg`.

## Done
- One family, one night (Askar Abayev, Pexels). Samples `night-*`, sources and edits in CREDITS.md. Slides 4 and 5 share one 720 wide photo (`night.ts` stands an upright photo at the right, over slide 5).
- Red check fixed: the last nail of `thread.mids[3]` hangs 16, as the thread's own. The wire stays clear of the father's head and of all faces in the drawn strip.
- `feat/proof-a` is merged in. Every conflict was two additions side by side; both were kept. Live hashes: 147 rows, 0 differ.

## Plain slide 3: `slice` tried, not used
- `"slice": true` works on a `night` photo (one word in the design file), but makes this slide worse: the finder is sure of the girl only and unsure of gran (profile), so the crop goes to the girl and cuts gran's face in half.
- Without it both faces are whole and only the back of gran's hair is cut. Both heads need about 950 px of the 1200 px wide test photo, the slot shows 830: no sideways crop holds both.
- A lower box also tried: y 84 shows nearly all of gran's hair but puts a faint pale smear over the wire in the drawn slide; y 104 shows hard discs there. Left at y 60. Between 60 and 84 is not tried.

## Left, in order
1. **Look at 3 and 5 slides.** `proof-b-3.jpg` and `proof-b-5.jpg` are saved but NOBODY HAS LOOKED AT THEM. Plain: `show.mjs --keep 1,2,3 --plain-set`. In the 5 slide post slide 4 stands without slide 5: check how its half of the wide photo ends.
2. **Slide 5 without slide 4 is bare. Not built (no code in the tree).** Read through, untested; simpler than the old plan: the two leave together.
   - `compile.ts`: a middle slide with no photo spot, right after one whose `night` photo runs past x 360, gets `joined: true` (new optional field on `Slide`, `engine/types.ts`). No design field, and no live design has `night`, so none changes.
   - `seqEdit.ts` `takeOut`: taking out a slide also takes out the `joined` one right behind it. The photo goes to spare, words the person wrote stay under their id, Undo brings both back.
   - `canRemove(d, id)`: counts both against `min` (with only 4 and 5 left, 4 cannot go). Callers: `Editor.tsx` `removeOne` and `canRm` (`bodiesLeft` there assumes one slide goes), `creator/panels/items.tsx`.
   - `addSlide`: a `joined` slide goes right behind its partner, not at the end. It has no photo spots, so no photo moves. `addOne` in `Editor.tsx` then has to go to that slide.
   - `savedDraft`: an empty slide 4 stays when the person wrote words on slide 5.
   - Posts started from few photos: `"needs": [3]` on slide 5 already does it (`pages.ts`), not set yet.
   - `show.mjs --keep` still draws slide 5 alone; needs a test of its own for remove, add, undo and saving.
3. Slide 2: red glow above the hat (`roomAbove` in `wire.ts`) and the bulb on the hat, worse in the plain set.
4. Slide 4 with an upright photo is only a brown haze and lights. A sharper copy shows a ghost of the face: tried, worse.
5. Plain cover and end: the wire touches the hair. Only 5 samples.

## Tried and dropped
Fading only the father's crown (changes the shape of his head) and a faster dark over the seam in `wire.ts` (a second crown and a hard band).

## Checks at this commit
Green: `tsc -b`, `check` (live and both proofs), `joins` (live and proof-b), `thread`, `old` (0 of 147 differ), `shape.test`.
Not run: `editor`, `ground-editor`, `saved`, saving time, phone.
