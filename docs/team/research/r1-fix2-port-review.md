# R1 fix-2 S2 port review (Design DA, D-069 gate)
Sheets: `mockups/r1-fix2/s2a-diff/` (@3c4bc44), `s2b-diff/` (@cbef9c8), branch design/r1f2-shots. Ref: D-A4 mockups (left panel of each sheet), spec S2.4, r1-fix2-da.md §PORT.
Gate: 1 item = near-parity with D-A4 (not pixels); 3 items = designed, not crammed. Sample copy differences (kit words) ignored unless the data is wrong.
Verdicts: **OK** · **fix** (concrete, before owner shots) · **BLOCKING** (must fix before owner shots).

## Summary
| Template | 1 item | 3 items | Old .ts may be deleted? |
|---|---|---|---|
| Restock | OK after R1 | BLOCKING (stamp collisions) | **Yes**, once R1 (name 600) lands. 3-item issues are engine/plugin work, not parity. |
| New in | fix + BLOCKING (k2 How-to data) | fix | **No**: N1 (wrong How-to copy) and N2 (recap row lost) first. |
| Offer | OK (1 fix) | fix | **Yes**. O1 can follow. |
| Price list | BLOCKING (paging, orphan header, default band) | n/a (rows) | **No**: P1–P4 first. |

## Restock
| Kit × format | 1 item | 3 items |
|---|---|---|
| K1 feed45 | OK (R1) | fix (R3, R4, R5) |
| K1 status916 | OK (R1) | fix (R3, R5, R6) |
| K2 feed45 | OK (R1, R2) | **BLOCKING** (R3: "3 LEFT" spills out of the inner circle into the ring text) |
| K2 status916 | OK (R1) | **BLOCKING** (R3 same) |
| K3 feed45 | OK (R1, R7) | **BLOCKING** (R3: "सिर्फ़ 3 बचे" runs over the ring; matras collide) |
| K3 status916 | OK (R1, R7) | **BLOCKING** (R3 same) |
- R1 (known) Item name not 600: "Fudge Brownies", "Indigo Bandhani Dupatta", "दिसंबर की दुल्हन बुकिंग" render regular. drawWord must honour weight. Price pill digits also look a step lighter than D-A4: check the pill uses 600.
- R2 K2 polaroid tilts the other way from D-A4 and sits ~6 px higher. Use the mockup's sign/angle. Minor.
- R3 The stamp shrinks at 3 items (~0.6×) but keeps the 1-item text: ring words lose their spaces ("BACKINSTOCK·PUNE") and the centre word overflows. Fix: the stamp keeps a min diameter (≥ 1-item size × 0.8) or, below it, drops the ring text to one repeat ("BACK IN STOCK ·") and fits the centre word inside the inner circle (fitText, max = inner Ø − 2×pad). Lint: centre word ⊂ inner circle; ring glyph advance ≥ 1.0× normal.
- R4 Feed 3 items: three 1:2.4 portrait slivers crop the products (cake knife, cookie bowl lost); ~90 px dead band under the headline; the stamp sits on top of photo 3's corner. Fix: 3-up tiles at ≤ 1:1.6 (shorter tiles, headline moves up), stamp anchored to the frame's top-right corner, not to an item.
- R5 3 items lose the photo-led look (flat ground, no hero); the headline is last and reads like a footnote. Fix: headline above the items (or on the ground between brand and items) at the 1-item size; items below.
- R6 Status 3 items: item photos indent to x≈57 vs the 46 margin of brand/headline; right column ~50 % empty; stamp floats with no relation to the list. Fix: photos on the left margin; stamp overlapping item 1's photo corner (as 1-item); 24 px min gap headline ↔ last photo (now ~20).
- R7 K3 ring text ends in a broken partial repeat ("• फिरसे…"). Lay out whole repeats only and spread the remainder as tracking. D-A4 has the same, so not a regression; fix while there.
- Devanagari at 1 item: OK (no clipping, matras clear).

