# Proof F "Inland letter": handoff
Design: `qa/design-engine/designs/proof-f.json` (not in `proofs/` as on D). Judge 2's two MUSTs are done; pictures redrawn.

- Slide 3: the carver photo starts at x 330 on slide 2 and crosses 2|3. Because it reaches back, `pulled` of the cover photo and of slide 5's photo now ends at x 330: ending at 360 the engine refuses the place (over 10% of a print hidden).
- Plain set, slide 3: `UPRIGHT` in `show.ts` keeps the plain test photo of carver-bench upright. The test photo was at fault, not the crop. A real wide photo with a head this near will still fill the slot.
- 8 and 10 slides: `added` came over from feat/proof-d (commit 51a7527a, the engine part only: types, compile, validate). Made with `--big --bodies 6` and `--bodies 8`; the tool names files by middle slides, so proof-f-6 is saved as proof-f-8, proof-f-8 as proof-f-10. The 3 slides: `--big --keep 2`.

**Still weak**
1. No picture crosses a join after slide 3 in the 8 and 10 slide sets.
2. Join 3|4 is now paper only, about 120 units of it before the words.
3. Slide 4, Hindi and Hinglish: the last word stands alone on a fifth line.
4. Slide 5 is still the stock moving-day photo. Creases still straight (judge's NICE).

**Not checked:** `shape.test.mjs` (tests the photo ground, which is not on this branch); plain photos in the 8 and 10 slide sets; the app itself.
