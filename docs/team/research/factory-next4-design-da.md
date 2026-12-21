# Design DA: factory next 4 (Customer love, Before/after, Product Reel, Festival)

Head `feat/creator-r1-fix3` @ 1f2834f3. Evidence: `design/factory-next4` f5/ (editor, 360+390, en+hi) and f6/ (sheets, K1-K3, UGLY set) + the template docs/jobs at head.
Not rendered by me: I had no live reel playback. I judged motion from the doc `motion`/`changes` blocks + the f6 time tiles (0.4/1.2/2.0/5.5 s). Festival has no editor shots (f5 skips it); a builder must add `fest-{360,390}-{en,hi}-{items,look}`.
Verdict: **Festival and Customer love: a baker would post them after the SHOULD fixes. Before/after: no, it is a wordless photo pair and nowhere near §9.7. Product Reel: a static product card, not the §9.2 beat reel.** Customer love sits closest to what we need.

## BLOCKING
1. **cr-ba has no words and no CTA** (`docs/ba-feed45.json`, `ba-reel916.json`). Only the wordmark and two pills draw. `items.fields` name/price never render, `head:[]` and `tail:[]`, and every part is `loud:false`, so the frame has zero loud things. Fix:
   - Add a shared field `head` (placeholder "30 days later" / "बदलाव देखिए") as Display, fit 84→44, 2 lines, `loud:true`, at y 140 (feed) / 330 (reel).
   - Render the item name + price (Title 72 + price sticker) under the pair: feed y 1190-1290; reel at y 1300 per §9.7.
   - Add a feed `tail` end card like love's ("Book on WhatsApp" + `cta`).
   - Put `cta` at y 1420 on the reel.
2. **cr-ba layout is not a before/after** (§9.7, D-079 "slider sweep"). It shows two tilted portrait prints side by side (cameo ovals in the editor). The feed photos end at ~80% height, leaving an empty band. The reel shows 2 pairs per page in a 1100 px area with ~40% empty below. Fix:
   - **feed45 cover:** one pair split at x 540 with a 4 px Paper divider, both halves cropped to the same box (x72-1008, y 260-1150), labels on Ink pills at y 96 of each half.
   - **feed45 page 2 per item:** full "after" + name/price.
   - **reel916:** set `perPage` to `[1]` only. "Before" fills the frame (x0-1080, y0-1920, under the safe zones). A 4 px Paper line with a **56 px knob** sweeps L→R, starting on the bar-2 downbeat, over ~1.2 s, then holds. Name/price card at y 1300. Loop back to "before".
   - Move `motion.parts.pair.sweep.t` from 0.2 to the beat (now it ends before the first 0.4 s tile, so all four tiles look the same).
   - **Item count:** the reel takes 3 items but `items.max` is 2. Either raise max to 3 and give one item per sweep (`changes` kind `photo`, `per:"item"`), or have the Items panel refuse the 3rd item. Today the 3rd item disappears without a word.
3. **Same house grade on both halves** (§9.7 "Ugly photos"). In the UGLY set, before and after show different exposure/noise, so the "result" reads as noise. Apply the job's grade to both photos of a pair (same filter + the same auto-level from the *after* photo).
4. **cr-reel is a static product card, not the §9.2 beat reel** (`docs/reel-reel916.json`). It is a landscape 888x640 photo in the top third, a 96 px name, 28 px pills, and content ends at ~78% (y ~1480). The only visible change is the photo swap. Fix, without touching the engine:
   - Photo box x 120-960, y 260-1400. Choose the frame by kit (see S3); scallop must not be the default for every job.
   - Name Display 150 (Hindi 135), 2 lines, at y 1220-1400 over a 220 px 30%-Ink bottom shade.
   - Price pill visible from frame 0, with a `pop` at the drop (1.15× → 1).
   - Replace the `benefitPills` row with **one benefit word per bar**, Title 72 / Mukta 600 66, centred at `REELS_CX`, y 1440 (`type` move, one `changes` text entry per word: 1.6/2.0/2.4 already exist, so just draw them big and one at a time).
   - Alternate beats reframe the same photo to 1.35×.
   - CTA at y 1420 on the end beat; nothing below y 1482. The left-aligned stack with a centred CTA now looks misaligned: pick one alignment (left at 72).
