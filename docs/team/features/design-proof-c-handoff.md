# Proof C "Weekend, itemised": handoff 1
Design `qa/design-engine/proofs/proof-c.json`, pictures `docs/team/research/proofs/proof-c*.jpg`. A proof: not registered, not in any list. **8 slides is not ready to show** (first item under Left).

- **New opt-in fields** (`src/engine/design/bill.ts`): sheet `bill` (thermal paper that repeats every 360, so it meets at every join; `torn` only "l" or "r"), with `rule` (dashed double line) and `code` (printed bars); word `worn` (uneven print). `show.mjs --photos N` draws the middle slides the app keeps for N photos.
- **Changed from the brief:** ground `#5F6B66`, not `#AEB6B0` (the paper stands out more); paper y 300 to 432, not 268 to 418 (the bill hid the car); slide 2 is petrol with feet in a wing mirror, not an auto (the auto photo has no people); slide 5 is "on the car roof till 2", its photo 470 wide so the hatch and the sun end on the last slide; bars and a double line at the end; ₹0 at 146.
- **Few photos:** the first three middle slides `needs` the ₹0 slide, so the app keeps ₹0 when pages go. `--bodies 1` does not follow `needs`; use `--photos 2` (3 slides) and `--photos 4` (5 slides).

## Left
1. Added slides (8 slides) repeat "petrol ₹1,150" and "chai ₹160", and take poor photos from the shared pool (a woman's back, a grey fist bump). `added` fills only the first word and leaves the price empty. Idea: an optional `also` in an `added` line for the slide's other words (`rowOf` in compile.ts, `plainDesign`, `addedFaults`). Lines thought of: "parking, hilltop ₹40" with `friends-sunset-backs`, "sparklers, 1 box ₹80" with `sparkler`. Then add both to `samples`.
2. Slide 4 is mostly empty stone. The chai hands are cut by the photo's sides; try a wider box or another crop.
3. The hindi lines are only the hinglish ones in Latin letters. Real Hindi is not written or drawn.
4. Faces set: prices stand below or beside faces on slides 2, 3 and 4. The brief wants selfies on the cover or the ₹0 slide; nothing enforces it.
5. Not run: `--alone`, `--one`, editor.mjs, saved.mjs, saving time, bad.mjs, the ugly photo sets, the 110 px cover in a grid of 8 other posts (only alone).
