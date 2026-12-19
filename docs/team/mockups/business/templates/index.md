# Business templates: mockups (designer D-A)

Phone-real mockups of the eight R1 Business templates (features/business.md, briefs in research/shovel-da.md §9). Not app code.
Kits are fictional: **K1** Gulmohar Bakes (Pune, Hinglish, deep rose), **K2** Neel Threads (Jaipur, English, indigo), **K3** मेहर स्टूडियो (Lucknow, Hindi, henna green), **C1** @riya.wears × Neel Threads (Collab, free gift).

All exports are 1080 wide (4:5 = 1080x1350, 9:16 = 1080x1920), JPEG q90. Phone composites are 390 px wide at 2x (780x1688).
Rendered with HTML/CSS in headless Chromium from `_renderer/` (fonts from Google Fonts; photos from `CREDITS.md`). Round 1 (D-A), its fix pass (D-A2), round 2 frames and options (D-A3) and the round 2 fix pass (D-A4). Every file in the folders below is current (round 2 frames); the arch is gone everywhere.

## Start here
- `grid/profile-grids-3-shops.jpg`: the three shop grids side by side. Does each read as one shop, and the three as three shops?
- `options/<template>-options.jpg`: each template's knobs (photo size, frame, colour, Bold), one change per tile, each tile with its rule result.
- `phone/`: each template in context (feed post, Status, Reels UI). No likes, comment or view counts are drawn.
- `reels/*.webm`: five beat Reels (sound on): Product Reel K1, Collab Reel C1, Before/after K3, Offer K1 and K2.
- `ugly/ugly-contact-sheet.jpg`: real ugly photos as taken, next to what the kit makes of them.
- `qa/long-names-k1.jpg`, `qa/long-names-k3.jpg`: a 35-character English and a 40-character Hindi name in every name slot.

## Round 2 fix pass (designer D-A4, after Design DA r2)
Design DA r2 (`research/design-da-r2.md` @ 761b0b5) found 5 template-side MUSTs. Each is below with the files that answer it.
Renderer changes: `draw.js` (rule check), `templates2.js`, `templates.js`, `tpl.js`, `copy.js`, `phone.html`, `phone.js`, `rescue.py`, `options.py`, `grid2.py`, `gen3.py`, `check.js`, and the new `reelcheck.js`.

| DA r2 MUST | Fix | Files |
|---|---|---|
| 1. Stale round-1 arch art | Everything re-rendered with the round-2 frames: the 7 rescue sheets and the contact sheet (step text rewritten for the frame each post now uses), all 10 phone composites, the Collab and Before/after Reels. Invented engagement is removed: no likes, comment counts or Reels counts. The per-template text below is rewritten for the frame family. | `ugly/rescue-*.jpg`, `ugly/ugly-contact-sheet.jpg`, `phone/*.jpg`, `reels/product-reel-c1-collab*`, `reels/before-after-k3*`, this file |
| 2. Offer L: "15%" on the kicker | At L the number steps down (Status 300 → 260 px, Reels cut 290 → 250 px) and sits lower, so it clears the kicker and still touches the frame ring. **New in the checker:** every text gets its ink box (the exact string measured in its own font, per line). The checker then tests: text on text, text on a photo (unless the text has its own opaque pill, card or a designed shade), and text covered by a later opaque box. | `options/offer-options.jpg` (Size L rows), `qa/round2-check.json` |
| 3. Letter-by-letter typing ("Egg", "Tied by h") | Reel benefit words now fade and rise as whole words, in both scripts. No frame shows part of a word. | `reels/product-reel-k1*`, `reels/product-reel-c1-collab*` (webm, contact sheets, keys) |
| 5. Brand-deal label too small, on the photo | The label is an opaque ink pill set at 56 px: "FREE GIFT · @neel.threads". Its cap height is 41 px at 1080 wide, about 15 px on a 390 px phone. The pill stays at least 24 px clear of every photo, so the Collab layouts moved the photo down. It is on every Collab still and on all 277 frames of the Collab Reel. "Paid partnership / with @neel.threads" is the same size, set in two lines because one line would not fit. The checker tests the label on every render: cap height ≥ 40 px, opaque, 24 px gap. | `collab/newin-c1-s1…s5.jpg`, `collab/newin-c1-status.jpg`, `collab/newin-c1-status-paid.jpg`, `reels/product-reel-c1-collab*`, `phone/collab-*` |
| 6. Long names go red | A name now steps its size down within a height budget, and takes a third line only at a smaller size, so a short name keeps its big two-line set. The DA's "Eggless Dark Chocolate Truffle Cake" (35 characters) and a 40-character Hindi name ("राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर") were rendered in every name slot: New in feed and Status, Product Reel and its Reels cut, Restock, Offer (3 formats), Price list, the Before/after card, and the Festival order line. All 28 states pass. Before the fix, New in failed in both scripts. | `qa/long-names-k1.jpg`, `qa/long-names-k3.jpg`, `qa/long/*.jpg` |

