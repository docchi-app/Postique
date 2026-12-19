# Design DA, round 2 (templates D-A3 + screens D-B2)

Reviewed: design/business-templates @ 2c18035 (`docs/team/mockups/business/templates/`) and design/creator-screens @ 2142927 (`docs/team/mockups/business/screens2/`).
I looked at every grid, options sheet, board and the key screens, and pulled 1 fps frames from all 4 webm. Findings only, no fixes.
Paths below are relative to those two folders (T = templates, S = screens2).

## Owner feedback: is it answered?
| Owner point | Verdict |
|---|---|
| The arch made every shop look the same (Festival too) | **Yes** for the new renders: T `grid/profile-grids-3-shops.jpg` reads as a bakery, a boutique and a bridal studio before you read a word. **No** for the stale files still in the set (MUST 1). |
| Offer photo too small → size presets | Yes. M is bigger, and S/M/L exist. But L breaks (MUST 2). |
| Controlled colour and frame options | Yes: the sheet has 4 rows and no sliders. Some options are near-duplicates or do nothing (SHOULD 3, 4). |
| Low effort, high output; asking for info isn't tiresome | Yes. 7 taps to the aha, the number is asked once inside Share, and Share → Postique is 4 taps. |
| Don't corner Personal; Personal and Creator never mixed | Mostly. No twins, no Creator templates on Personal. Watch the shared door (SHOULD 11) and the first-run card (SHOULD 12). |
| No text zoom | Yes. S board 5: the card stays at normal scale, and the input uses the post's own font and line breaks. |

## MUST (6)
1. **Stale round-1 arch art is still in the owner set.** Owner rejected the arch, so the owner must not see it again.
   - These files are still round 1:
     - T `ugly/rescue-*.jpg` (all 7) and `ugly/ugly-contact-sheet.jpg`. For example, `rescue-newin-k2.jpg` still says "Arch on a tinted mat". The index claims `ugly/` was re-rendered; only `*-ugly.jpg` were.
     - T `phone/*.jpg` (all 10). These also invent engagement: "214 likes", "View all 18 comments".
     - T `reels/product-reel-c1-collab.webm`, plus its contact sheet and `keys-…`
     - T `reels/before-after-k3.webm`
   - T `index.md` still describes the arch: "The eight templates", lines 140–206 ("arch cover", "the arch opens…", "Ugly photos switch to the arch").
   - **Fix:** re-render these files with the frame family. Or move them to `_stale/`, leave them off the owner page, and rewrite the per-template text in index.md.
2. **Offer size L: the number crashes into the kicker.** At L, "15%" sits on top of "THIS WEEKEND · TILL SUNDAY, 21 DEC".
   - Where: T `options/offer-options.jpg` (Size L, and Reel cut size L); S `22-look-offer-l.png` will show the same at full size.
   - The checker says PASS because `check.js` tests size, safe zone and loudness, not whether text overlaps text.
   - **Fix:** at L, drop the kicker under the number or shrink the number. Add a text-box overlap test (every text box against every other, plus the number against the photo) to `check.js`, then rerun all 2,880 combinations.
3. **Typing letter by letter shows half-words.** In T `reels/product-reel-k1.webm` (~1.5 s), the frame reads **"Egg"** before "Eggless". An eggless bakery's Reel says "Egg" on a beat, and a paused frame or screenshot keeps it.
   - The C1 Reel does the same: "Tied by h", "Soft m", "C".
   - **Fix:** fade whole words in, as Hindi already does, or step word by word. A held frame never shows part of a word. Rerun the keys and contact sheets.
4. **The app invents shop claims on day 1.** The board says "0 invented prices, numbers or offers on screen", but the posts make claims the shop never gave:
   - Festival card: "Christmas orders open now" (S `05-k1-aha.png`, `11`)
   - Product Reel default: "Baked fresh, every day" (S `05`)
   - The next day, the Today caption the baker shares: "Christmas orders open now. Order on WhatsApp…" (S board 2, panel 5)
   - This commits a shop to orders it never offered.
   - **Fix:**
     - Festival defaults to the greeting only ("Merry Christmas from Gulmohar Bakes"). The order line appears after one tap: "Taking orders? till __".
     - Reel benefit words stay empty, or come from the shop's kind or price list, until the shop types them.
