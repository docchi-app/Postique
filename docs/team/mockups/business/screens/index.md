# Business: app screens (designer D-B, mockups only)

These are phone frames: 390×844 PNGs at 2x, in the app's dark look (design-system.md), in flow order. Android status bar throughout.
**Every template card is D-A's real design** (`design/business-templates`, sha in `src/da/SOURCE_SHA`). Kit data, names, handles, numbers, products and prices follow D-A's `templates/kits.md` exactly.
- **Day 1** (right after setup) shows only what setup gave: name, logo, colour, number, 3 photos and language. Those cards come from D-A's renderer, with no invented price, offer, date or review. Missing values get an "Add …" chip.
- **Week 2** feeds and the Today flow use D-A's full exports. By then the kit has a price list, an offer, a stock note and a pasted review.

How to rebuild:
1. `sh src/da-sync.sh <D-A sha>` copies the exports and photos.
2. `node src/da-render.cjs <extracted D-A _renderer>` renders the day-1, setup and no-kit variants.
3. `node src/render.cjs 2 .` renders the screens and boards.

## Boards (look at these first)
- `30-aha-before-after.png`: the Business feed with no kit, then Gulmohar Bakes, Neel Threads and मेहर स्टूडियो (Hindi), on day 1.
- `31-flow-today-5-taps.png`: notification, Add today's photo, pick, Share, Status = **5 taps**, plus WhatsApp's own send. Tapping Share without a photo uses Tue's photo (3 taps).
- `32-flow-setup.png`: "Make it yours" takes **13 taps** plus typing (+1 optional "what you sell"). Skipping everything takes 2 taps.
- `33-flow-new-post-4-taps.png`: Prices chip, card, Share, Status = 4 taps. The price list is behind the sheet, with a price-list caption and the 9:16 Status preview.

## Screens
| # | File | What it shows |
|---|---|---|
| 1 | `01-first-run.png` | First run: a "Who's this for? For me / For my shop" card above today's Home. No gate screen. |
| 2 | `02-setup-1-name.png` | Make it yours 1/6: the name, with the keyboard open. One optional tap says what they sell (Food, Clothes, Beauty, Creator, Other); "Creator" switches to a creator kit. The preview is D-A's Christmas post in grey; a lime ring shows what this step changes. |
| 3 | `03-setup-2-logo.png` | 2/6: Add logo. The logo spot is still dashed. |
| 4 | `04-setup-3-colour.png` | 3/6: the colour taken from the logo, with 4 swatches and a "more" wheel. The post takes the colour. |
| 5 | `05-setup-4-whatsapp.png` | 4/6: WhatsApp number on the number pad. The number appears on the post. |
| 6 | `06-setup-5-photos.png` | 5/6: Add photos, with the arch still empty. |
| 6b | `06b-setup-5-photos-added.png` | 5/6 after the Photo Picker: their 3 product photos, and the first one in the arch. |
| 7 | `07-setup-6-done.png` | 6/6: "Gulmohar Bakes is ready", then See my posts. |
| 8 | `08-feed-before.png` | Business side with no kit: D-A's layouts in a neutral kit, every slot empty and named ("Your product", "Your offer", "₹ —"), and "Make it yours" on top. |
| 9 | `09-feed-after-k1.png` | Day 1, K1. The header avatar shows the logo mark only. The Today card is New in from their photo ("New this week", no price), shared in 1 tap. Festival is greeting only; Offer and Price list carry "Add …" chips. |
| 10 | `10-feed-after-k2.png` | Day 1, K2 Neel Threads. |
| 11 | `11-feed-after-k3-hi.png` | Day 1, K3: the app and the posts are in Hindi. |
| 12–14 | `12-feed-k1-week2-full.png`, `13-feed-k2-week2-full.png`, `14-feed-k3-hi-week2-full.png` | Week 2, long scrolls of D-A's full exports. Today follows the rotation: K1 Festival (Christmas in 6 days), K2 its 20% offer, K3 Customer love. Before/after is left out until D-A has true pairs (DA T-M2). |
| 15 | `15-today-notification.png` | Lock screen: "Today's post is ready. Merry Christmas, with plum cake orders. Add today's photo and share." |
| 16 | `16-today-editor.png` | The editor opens filled: the arch ringed with "Add today's photo", and the skip "Not today, use Tue's photo" under the post. The top button is Share. |
| 17 | `17-today-photo-picker.png` | Android Photo Picker (system UI). The newest photos are today's plum cake shots. |
| 18 | `18-today-editor-photo-added.png` | Today's photo is in. This is D-A's `fest-k1` as exported. |
| 19 | `19-today-skip-chip.png` | Skip: Tue's photo (the truffle cake) in the arch, with "Using your photo from Tue · Change" under the post. |
| 20 | `20-share-k1.png` | Share sheet: a Hinglish caption with ↻ and Copy. The big button is the last target used, WhatsApp Status, and **shows the 9:16 Status version it will send** (D-A's `fest-k1-status`). Instagram Post, Story and Reel, and Save, are below. |
| 21 | `21-home-chips-prices.png` | Home chips (Today · New in · Reels · Offers · Prices · Reviews · Restock · Festivals · Collab), with Prices picked: D-A's price list as a post and as a Status. |
| 29 | `29-editor-price-list.png` | Price post editor: the words come from the lists, one chip per list. |
| 29b | `29b-share-price-list.png` | Its share sheet: a price-list caption, and the Status as 2 frames of 8 rows. |
| 22 | `22-settings-kit-row.png` | Settings: the shop row (mark avatar, name, city), Price lists and Photos. |
| 23 | `23-kit-page-k1.png` | The "Your shop" page: their posts, then Colour, WhatsApp, Instagram (@gulmohar.bakes), City, Price lists, Photos, and "Postique logo on posts" off. City and handle are set here, not in setup. |
| 24 | `24-price-lists.png` | Price lists: D-A's 3 lists (Cakes, Cookies & brownies, Tea loaves; 12 items on) with a toggle per item. Mango cheesecake is off and stays saved. |
| 25 | `25-creator-kit-c1.png` | Creator kit C1 @riya.wears (8.4K, fashion) with D-A's Collab posts. |
| 26 | `26-collab-toggle.png` | Collab sheet: brand @neel.threads; the label is Paid partnership / Free gift / Ad. A large label preview sits under the choice, and the label is locked while Collab is on. The canvas is D-A's Collab cover with the label at real size. |
| 27 | `27-share-collab-c1.png` | Collab share: the caption's first line is "Ad · @neel.threads (free gift)", per kits.md. The big button is Instagram Reel, with D-A's Reel frame 0. |
| 28 | `28-share-k3-hi.png` | The share sheet in Hindi, with K3's real number (94150 67890) and the 9:16 Status preview. |

## Choices made here (accepted by the lead on 2026-12-19)
- Business posts go from the editor straight to Share; there is no Preview step.
- An optional "what you sell" chip row on the name step.
- On day 1, nothing is invented: generic "New this week", and "Add …" chips where a value is missing.
- The big share button is the last target used and shows the exact version it will send.
- On Business cards the badges (♪, ⇆ n) sit top-right, where D-A's templates carry neither the shop name nor a price.

## Not covered
Scroll lock behind sheets, Back, 360 px widths and every sheet detent are behaviour; the builder checks them with qa/audit-ui.mjs. WhatsApp and Instagram after the hand-off are not drawn. The Collab product (one name, one price) is still open on D-A's side (kits.md); screens 26–27 follow D-A's current cover.