5. **Editor controls clip at 360x640** (D-070 MUST; f5 `love/pair/reel-360-hi-items.jpg`). The item captions (`आइटम 1`, `फ़ोटो जोड़ें`) are cut by the bottom tab bar. Fix: reserve tab-bar height + 8 px in the Items panel scroll padding (or make the half detent's content end above the tab bar).
6. **"Hide name line" (love) at half detent shows only a bare toggle next to `?`, with no label** (f5 love-360). An unlabelled privacy switch fails the "copy names what it does" rule. Fix: put it as a labelled row ("Hide name line" / "नाम वाली लाइन छिपाएँ") directly under the header, inside the half detent. Or, per card, put it on the thumbnail long-press sheet. Never a header icon.

## SHOULD
1. **cr-love status916: the top bubble touches the card edge** (f6 cr-love-k*, "सबको पसंद आई" clipped). The status card is taller than the feed card, so the auto-crop shows an extra bubble cut at the top. Fix: the chat crop snaps to whole bubbles (drop any bubble with <100% inside) + 24 px inner padding top/bottom.
2. **cr-love does not match §9.5 / D-079.**
   - Header is generic Display 84 "Kind words". Brief: Hand 56 (Kalam 52) "Kind words from {city} ♡" + a 240 px accent quote mark top-left. Add both; the quote mark is the one loud thing.
   - Motion is `cards: drop` (the shared bounce D-079 rejected). The love signature is **the quote types out**. Type the first bubble's text, or the `head`, over 0.8 s, then cards settle.
   - End card is sparse (big empty field): add the wordmark/logo at 96 px and move `ot` + `cta` up to the optical centre (feed y 420/760).
3. **Frame variety (D-065).** Reel defaults to `scallop` and B/A shows cameo ovals. Love/fest are ok (print/tag). In `jobs/reel.json` `signature`, set the frame per kit vertical: food → `print`, clothes → `bleed`, beauty → `cameo`. Keep the arch-like shapes (scallop/cameo/circle) as options, not defaults, so a 3-job profile grid shows ≥2 shapes.
4. **cr-reel benefit pills are 28 px label in 56 px pills, 16 px above the CTA** (`plugins/reelWords.ts:20`). They pass the 26 px floor, but the Hindi in them can't be read at reel speed. If B4 is deferred, at least set the pill h to 72, the font to 36 (hi 38), and leave a 24 px gap above `cta` (move `cta` to y 1430).
5. **The Festival order line is the sales line, but it draws at label 26-32** (`plugins/festival.ts` festOrder, `max:32`). Brief: Body 38. Set `role:'body', max:38, min:30`, box h 56. `dropLong:true` silently drops a long Hindi line: wrap to 2 lines instead. Status916 1-item: the gap between the order line and the CTA is ~190 px; move `cta` to y 1480 when `items:1`, or the order line to y 1400.
6. **The Festival signature move is invisible.** `festMotif` is a 240x190 corner diya, and "draws" happens in a thumbnail-sized box. D-079 says "garland draws". Run the motif line along the top of the photo frame (full width, 2 px accent) and draw it over 1.2 s, or make the motif box ≥ 600 px wide.
7. **Status docs have no beat plan.** `reel-status916.json` has `changes` but `duration:null`, and `love-status916`/`fest-feed45` have none. Either set `duration: 8` + the beat block from the reel doc, or delete `changes` from still docs so nobody thinks they play. Same for `love-status916` (it should have the type-out from S2 at 8 s).
8. **Tab order differs per job.** Love/B/A: Items · Words · Look · Music. Reel: Items · Music · Look · Words (f5). Use one order on all jobs; Music can be last and greyed for stills.
9. **Look sheet at half detent has a large empty band under the single S/M/L row** (f5 reel-390-en-look) and "Colours" sits ~4 px from the right edge. Fit the detent to its content, and give the chip scroller 16 px end padding with a peek. Check that the D-079 "Motion" chip is reachable in that scroller at 360.
10. **Perf** (f6 AC-N8): ba feed45 ~9 ms, reel status916 ~7 ms. The number is noisy, but ba draws 2 graded photos per pair each frame. Cache the graded/framed photo raster per item (key: photo id + look) and blit it. B2's split layout halves the photo area anyway. Re-measure after B1/B2.
11. **Product Reel "Several products": confirm the name/price follow the photo.** The reel body binds `name`/`price` with `item:0`. The f6 fixture gave reel items no per-item names (`f6-sheet.ts:85`), so the sheet can't show it. If Several = up to 5 products in one reel (D-094), item 2's photo must not carry item 1's name and price. Bind by the current photo's item, or switch the text with the `photo` change, and add a sheet row with 3 named items.

## LATER
1. **K2 logo tofu.** It comes from the fake kit's logo glyph. Confirm the wordmark falls back to an initial disc when the logo font lacks the glyph, so a real kit never shows a box.
2. **Placeholder "ख़ास बात 3"** on the reel sheet is the f6 tool filling an empty `w3` with its label (`benefitPills` skips empty words). Not a product bug. Still, give `w3` a placeholder ("1 kg ₹1,200" / "1 किलो ₹1,200") and a sample, so the docs, sheet and Day-1 all show real words.
3. Add `day1` to `jobs/reel.json` and `jobs/fest.json`. Today an empty Day-1 draft of both shows only the wordmark + photo. Reel: the kit's best product name, no price. Fest: the greeting from the next festival in `festivals.ts` by name only (D-093: never a date).
4. **Love: one screenshot = 2 pages.** That's fine. Consider letting the end card be skipped for 1 item on status (a single status with the CTA under the chat).
5. **The UGLY set has no real phone shots or faces**, and nothing "rescues" a dark photo (f6 note 8). Before the owner review page, add 3 real bad phone photos and confirm the Ink/auto-level rescue in the editor.
6. Real B/A pairs (D-094) are still open. The B/A owner review must wait for them: the fixture pairs are different subjects, so the sheet can't judge the sweep.

## Order for the builder
B1 + B2 + B3 (one B/A pass) → B4 (reel) → B5/B6 (editor) → S1-S6 → re-shoot f6 for ba/reel + add fest f5 → owner review page.