**The honest count.**
- **Run on the round-2 renderer unchanged, the new test failed 174 combinations on real collisions:**
  - the Offer L number on the kicker: 138, in Status and the Reels cut, all frames and all kits
  - the full-bleed Reel's price pill on its CTA in the Reels cut: 36
- **It also found:**
  - wordmarks set straight on photos with no pill: the Before/after split, full-bleed Restock and Reel, and the Festival garland
  - the Offer L title under its CTA in the Reels cut
  - the ugly Restock "Framed to look sharper" chip covering the product name
- All of these are fixed. Wordmarks on photos now sit on a 62% ink pill.
- **Now: 1,920 of 1,920 combinations pass** (`qa/round2-check.json`).
  - Combinations: every allowed frame × size × colour (tint, mid, deep, Bold) × kit × format.
  - There are fewer than round 2's 2,880 because the swatches went from 5 to 3 (SHOULD 3).
  - A frame that needs a sharp photo is tested on a sharp stand-in photo for the 120 combinations where the shop's own photo is soft.
- **All 114 stills pass** (`qa/fixpass-stills-check.json`). These are every slide of every carousel, Status, Bold, Collab, ugly and QA file.
- **Every Reel frame was checked** (`qa/fixpass-reels-check.json`):

  | Reel | Frames passing |
  |---|---|
  | Product Reel K1 | 320 / 320 |
  | Collab Reel | 277 / 277 (label on 277) |
  | Before/after K3 | 306 / 306 |
  | Offer K2 | 220 / 232 |
  | Offer K1 | 210 / 232 |

  - The Offer misses are motion frames only. The end card sliding in or out crosses the Reels caption line for about 6 frames each way, and K1's photo breaks out under the fading wordmark for about 10 frames.
  - While it was there, the K2 drop changed. The soft photo grew up into the number for the whole drop (115 frames). Now it punches from its top edge and swaps photos on the beat, and the end card rises higher so its number and wordmark stay above the caption line.

**SHOULDs taken (the cheap ones):**
- Customer love chat cards have no invented times or read ticks. The "18 orders this week" / "9 parcels" / "इस हफ़्ते 14 बुकिंग" counts are empty by default (the user types one or it is hidden).
- Swatches: tint, paper, stone and blush were near-duplicates. They are now **tint** (the light default), **mid** (a real brand colour, L 0.86) and **deep**, plus **Bold**. K2's deep is a warm charcoal, because its indigo Bold is already dark.
- Frames that do nothing are hidden for that shop: bleed on Restock K2 and Reel K2, garland on Festival when the photo is soft. The options sheets grey the tile: "Hidden for this shop: needs a sharper photo". This also fixes the Festival label that ran into the next one.
- Grids no longer repeat a post. K1 drops the second Offer and a third truffle cake. K2 drops two of its four uses of the same indigo photo.
- Hindi: "नया डिज़ाइन" (was नई); the K3 Reel CTA is "व्हाट्सऐप पर बुक करें" (a service is booked).
- **The Before/after K3 pair is a MOCK**: one photo, recoloured. Get a real same-hand pair from a mehendi artist before the pilot.

**Not taken (left for the lead):**
- Price list split over 2 slides (SHOULD 6) and S/M/L steps that look more different (SHOULD 5).
- Status layouts that are top-heavy (SHOULD 14).
- The Customer love chat slide's empty bottom third.
- The Festival "orders open" line as an opt-in tap (MUST 4, screen side). The Festival posts still print the order line from `copy.js`.

