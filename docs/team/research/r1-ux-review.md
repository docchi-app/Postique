# Creator R1: UX review as a small shop owner (2026-12-22)

Build: `feat/creator-r1-fix3` at 2b903a2, production build. 360x740, touch, English, fake shop "Gulmohar Bakes" with 3 kit photos.
**This is headless desktop Chromium standing in for a phone.** The keyboard was simulated by shrinking the window to 430-440 px. Nothing here says anything about export speed on a phone.
Some text in jobs 2 and 6 was filled by script after I had tried the real typing flow once. Hindi, the Android share sheet and Share → Postique were not tested.

## Verdict
Setup, the Today card and Share are very good: a first post in under 10 taps, with almost nothing to learn.
The editor is not ready for the owner's test: typing a name and price is hard, and three of the six jobs go wrong because the app fills in or shares data the person did not mean.

## Jobs
Taps are the shortest path that worked, leaving out system photo-picker taps and typing. "≈" = added up from the steps, not one clean counted run.

| Job | Taps | Finished? | Where I hesitated |
|---|---|---|---|
| 1 Set up, first post saved | ≈8 with WhatsApp number, ≈6 without | Yes | The post has no name or price, and nothing suggests adding them |
| 2a Reel, 1 product + song | ≈12 + 2 scrolls | Yes | Finding where to type; "One product" shows "Item 1-5" |
| 2b Reel, 4 products + song | 30+ | Only after finding the second set of name boxes | My names and prices were missing from the saved video |
| 3 Before/after, two own photos | - | **No** | "Before" is refilled with a shop photo and I found no Replace |
| 4 Customer love | ≈10 before Share | Partly | "Add item" adds a cake photo, not my screenshot; the praise is cropped away |
| 5 Festival, look, motion | ≈6 | Partly: motion set and all Look tabs opened, but Style → Bold was not applied | It says "Happy Diwali" on 22 December |
| 6 Draft, change the price | ≈4 + 1 scroll | Yes, the draft kept everything | Same hidden price box |

## Speed (4x CPU slowdown, desktop stand-in, few runs each)
| What | Time |
|---|---|
| Home, first visit | 2.4-2.8 s |
| Home, repeat visit | 4.4-5.9 s (0.45-0.48 s with no slowdown) |
| 3 photos picked → Today card | 1.2-1.9 s |
| Template tapped → editor / first picture | 0.15-0.19 s / 1.1-1.3 s (New in, Product reel, Offer) |
| One typed letter → picture changes | 0.14-0.33 s |
| Colour tap → picture changes | 0.24-0.29 s |

The slow repeat visit is odd. It also happens with Creator off (5.3-5.8 s) and with the service worker blocked, so it is not a Creator change, and it may be an effect of the slowdown tool. Check it once on a cheap phone.
There is no value slider in the Look tabs I opened, so I timed text and colour.

## FIX BEFORE THE OWNER TESTS

1. **Several products: what you type is lost or overwrites another product.**
   Saw: with "Item 2" picked, the top "Product name" and "Price" boxes are the same boxes as for Item 1. Typing Item 2's name replaced Item 1's. The saved reel showed no names or prices. The per-item boxes ("Name", "Price") sit at the bottom, under three "Benefit word" boxes.
   Hurts: the shop posts a price list with no prices.
   Smallest fix: in Several products, hide the shared name, price and benefit boxes and show only that item's Name and Price.
2. **Before/after and Customer love start with the wrong photos, and there is no visible way to swap them.**
   Saw: Before = a cake, After = a tray of sweets, headed "30 days later". Customer love showed three product photos as "Kind words". Tapping a photo only selects it; I found Reorder and Remove, no Replace. "Add item" uses up kit photos before it offers an empty box. In Before/after the new "Before" was filled again, so I could not use two photos of my own.
   Hurts: job 3 cannot be done, job 4 takes about 7 extra taps, and "30 days later" is a claim the shop never made.
   Smallest fix: open these two with empty boxes that go straight to the picker, make "Add item" open the picker everywhere, and show Replace on a selected photo. Default heading "Before and after".
3. **Words opens on fonts, not on words.**
   Saw: item chips, Type, Size, capitals and alignment fill the panel. The first text box is at y=672 even after "More room", behind the tab bar. Tapping the grey "Product name" in the picture did nothing.
   Hurts: the most common job (name and price) starts with a hunt, on every post and every draft edit.
   Smallest fix: put the text boxes first and move Type/Size/Aa below them (or into Look). Let a tap on placeholder text open its box.
