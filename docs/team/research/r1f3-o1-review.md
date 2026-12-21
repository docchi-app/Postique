# Review DA: O1 Offer layouts (feat/r1f3-o1 @ 4d47090 vs feat/creator-r1-fix3 @ f12bee3)

Scope: diff (15 files), sheets on design/r1f3-shots (r1f3-offer-*.png), and 3 real Reel exports I made
(qa/motion.ts `encode` with keepFirst; 3-up rows, 4-up grid, 2-up sbs, level bold), frames pulled every 0.5 s.

Suites (run once here): `node qa/r1f3-layouts.mjs`: all ok, exit 0 (1612 posts; Offer motion exports per count on Post/Status/Reel).
`node qa/creator-check.mjs`: 1344/1344 pass (cr-offer 432/432, long names 36/36, min text 26 px).

## BLOCKING
1. **The number disc hides the first product.** `src/templates/plugins/ticketStubSlots.ts:56-77` (`discAt`) starts on the hero photo's
   top-right corner and only slides left/down; the avoid list (:59-66) holds words, pills and rows, never photos. When the name sits right
   of the photo (rows/stacked), every slide to the right is blocked by text, so the disc lands on the photo.
   - Reel 3-up **rows**: in the export the disc covers the whole "Fudge brownies" photo for the full 12 s (first product never seen).
   - Status 3-up **Stacked = the default for 3 on Status**: disc covers ~70% of photo 1 (sheet r1f3-offer-status916-layouts.png).
   - Status 4-up **Offset grid**: disc covers almost all of circle 1. Stagger (Status, Reel): ~2/3 of photo 1.
   - 2-up sbs / 4-up grid: straddles both top photos, ~40-50% of each (borderline, see SHOULD 1).
   The lint passes because a stamp "may sit on photos" (`qa/r1f3-layouts.ts`, stamp block): nothing measures photo coverage.
   Fix: in `discAt` reject candidates that cover more than ~25% of any slot photo's area; try more anchors before that
   (hero top-LEFT corner, the gap between slots, beside the wordmark/kicker band on story formats, the free band under the CTA on the Reel
   is off-limits only for the rail); fallback = smaller disc (S size) before covering a photo. Add a coverage check to r1f3-layouts.

## SHOULD
1. Coverage threshold also for 2-up sbs and 4-up grid (disc sits on the seam and eats half of two products). Same fix as above.
2. Disc pulse vs its clearance: `numberDisc` (ticketStubSlots.ts:95-99) scales the ring (r = D/2+6) by `pulse`, up to ~1.076 in the first 0.5 s
   (`ticketStubReel.ts:40`). Ring then reaches ~2 px past the 16 px clear box (:71) and past the Reel's 906 right limit; the lint checks the
   un-pulsed D box (addMark :106) without the 6 px ring. Small, but either budget M for max pulse + ring or mark the ring box.
3. Beat punch scales the whole hero slot, words included: `drawSlots` (ticketStubSlots.ts:38-49) wraps `drawSlotLayers` for slot 0, so the
   name and price pill of item 1 grow 3.5% on every beat and move away from the photo centre (text "breathes", can creep toward the disc /
   neighbour). Punch the photo layer only.
4. No number = no loud thing: `if (has) numberDisc(...)` (ticketStub.ts:73) with `loud: false` on the items layer (offer-*.json) leaves a
   layout page with zero loud marks when the big number is empty or 0. Fall back to `loud: 'price'` or keep the disc with the kicker word.
5. Dead code: `planSmall/smallItems` (ticketStub.ts:14,79,99), `small` (:42) and `dy` (:66) are unreachable now (lay is null only for 0 items
   or 1 item on hero). Delete as the handoff says.
6. Reel top row sits tight under the kicker on 4-up grid (scallop top ~6 px under the kicker line at export scale). Check ≥ 16 px.

## OK
- 1-item classic ticket unchanged: `slotMode` returns null for 1 item on `hero` (ticketStubSlots.ts:28); `Lo`, `poseOf` args, breakout,
  photo cycling, kicker join all take the old path. Sheets match the old look.
- Other templates: `noFullOf` now returns a list; every caller (draw.ts:142,188,316; ringStamp.ts:71; look.tsx:216-217) passes it through
  `layoutsFor/pickLayout`, which accept `boolean | string[]`; New in / Restock skip = ['full'] as before. festive.ts's `layoutsFor` is its own.
  creator-check unchanged for newin/restock/prices.
- Skip flags sensible: Post 4:herostrip/4:offset, Status 3:zigzag/4:zigzag, Reel 4:herostrip/4:offset/4:zigzag, full everywhere.
  Note the json for Post also skips `4:offset` (handoff text lists only herostrip).
- Hindi long names: covered by creator-check (36/36) and r1f3-layouts (LONG_NAME hi on item 1); 26 px floor holds; "छूट" in the disc.
- Old drafts: an Offer draft with no `layout` opens on the defaults; a stored pick that is now skipped falls back via `pickLayout`.
  Visible change: an old 2-4 item Offer draft reopens as sbs/rows/grid instead of hero + small thumbs (intended, owner should know).
- Reel layout row: `reelN` (look.tsx:211) counts items with a real photo or words, the same filter as `compile.ts:65-72`, so the row
  and the drawn page agree.
- Not checked: the Look row at 390 px on a Reel (no UI shot taken; budget). Disc pulse eyeballed only at 2 fps (no visible jump).
