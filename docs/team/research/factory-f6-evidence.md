# Factory F6 evidence pack (AC-N9, N3, N8): head feat/creator-r1-fix3 @ 1f2834f

Images: `f6/` on this branch. Real engine, real kits (K1 Gulmohar Bakes food/Hinglish, K2 Neel Threads clothes/en, K3 मेहर स्टूडियो beauty/Hindi), **synthetic UGLY set**: 12 real CC0 samples degraded in the page (dark, 300 px upscaled, noise, bedsheet stripes, clutter blobs, tilt; nothing committed but the result JPEGs). Love uses the F3 fake chat screenshots instead (no photos). Words are the doc placeholders + job sample words; K3 is all Hindi. Tool: `f6/tools/f6-sheet.{ts,html,mjs}` (drop in `qa/`, `OUT=dir node qa/f6-sheet.mjs [sheets|day1|perf]`). Note: it did not use creator-diff/creator-docs (those only know the 4 old jobs and the old mockup stills); it is the f4-sheet/factory-f3 approach.

## What each sheet shows
- `cr-love-k{1,2,3}.jpg`, `cr-ba-k*`, `cr-reel-k*`, `cr-fest-k*`: per job x kit, every format (love: feed45 + status916; ba: feed45 + reel916; reel: reel916 + status916; fest: feed45 + status916). Rows: 1 item and 3 items (all strip pages); reels at t = 0.4 / 1.2 / 2.0 / 5.5 s.
- `profile-grid.jpg`: cover of love / ba / fest feed45 x 3 kits, green box = centred 3:4 crop (sides dimmed).

## AC table
| AC | Result | Note |
|---|---|---|
| AC-N9 sheets | DONE | 12 sheets + profile grid, one push |
| AC-N3 Day-1 invents nothing | PASS (substitute) | `qa/day1-true.mjs` does **not exist**; I ran the same check inline (empty Day-1 draft, 4 jobs x 8 docs x K1-K3, exported frame, every logged text with a digit or ₹ must be the kit name/handle/city/number or the job's day1 words): 0 offenders. `factory-f3` already runs this check for love/ba only; reel/fest have no `day1` words in jobdoc (empty draft), so they are covered only by my inline run. Please add a real script if the AC needs a file |
| AC-N8 perf <= 1.1x median of first 4 | **PARTLY FAIL** | see below |
| Profile-grid 3:4 | PASS by eye | content sits inside the green box on all 9 covers; my automatic "text cut" list is unreliable (strip marks include all pages), ignore it |

## AC-N8 (CPU x4, p95 ms of 30 draws at 432 px wide, two runs; old = first 4 jobs' 9 variants, median 5.5 / 5.0 -> limit 6.05 / 5.5)
| variant | run 1 | run 2 | |
|---|---|---|---|
| love feed45 / status916 | 5.3 / 5.3 | 3.5 / 2.8 | ok |
| ba feed45 | **9.4** | **8.9** | over both runs (2 photos x 3 items) |
| ba reel916 | 4.6 | 3.4 | ok |
| reel reel916 | 5.5 | 3.2 | ok |
| reel status916 | **7.6** | **6.9** | over both runs |
| fest feed45 / status916 | 2.8 / 3.3 | 3.7 / 3.7 | ok |
Old variants swing 2.9-10.8 (offer, newin up to 10), so the 1.1x rule is tight for a noisy 5 ms metric; ba feed45 and reel status916 are still the two to look at. Not a perf-fix recommendation, just numbers.

## What looks wrong (blunt)
1. **cr-ba reel916**: 3 items but only 2 before/after pairs are visible at all four moments, and nothing changes between 0.4 and 5.5 s (four identical tiles). Bottom ~40% of the frame is empty, top ~15% too. Looks unfinished or a count/move bug.
2. **cr-ba feed45**: the photo pair ends at ~70% height, bottom 25% is an empty band (1-item cover has no CTA/caption there either). Photos are uncropped tall slabs; on a 3:4 grid crop they survive.
3. **cr-reel reel916 and status916**: content stops at ~80% (CTA), bottom ~20% empty; 4 time tiles show only a photo change, nothing animating in text. Feature chips (`बिना अंडे / रोज़ ताज़ा / ख़ास बात 3`) are tiny, squeezed under the price pill and almost touching the WhatsApp pill; Hindi chip text looks under the 26 px floor at 1080 (my floor lint did not trip, check by eye). The third chip reads "ख़ास बात 3" (a placeholder with a digit) on a filled sheet.
4. **cr-love status916**: the chat card shows one more bubble than the feed (a bubble touches the card's top edge, "सबको पसंद आई" clipped against the border). Same chat screenshot is repeated for every item (fixture), so 3 items = 3 identical covers; fine for the fixture, but the sheets cannot show real variety.
5. **cr-love 1 item**: 2 pages ("1 / 2" + end card) for one screenshot; end card is a big empty field with a small CTA pill (reads sparse, not broken).
6. **K2 logo glyph** renders as a tofu-like box before "Neel Threads" on every K2 sheet (fake kit logo, probably not a template bug, but check that a real clothes-kit logo does not).
7. **cr-fest**: fine on all kits; price pill + name row is tight to the sub line ("Diwali orders open till Sunday" sits 8 px above the name). Hindi K3 headline is huge but not cut. Status916 1-item has a large gap between the sub line and the CTA.
8. UGLY set limits: my ugly photos are darkened samples with blobs, not real bad phone shots; faces/people-photos are absent. The "rescue" is visible only as the dark photo sitting inside the frame (no auto-brighten/filter visible in the pack; if the factory is meant to rescue ugly photos, nothing rescues them here).
9. Lint (floor / text overlap, via markLog): 0 hits on all sheets. "Outside" hits were my bug (strip marks use whole-strip x) and were dropped.

Not done: owner review page (phone-real), Design DA, anything on feat/*. Pushed once to `design/factory-next4`.