**Self-check (two rounds; I looked at every changed image).**
1. **Round 1:**
   - the ugly Restock chip sat over the name row → moved under the wordmark, and the checker gained the "covered" test that catches it
   - the Offer Reels-cut L title touched the CTA → the circle is smaller at L
   - the options-sheet status line ran into the next tile → shortened
   - the K3 long-name sheet title rendered as boxes in the sheet tool → set in Latin
2. **Round 2:**
   - Collab label: clear on all six stills and all Reel keys
   - Reels: words whole in every key; long names at 2 to 3 lines with no clipping
   - Phones: no counts
   - Rescue sheets: every step names the frame the post now uses

## Round 2: frames and options (designer D-A3)
Owner feedback: the arch on every post made three shops look like one, and the Offer photo circle was too small. Users need **controlled** options: no free resize.
Everything below is re-rendered **in place** (`elegant/`, `status/`, `bold/`, `collab/`, `ugly/`, `qa/`, `grid/`, three Reels). New files are in `options/`.

### Start here
- `grid/profile-grids-3-shops.jpg`: the three shop grids side by side (3:4 crop on a 390 px phone). One grid per shop is in `grid/profile-grid-k1.jpg`, `-k2`, `-k3`.
- `options/<template>-options.jpg`: one contact sheet per template.
  - Row 1 is each shop's default. The rows after it change one knob at a time: photo size, frame shape, colour swatch and Bold.
  - Every tile carries its rule result: min px, safe zone, number of loud things.
- `qa/round2-check.json`: **every** option combination rendered and checked. Round 2 reported 2,880 of 2,880 passing, but its check had no collision test; see the fix pass above for the new count.
  - The combinations are frame × size × 5 swatches + Bold × 3 kits × every format: feed, Status, Reels cut, and each carousel slide.
  - The checks are:
    - no text under 26 px
    - all text inside the safe zone: feed x 66–1014 / y 56–1294; Status y 250–1670; Reels y 230–1482 with nothing right of x 906 below y 730
    - exactly one loud element

### The frame family (no arch anywhere)
Each shop owns a shape language, so its grid reads as one brand and the three grids read as three:
| Shop | Signature | Defaults |
|---|---|---|
| K1 bakery | scalloped edges (cake board, doily) + full bleed | New in scallop · Reel scallop (opens to full bleed on the drop) · Offer scalloped circle · Restock full bleed · Festival gift tag |
| K2 boutique | paper prints, card stacks, coupon, postage stamp (lookbook) | New in print (caption on the foot) · Reel card stack · Offer ticket (date on the stub) · Restock tilted print · Price list print band · Festival postage stamp + Jaipur postmark |
| K3 mehendi | ovals and torn paper (bridal portrait) | New in cameo oval · Reel tall cameo · Offer round cameo · Restock deckle · Price list deckle band · Festival rangoli roundel |

These are the 13 treatments in `_renderer/frames.js`. Every edge is generated in px for its box, so the edge keeps its size at S, M and L.
- `bleed`, `scallop`, `scallopc` (scalloped circle)
- `circle` and `cameo` (each with a double hairline)
- `deckle`, `print`, `stack`, `ticket`, `stamp`, `tag`
- `roundel` (wreath, rangoli or kite ring per occasion)
- `garland` (full-width photo with a line garland)

Festival + order has 4 non-arch compositions: the gift tag on a string, the stamp with a postmark, the roundel, and the garland.

