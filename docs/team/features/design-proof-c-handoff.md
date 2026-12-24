# Proof C "Weekend, itemised": handoff 3
Design `qa/design-engine/proofs/proof-c.json`, pictures `docs/team/research/proofs/proof-c*.jpg`. A proof: not registered, not in any list.

- **New opt-in fields** (`src/engine/design/bill.ts`): sheet `bill` (thermal paper that repeats every 360, so it meets at every join; `torn` only "l" or "r"), with `rule` (dashed double line) and `code` (printed bars); word `worn` (uneven print). `show.mjs --photos N` draws the middle slides the app keeps for N photos.
- **Changed from the brief:** ground `#5F6B66`, not `#AEB6B0` (the paper stands out more); paper y 300 to 432, not 268 to 418 (the bill hid the car); slide 2 is petrol with feet in a wing mirror, not an auto (the auto photo has no people); slide 5 is "on the car roof till 2", its photo 470 wide so the hatch and the sun end on the last slide; bars and a double line at the end; ₹0 at 146.
- **Few photos:** the first three middle slides `needs` the ₹0 slide, so the app keeps ₹0 when pages go. `--bodies 1` does not follow `needs`; use `--photos 2` (3 slides) and `--photos 4` (5 slides).

- **Round 2:** `also` in an `added` line fills the price of an added slide (design-added-words.md). Four lines with their own photos: sparklers ₹80, chaat not shared ₹60, parking hilltop ₹40, the sea back row seats ₹0. Slide 4: print 182 x 178, nearly square, because the couple stands at the right of a wide photo and the plain set crops to the middle (4:5 cut it off). Slide 3: chai 192 wide, to the slide's edge; wider would touch the price or cross onto slide 4. Slide 6: a pale "COME AGAIN" stamp (a word and eight lines). Tried and dropped: the car photo further in (a person lands on the join), a red stamp (weak on the stone).

- **Round 3 (judge 2):** cover photo `friends-mural` (cropped by us before encoding), running to the foot. Word field `sign`: space after a leading ₹, times the size. Slide 4: umbrella print 242 wide, tucked behind the bill. Slide field `once`: added slides never repeat that layout; on the petrol slide (its photo crosses the join, so slide 9 shrank) and the ₹0 slide. Added lines now: sparklers 80, parking 40, chaat 60, beach mat 90.

## Left
1. Added slides come after the ₹0 slide, so 7 to 10 slides end on a normal price.
2. ₹ came out smaller, from another font, in the plain and faces pictures when `show.mjs` drew all four sets in one run; `--only plain` is right. Cause not looked for: check in the app after Hindi letters have loaded.
3. In the plain set the couple is whole, but close to the print's right edge.
4. The stamp's frame does not follow its word: with the word emptied, the frame stays.
5. The hindi lines are only the hinglish ones in Latin letters (Hindi is paused).
6. Faces set: prices stand below or beside faces on slides 2, 3 and 4. Nothing keeps selfies on the cover or the ₹0 slide.
7. Not run: `--one`, editor.mjs, saved.mjs, saving time, bad.mjs, the ugly photo sets, the cover in a grid of 8 other posts.