5. **The brand-deal label is too small and touches the frame.** "FREE GIFT · @NEEL.THREADS" is about 26 px at 1080 wide, about 9 px on a 390 px phone. That is the same size as the "NEW IN MY WARDROBE" kicker.
   - It also sits across the top edge of the photo.
   - Where: S `35-c1-look-free-gift.png`, `36`; T `collab/newin-c1-*.jpg`.
   - ASCI wants the disclosure upfront and prominent.
   - **Fix:**
     - Make the label at least 36–40 px at 1080, as a high-contrast pill clear of the frame (≥24 px gap).
     - Show it on every slide and for the whole Reel. The C1 Reel is stale anyway (MUST 1).
     - Check the "Paid partnership" label at the same size.
6. **A normal Indian product name fails.** "Eggless Dark Chocolate Truffle Cake" is shown as **Too long · 8 over** in red (S `30-words-too-long.png`). "Eggless …" is the default naming for a Pune baker, so she hits a red error on her first edit.
   - The amber "Smaller text" state is listed but not drawn.
   - **Fix:** draw it. New in / Reel / Restock names fit at least 40 characters by stepping the size down and using a third line before the meter goes red. Show this case on the board.

## SHOULD
1. **Customer love chat cards look like fabricated WhatsApp screenshots.** They have invented timestamps (8:12 pm…) and blue ticks, around 26 px text, and an empty bottom third (T `options/love-options.jpg`).
   - Either crop a screenshot the shop pastes, or use the quote card. Never add times or ticks the user didn't give.
   - "18 orders this week" / "9 parcels" / "इस हफ़्ते 14 बुकिंग" must be typed by the user and hidden when empty. The app has no order data, and a default count reads as fake.
2. **The Before/after K3 pair is one photo, recoloured.** T `CREDITS.md` admits it, but the post looks real. Stamp it "MOCK pair" on the owner page, and get a real pair before the pilot.
3. **Colour swatches look nearly identical.**
   - On K1, tint, paper, stone and blush are four near-identical pinks and creams (T `options/offer-options.jpg`, `newin-options.jpg`).
   - On K2, deep and Bold are both dark blue (`restock-`, `prices-options.jpg`).
   - Set a minimum visible difference between swatches, or show 4 swatches: light, paper, deep and Bold brand.
4. **Some options silently do nothing.** "bleed > auto print" (Restock K2) and "garland > auto roundel" (Festival K2): tapping the chip changes nothing.
   - Show the chip greyed, with "Needs a sharper photo", or hide it.
5. **Size steps are hard to see, and L makes the price list worse.**
   - S/M/L on New in, Restock and Festival differ by a few percent (T options sheets).
   - On Price list, L shrinks the rows.
   - Make the steps clearly different. For Price list, replace S/M/L with "Photo band: none / small / big", where rows never shrink below M.
6. **Price list K1:** 12 rows at 26 px are about 9 px on a phone feed.
   - Split them over 2 slides, at 6 rows each and at least 34 px, like the Status version's "1/2".
   - At S with no band, there is also an empty band at the bottom (T `prices-options.jpg` Size S).
7. **The grids repeat posts.**
   - K1 shows the 15% Offer twice (row 1 col 3, row 3 col 3) and the truffle cake three times.
   - K2 uses the same indigo bandhani photo four times.
   - Swap in Love, Before/after or a second photo, so each grid looks like a month of posts.
8. **Look board (S board 4): the arrows imply a sequence, but each screen resets.**
   - After "Ticket", the next screen is back to Scallop / M / tint.
   - Tap 4 is on deep, but screen 4 still shows tint selected.
   - Either keep the state through the sequence, or drop the arrows and call the panels variants.