### Controlled options (the knobs the app shows)
| Template | Photo size | Frames allowed | Notes |
|---|---|---|---|
| New in | S / M / L | scallop, print, cameo, stack | detail slides use the frame's flat cousin (cameo becomes deckle); the How-to-order memory takes the shop's signature |
| Product Reel | S / M / L | scallop, stack, cameo, bleed | the name always sits on a ≥60% shade |
| Price list | S (no band) / M / L | print, deckle, scallop | the band steps down by itself when the rows would set under 30 px (so K1's 12-item menu stays text-only) |
| Offer | S / **M (default, about 1.3x round 1)** / L (near full width) | circle, scallopc, ticket, stamp | the number touches the frame ring, never the photo; at M and L the end date joins the kicker |
| Customer love | n/a | chat cards: print, stack, deckle | |
| Restock | S / M / L | bleed, print, deckle, cameo | the price pill is outlined, so the stamp is the one loud thing |
| Before / after | n/a | split, diptych, stack of prints | |
| Festival | S / M / L | tag, stamp, roundel, garland | |

Every template also gets:
- **Colour**: the kit's swatches only (fix pass: tint = the default ground, mid, deep), plus **Elegant / Bold**.
- **Auto-mat**: `bleed` and `garland` need a photo of 1600 px or more. A soft or ugly photo falls back to the shop's signature frame, the sheet labels it "auto", and the "Framed to look sharper" chip shows on ugly photos.

### Reels re-rendered
- `reels/offer-k1.webm` (+ `-contact.jpg`, `keys-offer-k1/`): the bigger M scalloped circle (680 px on the Reels cut, from 530).
  - It breaks out to a frame-wide hit on the drop, the end card slides up, and the loop is seamless.
- `reels/offer-k2.webm`: the ticket. Soft photo, so the ticket punches on the beat instead of breaking out.
- `reels/product-reel-k1.webm`: the scallop window opens to full bleed on the drop.
- The Collab Reel, the Before/after Reel and the phones were re-rendered in the fix pass.

### Self-check (two rounds, as a brand designer and as a shop owner)
1. **Round 1 problems:**
   - The Offer "15%" sat on the cake at M/L. Re-spaced so the number only kisses the ring.
   - The K3 oval Reel name was weak on bright green. One stronger shade now covers every frame.
   - Reel CTA and shop line fell outside the Status band. Moved.
   - Reels-cut Offer CTA crossed y 1482. Moved.
   - Price list L band crushed rows to 18 px. The band now steps down.
   - Festival / Love / How-to-order had no tagged loud element. Tagged.
   - ₹ and unit glyphs fell to 24–25.7 px. They are floored at 26.
   - A round-1 bug: the K2 love Status quote mark collided with the wordmark.
2. **Round 2 problems:**
   - The grid repeated a template per shop. Swapped in other slides.
   - The before/after colour row did nothing on the full-bleed split. It is shown on the diptych.
   - The verdict: the three grids now read as a bakery, a boutique and a bridal studio before you read a word. I would post K1 Restock, K2 New in and K3 Festival today.
3. **Open:**
   - K2 photos are still 960 px, so K2 never gets bleed or garland (auto-mat). This is honest, but a real shoot would unlock them.
   - The postmark and the deckle edge are fine detail that a 3:4 thumbnail softens.
   - The renderer is `templates2.js` (overrides), `frames.js`, `check.js`, `options.py` and `grid2.py`, all in `_renderer/`.

## The eight templates (round 2 frames)
Every template sits on the shop's own frame (table above): K1 bakery = scallops and full bleed, K2 boutique = prints, stacks, ticket, stamp, K3 mehendi = cameo ovals, deckle, roundel.
Every template has one loud element per frame. Text is never under 26 px and stays inside the safe zone. Since the fix pass, no text overlaps text or sits on a photo without a pill or shade.

### New in
4:5 carousel, 5 slides: cover, three reframes of the same photo (wide, mid, close), "How to order".
- The cover photo sits in the shop's frame on the tinted ground: K1 scallop, K2 print (the caption is on its foot), K3 cameo, Collab stack. The ground sets the mood, so a bedsheet or a counter drops out.
- Detail slides use the frame's flat cousin (cameo becomes deckle). The How-to-order slide keeps a small memory in the shop's signature frame.
- Names step down to fit, and take a third line only at a smaller size (fix pass).
- Files: `elegant/newin-k*-s1…s5.jpg`, `bold/newin-k1-bold*.jpg`, `status/newin-k*-status.jpg`, `ugly/newin-k2-ugly.jpg`, `ugly/newin-k3-ugly.jpg`, `collab/newin-c1-*.jpg`, `qa/hindi-2line-newin.jpg`, `phone/newin-k1-feed.jpg`

### Product Reel
9:16 beat Reel. Frame 0 = name + price on a ≥60% shade inside the frame, plus the CTA pill, so it reads with the sound off. A shot per beat, with whole benefit words that fade and rise.
- On the drop, a sharp photo (1600 px or more) opens the K1 scallop to full bleed and the wordmark lands. A soft photo keeps its frame and pulses on the beat.
- The end returns to frame 0 with a CTA pulse; the last frame equals frame 0.
- Files: `elegant/reel-k*-frame0.jpg`, `ugly/reel-k1-ugly.jpg`, `qa/hindi-2line-reel.jpg`, `reels/product-reel-k1*`, `reels/product-reel-c1-collab*`, `phone/reel-k1-reels.jpg`, `phone/collab-c1-reels.jpg`

### Price list
4:5 and a native 9:16 Status frame (8 rows per frame, "1/2"). It is set like a printed menu: masthead, rule, label, dotted leaders and tabular ₹ prices.
- The photo band takes the shop's frame (K2 print band, K3 deckle band). K1's 12-item menu is text only, since the band steps down when rows would set under 30 px.
- Files: `elegant/prices-k*.jpg`, `bold/prices-k3-bold.jpg`, `status/prices-k*-status.jpg`, `phone/prices-k2-feed.jpg`

### Offer
9:16 first (Status and the Reels cut), plus 4:5. A big serif number touches the frame ring and never the photo.
- Frames: K1 scalloped circle, K2 ticket (the end date is on the stub), K3 round cameo.
- Photo size S / M / L. M is about 1.3x round 1. At L the number steps down to clear the kicker (fix pass).
- Files: `elegant/offer-k*-feed.jpg`, `elegant/offer-k*-story.jpg`, `bold/offer-k2-bold-*.jpg`, `ugly/offer-k1-ugly.jpg`, `qa/hindi-2line-offer.jpg`, `reels/offer-k1*`, `reels/offer-k2*`, `phone/offer-k3-status.jpg`

### Customer love
4:5 carousel: a quote cover, then a slide of two chat cards (print, stack or deckle), then a "Your turn?" end slide with a small photo in the shop's frame.
- The chat cards carry only the words: no name, number, avatar, times or ticks (fix pass).
- The order count is the user's own, and is hidden when empty.
- Files: `elegant/love-k*-s1…s3.jpg`, `status/love-k*-status.jpg`, `phone/love-k2-feed.jpg`

### Restock
9:16 Status first, plus 4:5. The ring-text stamp (BACK / 3 LEFT / सिर्फ़ 3 बचे) is the one loud thing.
- Frames: K1 full bleed (the wordmark is on a pill), K2 tilted print, K3 deckle.
- A soft or ugly photo can't go full bleed, so it falls back to the shop's frame. The preview shows the "Framed to look sharper" chip under the wordmark.
- Files: `elegant/restock-k*-feed.jpg`, `elegant/restock-k*-story.jpg`, `status/restock-k*-status.jpg`, `ugly/restock-k1-ugly.jpg`, `ugly/restock-k3-ugly.jpg`, `qa/hindi-2line-restock.jpg`, `phone/restock-k1-status.jpg`

### Before / after
K3 only (a **MOCK pair**: one photo, recoloured).
- 4:5 split with a divider knob, plus the full "after" slide.
- A 9:16 Reel wipes on the bar-2 downbeat and wipes back for the loop. The service card is on from frame 0, and the wordmark sits on a pill.
- Options: split, diptych, stack of prints.
- Files: `elegant/ba-k3-s1.jpg`, `elegant/ba-k3-s2.jpg`, `qa/hindi-2line-ba.jpg`, `reels/before-after-k3*`, `phone/ba-k3-feed.jpg`

### Festival + order
4:5 and a Status card. Four non-arch compositions: the gift tag on a string (K1), the postage stamp with a postmark (K2), the rangoli roundel (K3), and the garland (sharp photos only).
- Motifs are line drawings in the accent. Deep ground for evening festivals.
- Files: `elegant/fest-k*.jpg`, `status/fest-k*-status.jpg`, `ugly/fest-k1-ugly.jpg`, `qa/hindi-2line-fest.jpg`, `phone/fest-k2-status.jpg`

## Other files
- `qa/`:
  - `round2-check.json`: every option combination
  - `fixpass-stills-check.json`: every still
  - `fixpass-reels-check.json`: every Reel frame
  - `long-names-*.jpg` and `long/`: the long-name states
  - `hindi-2line-*.jpg`: the 26-character Hindi QA name, set over two lines
- `grid/`: per-shop profile grids (3:4 crop) and the side-by-side sheet.
  - `grid-crop-overlay.jpg` shades what the 3:4 grid crop trims; `profile-grid-3x4.jpg` is 12 covers across the three shops (both re-rendered in the fix pass).
- `_renderer/`: the HTML/JS that draws every file (mockup tooling, not app code). Run from `_renderer/`:
  1. `python3 gen3.py && node run.js jobs-fix.json ..` (stills)
  2. `node check.js ../qa/round2-check.json`
  3. `TILES=<dir> python3 options.py jobs`, then `node run.js <dir>/jobs.json <dir>`, then `python3 options.py sheets`
  4. `python3 grid2.py`, `python3 rescue.py`, `node phone.js`
  5. `FRAMES=<dir> node video.js reels-fix.json <names>`, then `python3 keysheet.py <name> ../reels/<name>-contact.jpg <font>`
  6. `node reelcheck.js <names>`
- `CREDITS.md`: photo sources and licences.

## Looks
- **Elegant**: the kit ground (tint), or the mid or deep swatch, with ink #1B1714 and the brand colour as accent.
- **Bold**: the brand colour as ground, Paper ink, and the price pill flips to Paper.
- **Status**: a native 9:16 layout for every static template.
- **Collab**: an opaque "FREE GIFT · @neel.threads" pill at 56 px on every slide and every Reel frame, clear of the photo. The last slide is "Get the look" (where to buy, code, "gifted to me").

## Open points for the lead
- **K2 photos are still 960 px**, so K2 never gets bleed or garland. Those chips are now hidden for K2. A real shoot would unlock them.
- **The K3 Before/after is a mock pair.** Get a real same-hand pair before the pilot.
- **The ugly scenes are licensed photos, degraded.** A team phone set would be stronger proof.
- **The DA SHOULDs not taken**, listed above.

## History (round 1 and the D-A2 fix pass; superseded: the arch they describe is gone)
### Fix pass (designer D-A2, after the Design DA r1)
The DA's Template MUSTs are below, each with the files that answer it. The renderer changes are in `_renderer/` (`templates.js`, `draw.js`, `photos.js`, `copy.js`); jobs are in `gen3.py`, photos in `prep2.py`, and the rescue sheets in `rescue.py`.

- **T-M1, ugly kit on really ugly photos.** There are 7 real scenes from Unsplash: cookies on a bed, cookies on a crumpled sheet, a bowl on a bed tray, a box on a dark counter, dupattas piled under a tube light, mehendi in a dark crowded room, and hands in a dim room. Each also gets a budget-phone capture: tilt, a tube-light or bulb cast, underexposure, softness, noise and heavy JPEG.
  - What the kit does to them, visibly: the mat takes over the background, the subject is cropped 1.2 to 1.3x, and the house grade fixes the cast. The grade is an auto white balance, levels, lift and denoise; that is what `<slot>.fix.jpg` is, and the app would do it in Canvas. Then the echo blur goes behind the window. On Restock, the auto-mat switches full bleed to the arch and shows the "Framed to look sharper" chip.
  - Files:
    - `ugly/ugly-contact-sheet.jpg` (all pairs)
    - `ugly/rescue-*.jpg` (one per pair: raw photo, then the post, with the steps)
    - the posts in `ugly/*-ugly.jpg`: Product Reel K1, Offer K1, Festival K1, New in K2 and K3, Restock K1 and K3
  - Two ugly posts swap in a product name from the kit's own list so the name matches the photo:
    - New in K2: "Bandhani chanderi dupatta ₹1,850"
    - Restock K1: "Double choc cookies ₹480"
- **T-M2, Before/after shows the same subject.** K3 is one hand: the paste photo ("लगाते ही") and the same photo recoloured to a 2-day stain ("2 दिन बाद").
  - **This is a MOCK.** It is labelled as one in `photos.js` and `CREDITS.md`; no real same-hand pair could be licensed.
  - The split is now a true slider over one frame. The wordmark sits bottom-left of the "after" half, never on the divider.
  - K1 and K2 Before/after are **dropped** from the owner set: no honest pair exists.
  - Files: `elegant/ba-k3-s1.jpg`, `ba-k3-s2.jpg`, `reels/before-after-k3*`, `qa/hindi-2line-ba.jpg`.
- **T-M3, Reels.** Frame 0 of every Reel carries the name (or the offer) plus the price and the CTA pill.
  - **Product Reel** (`reels/product-reel-k1*`, `product-reel-c1-collab*`, `elegant/reel-k*-frame0.jpg`) is ONE product shot.
    - In bars 1 and 2, cuts get tighter (wide, mid, close, close, mid, detail), each with a drift.
    - On the drop the arch opens to full bleed, but only on a photo of 1600 px or more. A soft photo (K2, C1) keeps the arch and pulses on each beat.
    - At the end the arch closes back to frame 0 and the CTA pulses, then gets a sheen. The longest still moment is under 1 s.
    - The last frame equals frame 0, so the loop is seamless.
    - The arch, CTA pill and shop line fill the frame down to y 1720. The Reels export moves the pill up to the arch foot (y 1436) and drops the shop line, so the IG caption never covers them.
  - **Offer** (`reels/offer-k2*`, new `reels/offer-k1*`): the CTA pill is there from frame 0.
    - On the drop, a hi-res photo (K1) breaks out of the circle into a frame-wide hit with the number in Paper. K2's 960 px photos don't qualify, so the circle grows upward and punches on each swap instead.
    - In bar 4 an end card (date, "Order/Shop on WhatsApp", number pill, wordmark) slides up, then away to frame 0.
    - K2 now leads with the draped dupatta.
  - **Before/after K3**: the service and price card is on from frame 0.
- **T-M4, Status is its own 9:16 composition.** New in, Customer love and Festival each have a native layout (`TPL.newinS`, `loveS`, `festS`) instead of the shrunk card.
  - The shop name appears once, the post fills x 72 to 1008, and the CTA pill sits at y about 1580. Nothing is under 26 px.
  - On the Collab Status, the label is on the canvas at x 72, y 262, at full 26 px, and the creator handle appears once.
  - Files: `status/newin-k*`, `status/love-k*`, `status/fest-k*`, `collab/newin-c1-status.jpg`.
- **T-M5, 26 px minimum everywhere at 1080.**
  - Ring text is now 26 px (feed) and 32 px (Status). Latin labels fill the ring with spacing (`textLength`). Devanagari only scales and is never spaced, so the shirorekha stays joined.
  - The labels are shorter and no longer repeat the shop name (the wordmark already shows it): "FRESH TODAY · PUNE", "HAND-TIED · JAIPUR", "दुल्हन मेहंदी • लखनऊ", each said twice around the ring.
  - The price-list "1/2" is 30 px, chat timestamps 26, Before/after tags 26, the masthead month label 26.
- **Full-bleed photos are 2000 px wide** (Unsplash originals; see `CREDITS.md`). This covers the K1 cake, cookies and brownies, and the K3 bridal hands, hands and paste.
  - K2 has no licensable hi-res bandhani, so K2 never goes full bleed: Restock K2 uses the matted arch. **Flagged.**
- **SHOULDs taken:**
  - Customer love: per-chat replies and times.
  - Hindi copy: "आपका प्यार, लखनऊ से ♡", "अगली दुल्हन आप?", "सीधे हमारे व्हाट्सऐप से", and the kicker "नई डिज़ाइन".
  - Collab: one product, one name, one price (Bandhani Mul Dupatta ₹990, k2-drape) on the cover, last slide, Reel and Status.
  - The Sankranti manjha no longer crosses the headline.
  - The Hindi QA name is longer ("गुलाब पिस्ता केक, आधा किलो"), so every QA file sets two lines.
  - The Offer K2 photo is now the drape.
  - Restock K1 has a new brownie photo with dark wood under the white text.

### What changed across the round-1 critique rounds
1. Round 1 → 2: Offer number tripled in size and overlaps the circle; Customer love cover re-flowed (it had a dead middle); chat screenshots enlarged and given a reply bubble; New in captions moved to the serif; Before/after "after" slide re-flowed (title overlapped); Restock stamp got a paper edge (it vanished on indigo).
2. Round 2 → 3: Product Reel lost the muddy blurred backdrop and the endless mat; CTA moved above y 1482 and the wordmark shows only on the Status cut; Offer no longer starts at "0%"; Hindi ring text no longer stretches letter spacing (it was splitting matras); ugly photos get an automatic lift; the Collab cover label moved off the product name; the creator's last slide is no longer a shop's "How to order".
3. Photos: the boutique kit moved from block-print kurtas to bandhani dupattas because that is what licensed photos exist for; copy follows.