## New in
| Kit × format | 1 item | 3 items |
|---|---|---|
| K1 feed45 s1 | fix (N3, N4) | fix (N3, N5, N6) |
| K1 feed45 s5 (How to order) | fix (N2) | fix (N2) |
| K1 status916 | fix (N4) | fix (N6, N8) |
| K2 feed45 s1 | fix (N4, N7) | fix (N5: no "new in" signal at all) |
| K2 feed45 s5 | **BLOCKING** (N1) | **BLOCKING** (N1) |
| K2 status916 | fix (N4, N7) | fix (N6) |
| K3 feed45 s1 | fix (N3, N9) | fix (N3, N5, N10) |
| K3 feed45 s5 | fix (N2) | fix (N2) |
| K3 status916 | OK | fix (N10, N11) |
- N1 **Wrong data**: K2 (Neel Threads, Jaipur) How-to shows the bakery's steps ("Advance sirf custom cakes pe", "Pune mein delivery · Kothrud, Baner…"). Only the phone is K2's. Fake/wrong data on screen (qa.md). The steps must come from the kit, or neutral per-job defaults (no city, no product words).
- N2 How-to slide lost the item recap row (thumb + name + price, bottom-left) of D-A4. Restore it (at 3 items: first item, or "+2 more").
- N3 Kicker now appends every kit segment ("NEW IN · DECEMBER · CHRISTMAS SPECIAL", "नया डिज़ाइन · दिसंबर की दुल्हन बुकिंग खुली") and runs to ~12 px from the brand name. Fix: max 2 segments, or measure and drop segments until gap ≥ 24 px.
- N4 Hero photo frame is now margin-to-margin (D-A4 is inset ~40 px each side): bigger, tighter crop (K1 loses the knife; top scallops touch the cake). Use D-A4's frame width.
- N5 3 items have no loud element (the 1-item headline = product name disappears) and K2 loses the "new in" caption. Fix: a title ("New in · December" / kicker at headline size) above the trio; keep the polaroid caption "new in ✦" on tile 1 for K2.
- N6 Scallop at tile size: dark photos turn the scallop edge into black beads (K1 brownies, cookies). Scale the scallop period with the tile, or use the mat colour inside the scallop at < 300 px.
- N7 K2 polaroid caption: "new in · december · christmas special" left + "december" right = duplicated word, long. D-A4: "new in ✦" left, one kicker segment right.
- N8 Status 3 items: photos indent to x≈57 vs 46 margin (as R6).
- N9 K3 feed title wraps "राजस्थानी दुल्हन / मेहंदी" (orphan word) and is a size smaller than D-A4. Use D-A4's size and balance the break (2 words / 1 → 1 / 2).
- N10 K3 round frame becomes ellipses at 3 items (tall in feed, wide in status). The roundel is a circle: keep 1:1 and size by the smaller side.
- N11 K3 kit item names are Latin ("Bridal Mehendi", "Arabic Hands") on a Hindi kit, in the Latin serif. Kit data should be Hindi; and shoot one Devanagari item-name sheet to prove the item-name role falls back to the Devanagari face (not covered by any sheet).
- The "1 / 2" counter on feed is new and fine (carousel).

## Offer (ticketStub; Reel = beatOffer)
| Kit × format | 1 item | 3 items |
|---|---|---|
| K1 feed45 / status916 | OK (O1) | fix (O2, O3) |
| K2 feed45 / status916 | OK (O1) | fix (O2, O3, O4) |
| K3 feed45 / status916 | OK (O1) | fix (O2, O3) |
| Reel K1 | — | fix (O5, O6, O7) |
| Reel K2 | — | fix (O6, O7) |
| Reel K3 | — | fix (O5, O6, O7) |
- O1 Frame rule is the deep accent at full opacity; D-A4 is a pale tint hairline. Use accent at ~35 % (or the mockup tint).
- O2 Small items are ~45 pt circles on a phone: products unreadable, no name/price, they read as decoration. Fix: ≥ 2× size (≈ 240 px at 1080), with name + price under each; or 3 small items in a row under the hero at ≥ 1/4 width.
- O3 Hero shrinks to ~60 % and the frame gets ~15 % dead space between items and body copy. Give the space to O2, keep hero ≥ 80 % of the 1-item size.
- O4 K2 small items are double-ring circles while the hero is a ticket: mixed shapes. Use the ticket-corner rounded rect.
- O5 Photo beats (1.9–7.9 s): white "20%" sits on light photo areas (K1 cake top, K3 palm): contrast fails. Add a scrim (≥ 40 % ground behind the number) or put the number on the ground band.
- O6 End card (8.4–8.8 s hold): the card's top edge cuts through the hero photo, which stays half visible above it. Either the card covers from above the hero or the content behind fades out during the rise.
- O7 End card: content in the top ~30 %, the lower ~60 % is empty accent. Centre the stack in the visible card (above the Reel caption zone).
- Loop: last frame = frame 0 ✓ on all 3 kits. Devanagari OK.

