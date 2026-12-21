# Fix BA handoff (branch feat/fix-ba, base 1f2834f3)

Done: head (loud) + CTA/end card (feed tail), name+price under the pair, new pair layout `sweep` (default for 1 pair): one shared box, AFTER revealed from the left by a 4 px Paper line + 56 px knob
(engine/doc/pairSweep.ts; motion part `sweep`, t 2 / 1.2 s, settle = still = split at the middle). Reel: before fills 1080x1920, name card y 1300 over bottom shade, cta y 1420, items.max 3, perPage [1], photo change per item.
Same grade on both halves: the AFTER photo's `sharp` drives the frame pick for both (draw.ts, additive). Job ba.json: head/ot samples + phrases.
Gates passed: tsc -b, vite build, doc-validate 59/59, factory-f3 15/15, factory-f5 82/82, r1f2-codec, CREATOR=1 same.mjs 0 diffs on cr-newin/restock/offer/prices/reel/fest/love (one id at a time; the full run kills the browser).
Plain same.mjs: only cr-ba (+ story cr-ba-reel916) differ = intended.

OPEN (not done):
1. qa/creator-check cr-ba: 3192/3456 pass. Fails = lint "text on photo" / "text on text: After x signature" / unsafe (Hindi cta on reel). The reel puts words over the full-bleed photo by design; the lint needs an `over` allowance
   or the head must move off the photo (feed: head box ends at y 260 = photo top, move photo to y 290). The `signature` (kit sign-off) collides with the After pill on the left corner: move the after pill or the signature.
2. SHOULD 10 perf: no pair raster cache; not measured. Sweep draws 2 photos per frame (same as before).
3. Shots f7/ba/ (390+360, en+hi) not taken. Reel 3rd item: `changes` photo per:item added unverified in a clip.
