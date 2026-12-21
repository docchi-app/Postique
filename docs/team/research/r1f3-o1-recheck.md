# Review DA re-check: O1 Offer layouts fix round (feat/r1f3-o1 @ 0000c0e)

Verdict: **PASS**. Round 1: `da/r1f3-o1-review:docs/team/research/r1f3-o1-review.md`.

## Runs (here)
- `npx tsc --noEmit`: clean. `npm run build`: ok.
- `node qa/r1f3-layouts.mjs`: all ok, exit 0 (1612 posts, 0 FAIL; Offer motion exports per count on Post/Status/Reel ok).
- `node qa/creator-check.mjs`: 1344/1344, docs 720/720 (cr-offer, cr-offer-reel916 68/68, min text 26 px).

## BLOCKER (disc covers photos): fixed
- `discAt` (ticketStubSlots.ts) now scans a 16 px grid with every photo box in the cover check (aims <= 16 %), peak ring (D/2+6) x 1.08,
  16 px clear of words/header/foot; steps the disc down (1 .. 0.58) before covering; fallback = least-covering spot.
- Sheets o1-fix/after-*: Reel 3-up rows/stacked, Status 3-up stacked (default), Status 4-up offset, stagger, sbs, grid: disc now sits on
  seams/margins, never over most of a product. Status 3-up stacked and Reel 3-up zigzag get a small disc (step-down), readable.
- Lint (`qa/r1f3-layouts.ts`): disc at peak (ring box x 1.0764) covers <= 25 % of any photo mark; peak inside right limit (906 Reel / 1040).
  **Break test**: COVER_MAX = 1 and cover weight 0 in discAt -> 402 disc failures in 365 of 1612 posts ("covers 41-63 % of a photo"),
  across cr-offer (Status) 2/rows..4/offset, Reel 2/rows, 3/rows, 3/zigzag, 3/stagger, 4/grid, and feed. Not vacuous. Reverted.

## SHOULDs
1. Threshold also on sbs/grid: yes (same check, all layouts).
2. Pulse peak: PEAK 1.08 >= real peak 1.035 x 1.04 = 1.0764 (ticketStubReel.ts:40); grid keeps cx <= L.right - E, so ring <= 906 on Reel;
   Reel bottom 1470. Mark is now the ring box. OK.
3. Punch: `drawSlots` scales only `l.k === 'photo'` layers of slot 0; names/price pills untouched. OK.
4. No number: `loud: !has` on the title. Probe (temp, reverted): big = '' / '0' / '20' on every Offer format x count x layout x 2 frames
   (186 renders): loud exactly 1 each ('' and '0' -> title; '20' -> disc / classic number), 0 lint fails.
5. planSmall/smallItems, small, dy: deleted; tsc clean.
6. Reel 4-up grid top row under kicker: from the after sheet ~40 px design gap (eyeballed, >= 16). OK.

## No regressions
- 1-item classic: before/after sheet pixel diff in the classic column = 0 on Status/Reel (noise 9/765); Post diff is the row below only.
  The title line change (`dy` gone) is a no-op (dy was 0).
- Other templates: newin/restock/prices in creator-check and r1f3-layouts unchanged and passing.
- Disc never touches text: avoid list = every slot text box + price stickers + wordmark/kicker/title/CTA rows, 16 px past the peak ring;
  existing stamp-overlap lint passes on the ring box.

## Look row, Reel, 390 px (o1-fix/after-look-reel-390.png)
- Layout chips (Hero + 2 / Stacked / Zigzag / ...) even padding, active pill clear, row scrolls off the right edge. OK.

## NOTES (not blocking)
- Look preview of a Reel shows the t=0 opening pose: photos only, no number/headline, while picking a layout. Pre-existing Reel behaviour;
  consider previewing the settle pose in the sheet (LATER).
- `memo` in discAt is an unbounded Map keyed by text boxes: grows while the user types (small leak). Cap it (e.g. clear at 200).
- Format row above the sheet (Status / Reel / Post / Safe zone) hard-cuts at ~16 px from the screen edge, not padded to the edge (pre-existing, not O1).