9. **Some taps drawn don't match the taps claimed.**
   - S board 7: marker 1 sits on the "Ek Dor" Reel tile, not on "Pick photos" (`src/taps.json` 39 → 202,478).
   - S board 8: the picker selects 3 items but only 1 pick + Add are drawn.
   - Boards 1, 2, 3 and 6 match.
10. **The bottom nav is see-through.** "Product Reel / On the beat" and "Status + post" are readable through Templates/Music (S `05-k1-aha.png`, `01`–`03`, `11`, `15`).
    - This breaks the qa.md rule "content never readable behind" sticky bars. Make the nav opaque, or blurred with a divider.
11. **Share → Postique for a Creator user offers only Creator templates.** A baker sharing a holiday photo is cornered.
    - Add one quiet row, "For me: Photo dump · Trip", that opens the Personal side. Templates still stay on their own side.
12. **The first-run card replaces the song card on Personal Home too** (S `01`).
    - Tapping "Personal" must restore today's Home at once and never ask again.
    - The Personal Today card (S `39`/`40`) is an addition. Show it to the owner as an option, not as "untouched".
    - EN copy "The picker opens on this week's photos" overpromises: the Photo Picker can't filter by date. Match the Hindi: "This week's photos come first".
13. **Brand deal data appears from nowhere.**
    - "code RIYA10", "till 31 Dec" and "10% off" are in the post and caption, but no screen asks for them.
    - Riya's "your look" uses Neel Threads' indigo, where it should use her own colour from her photos.
    - Add the one-line ask ("Discount code? (optional)"), and use her own colour.
14. **Status layouts are top-heavy.** Restock and Offer Status leave the bottom 30–35% empty (T `restock-options.jpg`). Status has no app chrome there, so lower the block or let the photo grow.
15. **Hindi nits:**
    - The K3 Reel CTA says "व्हाट्सऐप पर ऑर्डर करें". For a service it should be "बुक करें", as the other K3 posts say.
    - "नई डिज़ाइन" → "नया डिज़ाइन".
    - S `40-personal-home-today-card-hi.png`: the next heading is cut by the nav, so only the tops of its letters show (it reads as garbage).
16. **Small polish:**
    - S board 3, Personal door: "Creator 13" vs 21 everywhere else.
    - T `fest-options.jpg`: the label "Frame: garland > auto roundel" runs into the next label.
    - On the aha screen, "Change" is a small text link under 44 px; pad its tap area.
    - At 360×640 the card is 92 px wide. The words screen still works (the input carries the reading), but tapping the card could peek it larger.

## Keep
- **Frame families:** K1 scallop + bleed, K2 print / ticket / stamp + postmark, K3 cameo / deckle / rangoli roundel. K3 is the strongest, and K2's Sankranti stamp and K1's gift tag are lovely and not gimmicky.
- **Look sheet:** Style · Photo size · Frame · Colours. 4 rows, 1 tap per change, no free resize, choices remembered per template per shop.
- **Asking for info:** a name and 3 photos to reach the aha. The number is asked inside Share, where the Status re-renders with it ("Not now" waits 7 days). Two WhatsApps = two buttons.
- **Share → Postique:** 4 taps. Posts say "Fresh today" until the shop picks an item from its own price list (+1).
- **Words:** no zoom. The input uses the post's font, shows "line n of m", the Fits meter, and steps with ‹ ›. Hindi uses Tiro Devanagari and matras are clean.
- **Hindi copy is natural throughout** (rate card, love quote, "सिर्फ़ 3 तारीख़ें बचीं"). A Devanagari name gives Hindi posts.
- **Brand deal:** No / Free gift / Paid. The caption starts "Ad · @brand (free gift)", plus an honest note that Instagram's Paid partnership label is the creator's to switch on. The label wording is right; only its size is wrong.
- **R1.1 is clearly labelled:** the board title tag plus "R1.1" over each phone. The individual PNGs 41–43 are named r11.
- **Personal Home:** the real app, unchanged apart from the optional Today card. No shop templates and no twins.
- **Consistency:** screens use D-A3's renderer at 2c18035 and the same kits.md data (prices, numbers, names) as the templates.