## Price list (menuRows)
| Kit × format | Default (D-A4 list) | 3 rows | many rows |
|---|---|---|---|
| K1 feed45 | **BLOCKING** (P1, P2, P3) | fix (P5) | **BLOCKING** (P2, P3, P4) |
| K1 status916 | **BLOCKING** (P1, P2, P3) | fix (P5) | **BLOCKING** (P2, P3, P4, P6) |
| K2 feed45 | OK | fix (P5) | OK (8 fit one frame) |
| K2 status916 | not reviewed in detail; same rules apply | | |
| K3 feed45 | fix (P2: 7 rows split 6 + 1) | fix (P5) | fix (P2, P4) |
| K3 status916 | fix (P1, P2, P6) | fix (P5) | fix (P2, P6) |
- P1 Photo band is on by default where D-A4 has none (K1 both formats, K3 status). It eats ~30 % height and pushes a 1-frame menu to 2 frames. Default band = per kit/format as D-A4 (or off when rows > what fits).
- P2 Paging counts 8 entries (section headers included) instead of measuring: K1's D-A4 menu (13 rows, 1 frame) becomes 2 frames; K3's 7 rows split 6 + 1 (a frame with one row). Fix: page by measured height; headers don't count; balance frames (no frame < 3 rows).
- P3 **Orphan header**: K1 frame 2/2 ends with "— TEA LOAVES" and no rows under it. Never end a frame on a header (keep-with-next); drop a section with 0 rows.
- P4 Row type size changes between frames of one post (K1 status frame 1 rows ~0.75× frame 2; K3 status Devanagari rows down to ~28 px, at the 26 px floor and hard to read with matras). One size per post, set by the densest frame, floor 30 px for Devanagari.
- P5 "3 rows" shows 2 rows (the header counts as a row). Label/count items as rows only.
- P6 Kit footnote is replaced by the city ("Sab kuch eggless bhi milta hai", "Hand-tied and block-printed in Jaipur", "घर पर सेवा, पूरे लखनऊ में" → "Pune"/"Jaipur"/"लखनऊ"). Use the kit's note line.
- ₹ sits ~2 px above the digit cap height in K1/K2 rows (D-A4 is on the baseline). Align.
- D-A4 K1 brand stack (mark above, name centred, larger) became an inline mark + name. Acceptable with the band on; with the band off use the stack.

## Re-check (S2c, sheets `s2c-diff/` @0f75650, code feat/r1f2-s2c @534d896)
Fixed = meets the first review's ask. "Not claimed" = not in the S2c fix list (handoff s2c.md); still open, not blocking.

### Summary
| Template | Old BLOCKING | Old .ts may be deleted? |
|---|---|---|
| Restock | R3 fixed | **Yes** (R1 fixed) |
| New in | N1 fixed | **Yes** (N1, N2 fixed; N12 can follow) |
| Offer | none | **Yes** |
| Price list | P1–P4 fixed | **Yes** (P1b, P7 can follow; P6 known skip) |

