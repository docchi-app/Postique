# First-user test, Creator side (tester B, 24 Dec)

Build of main at ea00702, `vite preview`, Playwright Chromium, 390x844 touch (360x640 once, in Hindi). Creator switched on with 7 taps on "About and privacy". Shop: a sweets shop with a long name, kind Food, 3 sample photos. Found, not fixed. Each row was seen at least twice.

| # | Screen | Taps | Expected | What happened | How bad | Likely file |
|---|---|---|---|---|---|---|
| 1 | Before/after, Share | Creator > Before / after > add only "Before" > Share > To phone | A warning, or Save held until "After" is added | Sheet offers Save and Post with no warning (opened twice). Saved file (saved once) has a "Before" photo and no "After". Draft then says "Saved ✓" | blocks | creator/share/CreatorShare.tsx, ShareSheet.tsx |
| 2 | Before/after post, Share | Add photos > Share > Save To phone | A post saves as pictures | "Send as" starts on Video: two 5 s MP4s, one of them still words. Owner must notice "Photo instead" | annoys | creator/share/ShareSheet.tsx, targets.ts |
| 3 | Before/after, Items | Creator > Before / after > add only "Before" (two new drafts) | Empty "After" box just shows + | Amber "!" (the soft-photo warning mark) sits on the empty box, as if something is wrong with a photo not yet added | annoys | creator/panels/items.tsx |
| 4 | Your shop, WhatsApp number | Settings > Your shop > type 98765 > back > open again | Told the number is short | Box outline and hint turn red, hint words do not change; number is thrown away. Share sheet does say "Enter a 10-digit number" | annoys | creator/KitPage.tsx |
| 5 | Your shop, colour sheet | Settings > Your shop > Colour > phone back | Sheet closes, still on Your shop | Lands on Settings: sheet and shop page both closed | annoys | creator/ColourSheet.tsx, KitPage.tsx |
| 6 | Before/after, page 2 | Make the post with no WhatsApp number (Share > Not now) | No WhatsApp line, or a prompt to add the number | A whole page says only "Book on WhatsApp", with no number, and is saved like that | annoys | creator/cta.ts |
| 7 | Your shop | Settings > Your shop, scroll to end | A place to add the shop logo | Name, kind, colour, number, photos, price lists. No logo anywhere | annoys (may be planned: K2) | creator/KitPage.tsx |
| 8 | Your shop, Colour row | Pick a colour swatch > Done > look at the row (English and Hindi) | Row says which colour is in use | Row reads "Pick a colour" / "रंग चुनें" although one is picked | polish | creator/KitPage.tsx |
| 9 | Setup card on Home | First open > Creator | Nothing chosen, or hint matches | "Other" is already ticked while the hint says "Pick what you make or sell". A small "Creator" pill in the card's corner repeats a kind also called "Creator" | polish | creator/SetupCard.tsx |
| 10 | Product reel, Items | Creator > Product reel ("One product" on) | One product: its photos | Boxes are labelled Item 1 to 5 under "One product"; header says "3 of 3 photos" beside two "Add a photo" boxes | polish | creator/panels/items.tsx |
| 11 | Editor header | Open Product reel or Before / after | Whole name | "Product reel (...", "Before / after..." are cut; "(Reel)", "(post)" add nothing | polish | App.tsx, styles.css |

## What was good
1. After name and 3 photos, every card and "Today" showed the shop's own name, photos and colour.
2. Product reel: empty "Product name" words and empty item boxes did not reach the saved video (1080x1920, 9.6 s).
3. Before/after: the slider handle was in the editor only, not in the saved file (1080x1350).
4. A chat screenshot lost its name and number header by itself.
5. The Share sheet checks a short number; Festival opened with "Merry Christmas" on 24 Dec; opening cards and leaving untouched made no extra draft.

## Seen only once (not confirmed)
- Customer love: a phone number typed inside a chat message stays readable. The screen offers only "Blur the first line" and cutting; the note mentions names, not numbers. No way found to cover it by hand. If it repeats, rank it high.
- Customer love, Items: "This design places the photo itself" squeezes the Top / Middle / Bottom buttons so Middle and Bottom are off screen.

## Not checked
Token limit came first. Music tab, choosing or using a song, lengths. Photo size, Motion, last page, preview play. Before/after as a Reel. Customer love hand hiding and its undo in full. Festival save and Status. Post / Story / Status move and resize words. Reminders. Product reel with 1 product only, and prices with all 5. Language change with Creator words edited (in Hindi an English-made draft keeps English card words). Reload mid-typing. Double taps. Real phone, Android app, native Hindi.
