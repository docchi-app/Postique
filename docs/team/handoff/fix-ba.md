# Fix BA handoff (branch feat/fix-ba, base 1f2834f3)

Done: head (loud) + CTA/end card (feed tail), name+price under the pair, new pair layout `sweep` (default for 1 pair): one shared box, AFTER revealed from the left by a 4 px Paper line + 56 px knob
(engine/doc/pairSweep.ts; motion part `sweep`, t 2 / 1.2 s, settle = still = split at the middle). Reel: before fills 1080x1920, name card y 1300 over bottom shade, cta y 1420, items.max 3, perPage [1], photo change per item.
Same grade on both halves: the AFTER photo's `sharp` drives the frame pick for both (draw.ts, additive). Job ba.json: head/ot samples + phrases.
Gates passed: tsc -b, vite build, doc-validate 59/59, factory-f3 15/15, factory-f5 82/82, r1f2-codec, CREATOR=1 same.mjs 0 diffs on cr-newin/restock/offer/prices/reel/fest/love (one id at a time; the full run kills the browser).
Plain same.mjs: only cr-ba (+ story cr-ba-reel916) differ = intended.

DONE in round 2 (this commit):
1. qa/creator-check: job 3456/3456, docs 1263/1263 (was 3192/3456; docs cr-ba 44/68 + cr-ba-reel916 0/67 before). Reel: top scrim (pairSweep.ts, b.h>1800) behind head + wordmark, head/name/wordmark logged `pill`;
   Before/After pills moved to y 1196 (Before at x 880: clear of the reel's right icon column); name card y 1270, w 808 (price pill off the icon column); cta y 1400 (Hindi cta was y1 1486 > 1482).
   Feed docs: After pill `loud` only for n=1 (two pairs per page gave 2 loud things).
2. Perf (S10): cr-ba feed45 p95 per redraw (half res) 1.3 ms still / 0.9 ms mid-sweep at 1x; 5.2 ms at 4x CPU throttle; reel 3.6 ms at 4x. Under budget, NO cache added.
3. Reel `changes` per:item: the reel had `noCuts: true`, so all items were on ONE page (2+ items drew the 2-pair layout; per-item photo change had nothing to fire on). Removed `noCuts`: the beat plan now cuts and shows one pair per segment. Docs check reel 67/67, motion frames moved 42/201.
   A rendered clip strip was NOT taken (no time-aware shot helper; budget).
4. CREATOR=1 same.mjs 0 diffs: cr-newin-status916 144, cr-prices-status916 117, cr-restock-feed45 144 (one id at a time, base 1f2834f vs this branch). tsc ok, build ok, doc-validate 59/59, f5 82/82, codec all ok.
5. Shots: branch design/factory-next4, f7/ba/ (feed45 + reel916, en + hi, 390 + 360 wide, still).

OPEN:
- factory-f3 is 14/15: AC-N5 "motion None = still" fails for cr-ba-reel916 only because of the removed `noCuts` (cut reel: the mid-clip frame shows item 2's photo, the still item 1; BA fixture photos differ per item, probably why other cut reels hash equal). Lead decides: relax the test for per-item cut reels, or restore `noCuts` (then per-item cuts are inert and reel docs-check items>=2 fails again: 45/67).
- No clip strip of the per-item cuts yet; verify by eye on a real render.
