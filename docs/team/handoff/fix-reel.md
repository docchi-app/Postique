# fix-reel hand-off (branch feat/fix-reel, base feat/creator-r1-fix3 @ 1f2834f3)

## Done
- BLOCKING 4: `reel-reel916.json` body rebuilt. Full-bleed photo (`when frame:bleed`, bottom shade) or an inset framed photo (other frames); name Display up to 112 (2 lines) at y 980; price pill y 1212 (pop at t 0.2, visible early); ONE benefit word per beat change (new plugin `beatWord`, Title 72 / Hindi 66, round-robin by segment, end card/still = all words on one line); photo `alt` 1.35x on odd beat segments; CTA y 1390 (ends 1478, nothing below 1482). Left alignment at 72 except the engine's centred CTA.
- SHOULD 3: `jobs/reel.json` signature scallop(food)->print, print(clothes)->bleed, cameo(beauty)->cameo, stack->stack.
- SHOULD 4: pills replaced by the big word (benefitPills kept registered, unused).
- SHOULD 7 (status916): same body + `duration 8` + beat block, `changes` kept (qa/factory-f5 needs 4+ docs with changes).
- SHOULD 11: compileReel already shows one item at a time bound as item 0, so name/price follow the photo in Several mode. No new fixture/shot yet.
- LATER 2: w3 placeholder ("1 kg ₹1,200" / "1 किलो ₹1,200") + w3 samples. LATER 3: `bestProductName(kit)` (first named price-list item) in `src/engine/doc/productwords.ts`, used by `day1Of` in `src/creator/draft.ts` for cr-reel only (name, no price).

## Shared files touched (additive, 1 line each)
`src/engine/doc/types.ts` (photo layer `alt?`), `src/engine/doc/draw.ts` (photo zoom uses `alt` on odd segments), `src/creator/draft.ts` (day1Of). Plugin registration in `plugins/all.ts` unchanged (beatWord lives in reelWords.ts).

## Gates run
doc-validate 57/57, factory-f5 82/82, r1f2-codec all ok, tsc -b clean, vite build ok, CREATOR=1 same.mjs: the 9 old docs (offer-reel916, offer, prices x2, love x2, ba x2, fest x2) 0 diffs; only cr-reel / cr-reel-status916 differ (intended).
## NOT run
plain same.mjs, tc-s3-equal, creator-check, all shots (f7/reel/ 390+360 en+hi, clip frame strips per kit), a Several-products fixture with per-item names, and no visual check of the new layout (name/price/word stack vs photo and the shade) yet. Do that first; tune y positions if the name overlaps the price.