### Restock
- R1 fixed: item names 600 (Latin and Devanagari), pill digits match D-A4.
- R2 not fixed (not claimed): K2 polaroid still tilts the other way. Minor.
- R3 **fixed**: centre word sits inside the inner circle on all kits ("3 LEFT", "सिर्फ़ 3 बचे" on 2 lines), ring words keep spaces.
- R4 not fixed (not claimed): feed 3-up still ~1:2.4 slivers; stamp still sits on item 3, not the frame corner.
- R5 not fixed (not claimed): headline still last, flat ground.
- R6 partly: status photos now on the margin; stamp still floats above the list.
- R7 not fixed (not claimed): K3 ring still ends in a partial repeat ("• फिर से…").
- hi3items: Devanagari item names fall back to the Devanagari face at 600, no clipping, matras clear. OK.

### New in
- N1 **fixed**: K2 How-to is K2's own (WhatsApp us / UPI or bank transfer / Delivery), no bakery or Pune words.
- N2 fixed: recap row back; 3 items = first item + "+2 more" / "+2 और".
- N12 **new, fix**: recap thumb is ~0.4× D-A4 (≈40 vs ≈95 px on the sheet), name a step smaller, row sits high in the bottom band. Use D-A4's thumb size + item-frame shape.
- N3 fixed: max 2 segments; gap to brand ≥ 24 px. (K3's 2nd segment "दिसंबर की दुल्हन बुकिंग खुली" is long but fits.)
- N4 fixed: hero inset as D-A4; K1 knife back.
- N5, N6, N10 not fixed (not claimed): 3 items still no loud title, K2 no "new in" signal; scallop beads on dark tiles (cookies); K3 roundels still ellipses (feed and status).
- N7 not fixed (not claimed): K2 caption "new in · december · christmas special" + "december".
- N8 fixed (photos on the margin, within ~4 px).
- N9 not fixed (not claimed): K3 title still breaks "राजस्थानी दुल्हन / मेहंदी", a size below D-A4. Feed titles a step smaller than D-A4 on all kits.
- N11 Devanagari fallback proven (hi3items). Kit K3 item names still Latin: kit data, not template.
- K3 How-to title is now "ऑर्डर कैसे करें" (D-A4: "बुकिंग कैसे करें"): per-job default; a booking kit should say बुकिंग. Copy note.

### Offer
- O1 fixed: frame is a pale tint hairline.
- O2 **partly**: names + prices now under the small items, but items are ≈130 px at 1080 (ask ≈240) and Devanagari names ≈18 px: unreadable on a phone. Still fix.
- O3 fixed: hero ≈ 80 % of the 1-item size, dead space gone.
- O4 fixed: K2 small items are rounded rects.
- O9 **new, fix**: small items overlap the hero's bottom edge: K2 covers the ticket stub ("TILL SUNDAY" band lost at 3 items); Reel 3 items: the circles are half hidden behind the photo. Place them below the hero with ≥ 16 px gap.
- O5 fixed: scrim behind the number (K3 palm, K1 cake top) reads.
- O6 fixed: content behind fades out; no half photo above the card.
- O7 fixed: stack sits in the visible card above the caption zone.
- O8 **new, minor**: at the 8.6 s hold the card fills only the lower ~55 %; the top ~45 % is plain ground. Raise the card to ~70 % or carry the % on the ground above. Not blocking.

### Price list
- P1 fixed for K1 (band off) but **P1b new, fix**: the default is now off everywhere (size S), so K2/K3 feed lose the band D-A4 has. Default per kit/format as D-A4.
- P2 fixed: paging by measured height; K1 15 rows and K3 9 rows fit 1 frame; no 1-row frame.
- P3 fixed: no orphan header seen.
- P4 fixed: one size per post; K3 Devanagari rows large and clear.
- P5 fixed: "3 rows" shows 3 rows + header.
- P6 known skip (no kit note field): city stays.
- P7 **new, fix**: K1 status 15 rows are squeezed into 1 frame at ≈0.6× D-A4's row size (D-A4 pages 2 frames). Page before row text drops below ~36 px (Latin) / 40 px (Devanagari) at 1080.
- ₹ baseline: now aligned. OK.
- Sparse posts (3–4 rows) leave the lower ~50 % empty; acceptable, could centre.

### Not visual, for lead
- Editor.tsx:428 does not pass `text` to inputPages (handoff item 2): the Editor preview may page differently from export until S3 fixes it.
