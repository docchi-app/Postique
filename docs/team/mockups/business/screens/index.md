# Business: app screens (designer D-B, mockups only)

Phone frames are 390×844 PNGs at 2x, dark app look per design-system.md, in flow order. Template cards are placeholders styled with each kit; D-A draws the real templates (design/business-templates had not been pushed when these were made).
Rebuild: `node src/render.cjs 2 .` (Playwright Chromium). Sources: `src/screens.js` (every screen), `src/screens.css`, `src/boards.js` (flow strips, tap rings come from `src/taps.json`).

## Boards (look at these first)
- `30-aha-before-after.png`: the same Business feed with no kit, then Gulmohar Bakes, Neel Threads and Mehr Studio (Hindi), on day 1 right after setup.
- `31-flow-today-5-taps.png`: Today: notification, Add today's photo, pick, Share, Status = **5 taps**, plus WhatsApp's own send. Skipping the photo takes 3 taps.
- `32-flow-setup.png`: "Make it yours": 13 taps plus typing, about 60 s. Skipping everything takes 2 taps.
- `33-flow-new-post-4-taps.png`: chip, card, Share, target = 4 taps.

## Screens
| # | File | What it shows |
|---|---|---|
| 1 | `01-first-run.png` | First run: a "Who's this for? For me / For my shop" card above today's Home. No gate screen. |
| 2 | `02-setup-1-name.png` | Make it yours 1/6: the name, with the keyboard already open. One optional tap says what they sell (Food, Clothes, Beauty, Creator, Other). "Creator" switches to a creator kit. The ring on the preview shows what this step changes. |
| 3 | `03-setup-2-logo.png` | 2/6: Add logo (Photo Picker). "No logo? Use G for now" uses their initial. |
| 4 | `04-setup-3-colour.png` | 3/6: the colour taken from the logo is already picked, with 4 swatches and a "more" wheel. The whole preview recolours. |
| 5 | `05-setup-4-whatsapp.png` | 4/6: WhatsApp number with the number pad, +91 fixed. |
| 6 | `06-setup-5-photos.png` | 5/6: 3 photos of what they sell. These seed Recent. |
| 7 | `07-setup-6-done.png` | 6/6: "Gulmohar Bakes is ready", then See my posts. |
| 8 | `08-feed-before.png` | Business side with no kit: sample photos, "Product name", "00%", and a "Make it yours" card on top. |
| 9 | `09-feed-after-k1.png` | The aha, K1: the logo sits in the header and the Today card shares in 1 tap. Cards show their name, logo, colour and photos. With no price list yet there are no prices; the Price list card says "Add your prices". |
| 10 | `10-feed-after-k2.png` | The aha, K2 Neel Threads (indigo). Today is a Reel made from the new photos. |
| 11 | `11-feed-after-k3-hi.png` | The aha, K3 Mehr Studio: the app and the posts are in Hindi (बिज़नेस, आज की पोस्ट, chips in Hindi). |
| 12–14 | `12-feed-k1-full.png`, `13-feed-k2-full.png`, `14-feed-k3-hi-full.png` | The same three feeds as long scrolls, all 8 kinds of card. |
| 15 | `15-today-notification.png` | Lock screen: "Today's post is ready. Christmas cakes. Add today's photo and share." (≤3 a week.) |
| 16 | `16-today-editor.png` | The editor opens filled. Slot 1 is ringed with "Add today's photo"; under it is the skip, "Not today, use Tue's photo". The top button is Share (no Preview step for Business posts). |
| 17 | `17-today-photo-picker.png` | Android Photo Picker (system UI): newest first, no gallery permission. |
| 18 | `18-today-editor-photo-added.png` | Today's photo is in, and it's ready to share. |
| 19 | `19-today-skip-chip.png` | Skip path: the newest Recent photo is used, with a "Using your photo from Tue · Change" chip below the post, never on it. |
| 20 | `20-share-k1.png` | Share sheet: a Hinglish caption with ↻ and Copy. WhatsApp Status is the one big button; Instagram Post, Story and Reel, and Save, are below it. |
| 21 | `21-home-chips-prices.png` | Home chips row (Today · New in · Reels · Offers · Prices · Reviews · Restock · Festivals · Collab), with Prices picked: price cards from the kit's lists, including a Status version. |
| 29 | `29-editor-price-list.png` | The price post editor: the words come from the list, with chips for each list and "Edit price list". |
| 22 | `22-settings-kit-row.png` | Settings: a new first group with the shop row (logo, name, city), Price lists and Photos. |
| 23 | `23-kit-page-k1.png` | The "Your shop" page: logo, name, their posts in their look, then Colour, WhatsApp, Instagram, Price lists, Photos and "Postique logo on posts" (off). |
| 24 | `24-price-lists.png` | Price lists: 3 lists as chips (Cakes 5 · Cookies 4 · Brownies 3), one row per item with a price and a toggle. Off items (Mango cheesecake) stay saved and are dimmed. Add item, and "Make a price post". |
| 25 | `25-creator-kit-c1.png` | Creator kit C1 @riya.wears: avatar, niche, a default Collab label, and posts with the label on them. |
| 26 | `26-collab-toggle.png` | Collab sheet in the editor: the toggle, the brand (@neelthreads), and the label as Paid partnership / Free gift / Ad. A large preview of the label sits under the choice. The label is locked while Collab is on. |
| 27 | `27-share-collab-c1.png` | Collab share: the caption's first line is "Free gift · @neelthreads". For this creator the big button is Instagram Reel, their last target. |
| 28 | `28-share-k3-hi.png` | Share sheet in Hindi (K3): a Devanagari caption and labels, to check matras. |

## Choices made here (the lead may overrule)
- Business posts go from the editor straight to **Share**; Preview is the canvas itself. Without this, Today is 6 taps.
- The big share button is the **last target used**: Status for shops, Reel for this creator. The other 4 targets sit under it.
- Day-1 honesty: right after setup, no card shows prices or product names they never typed. Today posts say "New this week", and Price list cards say "Add your prices".
- Card badges (♪, ⇆ n) move to the bottom right on the Business side so they never hide the shop's name and logo.
- The skip chip and the hints sit **under** the post, never on the artwork.

## Not covered
Every sheet is drawn with a scrim. That the page behind is locked, that Back closes a sheet and the 360-px widths are behaviour, so the builder checks them with qa/audit-ui.mjs. The WhatsApp and Instagram screens after the hand-off are not drawn.
