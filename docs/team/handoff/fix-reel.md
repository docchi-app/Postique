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
## Finished by builder 2 (all gates green)
- Visual check done (qa/reel-shots.mjs, strips of the real painter; qa/motion.ts `strip`; `show.several` fixture = qa/fixtures/reel-several.json, en + hi names, long names): name 2 lines / price pill / word / CTA never overlap.
- Found + fixed in the reel docs only: the inset photo (y 200) sat under the wordmark (creator-check "text on photo", 48 fails) -> photo box y 330 h 630. Bleed: wordmark/name/word `pill: true` (creator-check's rule 4 only excuses `pill`; it does not know a designed shade) AND a taller bottom shade so the name is legible on a bright photo: new optional photo-layer `shadeH` (default 0.4 = every other doc unchanged), reel bleed uses 0.62; shade 'both'. beatWord takes `pill` arg.
- Shared files touched (additive): types.ts photo `shadeH?`, draw.ts `L.shadeH ?? 0.4`.
- Gates: plain same.mjs: only cr-reel-status916 differs (4/4; the gate counts status916 as a carousel-class, intended rebuilt doc), nothing else; tc-s3-equal 0 differ (all cases); creator-check 3456/3456 + docs 1262/1262; doc-validate 57/57; factory-f5 82/82; tsc -b clean; vite build ok; CREATOR=1 same.mjs: only cr-reel (117) + cr-reel-status916 (225) differ.
- Open for lead: a one-line name leaves a gap above the price pill (name sits at the top of its 2-line slot); end card shows item 0's name/price only; photo placeholders in shots are fake gradients.