4. **Typing with the keyboard up: tiny box, and "next" fails.**
   Saw: the text box is about 86 px wide, because the on/off switch and three buttons share its row. "Chocolate Truffle Cake" shows as "te / Truffle / Cake". Tapping › closed the typing bar in 3 of 3 traced tries: the box loses focus, the bar is removed, and the click never arrives (`Editor.tsx:997`, `1743`, `1854`).
   Hurts: you cannot see what you type or go from name to price.
   Smallest fix: hide the switch while typing, and stop ‹ › taking focus (prevent default on mouse/pointer down). Confirm › on a real phone, since the keyboard here was simulated.
5. **Empty photo boxes are exported.**
   Saw: Product Reel makes 5 boxes. With 4 photos, the fifth was saved as a blurred blank card, shown twice.
   Hurts: the video looks broken, and nothing warns you.
   Smallest fix: skip empty boxes in the preview and the export.
6. **Customer love crops away the praise, and a customer's chat can turn up in Today.**
   Saw: the header with the name is cut, which is good. But the crop kept only "Thank you Priya ji" and "Will order again", losing "Best chocolate cake in Pune!". The name inside the message stays visible with "Hide name line" on. The screenshot is also stored in Recent. Today picks the newest Recent photo as "New in, from your photos" (`todayPick.ts`); I saw this happen with a Before/after photo, not with the chat itself.
   Hurts: the point of the post is gone, and a private chat could be offered as a product.
   Smallest fix: keep chat screenshots and Before/after photos out of Recent, start the crop at the top of the chat, show a Crop button, and change the hint to "Names inside messages are not hidden".

## NEXT RELEASE

7. **Adding a number silently adds a slide.** One photo became "2 slides": a nearly empty "How to order" with a lone step "1". The editor still says "1 item · 1 frame" while the picture says 1/2. Fix: put the number on the main picture when there is one item, or say "+ order slide" with a way to turn it off.
8. **The first post has no name or price.** The lower third is blank. Fix: one "Add name and price" pill on the Today card or picture. It must not block Share.
9. **Festival is always Diwali** (seen on 22 December). Fix: use the next festival in the calendar, or a neutral greeting if none is near.
10. **The big green Share button changes place.** After Save, Save becomes the big button and WhatsApp moves to a small tile. Fix: keep WhatsApp first and the order fixed.
11. **Words a shop owner will not know.** "Items / Per frame / frames" → "Photos / Photos on each slide / slides". "Benefit word 1-3" → "Short line (e.g. Eggless)". "Safe zones", "104 BPM", "16 beats · on the bar" → remove. "Skip · photo from Tue" → "Use an older photo". "Hide name line" → "Hide customer's name". In One product, "Item 1-5" → "Photo 1-5".
12. **Empty Price boxes have no border and no example.** Fix: placeholder "₹850".
13. **Small tap targets and clipping.** "Play with music" is 36 px high, the orange "!" is 36x36, the Settings links are 35 and 19 px high. In Look, the slide number circles are half hidden behind the sheet. The "3 items · 3 frames" line appears twice in the same panel. "More room" on Items reorders and indents the content without giving more room.
14. **The orange "!" on photos worries more than it helps.** It appeared on most photos, once on an empty box. Fix: show it only when the photo is really too small, never on an empty box.

## Options: keep or remove
- **Keep:** Post/Status/Reel pills, Style (Elegant/Bold), Colours, Motion (4 choices), Send as Video/Photo, WhatsApp number asked once, song preview before "Use".
- **Remove from the main view:** Safe zones, the ⇆ whole-strip button, "?" on every panel (show once), Benefit words 2 and 3, "Exact beats" and "Saves with music" on every song row (the line above already says it), hex colour names.
- **Move under "More":** Layout, Frame, Type, Size, capitals, alignment. Six Look tabs plus four text controls is too many for a one-minute post.
- **Home:** "Start with a song" sits above the Creator cards and pushes templates below the fold. Hide it on the Creator side.

## FINE AS IS (do not touch)
- **Setup.** "Who's this for?", then a name; it guessed Food from "Bakes"; then 3 photos.
- **The Today card.** A finished post in the shop's own colour and photos straight after setup, with one Share button.
- **Share.** Ready caption copied for you, number asked once with a clear privacy line and a clear "Enter a 10-digit number".
- Drafts: saved by themselves, listed first on Home, and still correct on return. No page errors were seen in any job.

## Owner's call (new features, not fixes)
1. A quick form before the editor: photo, name, price, done.
2. Blur a name by dragging a finger over it on a chat screenshot.
3. Remember products (photo, name, price) so repeat posts need no typing.

## Note for the lead
The Settings heading that takes the 7 taps reads "About and privacy" in this web build, not "About Postique" as the owner test sheet says.
