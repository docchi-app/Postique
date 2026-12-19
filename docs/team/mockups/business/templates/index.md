# Business templates: mockups (designer D-A)

Phone-real mockups of the eight R1 Business templates (features/business.md, briefs in research/shovel-da.md §9). Not app code.
Kits are fictional: **K1** Gulmohar Bakes (Pune, Hinglish, deep rose), **K2** Neel Threads (Jaipur, English, indigo), **K3** मेहर स्टूडियो (Lucknow, Hindi, henna green), **C1** @riya.wears × Neel Threads (Collab, free gift).

All exports are 1080 wide (4:5 = 1080x1350, 9:16 = 1080x1920), JPEG q90. Phone composites are 390 px wide at 2x (780x1688).
Rendered with HTML/CSS in headless Chromium from `_renderer/` (fonts from Google Fonts; photos from `CREDITS.md`). Three critique rounds; the main fixes are listed at the end.

## Start here
- `grid/profile-grid-3x4.jpg`: 12 covers as a shop profile grid (3:4 crop). Does it look like one shop per kit?
- `phone/`: each template in context (feed post, Status, Reels UI).
- `reels/*.webm`: the three beat Reels plus the Collab Reel, cut to our own beats (sound on).
- `ugly/ugly-contact-sheet.jpg`: real ugly photos (bed, dark room, clutter) as taken next to what the kit makes of them.

## Fix pass (designer D-A2, after the Design DA)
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

## Round 2: frames and options (designer D-A3)
Owner feedback: the arch on every post made three shops look like one, and the Offer photo circle was too small. Users need **controlled** options: no free resize.
Everything below is re-rendered **in place** (`elegant/`, `status/`, `bold/`, `collab/`, `ugly/`, `qa/`, `grid/`, three Reels). New files are in `options/`.

### Start here
- `grid/profile-grids-3-shops.jpg`: the three shop grids side by side (3:4 crop on a 390 px phone). One grid per shop is in `grid/profile-grid-k1.jpg`, `-k2`, `-k3`.
- `options/<template>-options.jpg`: one contact sheet per template.
  - Row 1 is each shop's default. The rows after it change one knob at a time: photo size, frame shape, colour swatch and Bold.
  - Every tile carries its rule result: min px, safe zone, number of loud things.
- `qa/round2-check.json`: **every** option combination rendered and checked, with **2,880 of 2,880 passing**.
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
- **Colour**: the kit's swatches only (tint = the default ground, paper, stone, blush, deep), plus **Elegant / Bold**.
- **Auto-mat**: `bleed` and `garland` need a photo of 1600 px or more. A soft or ugly photo falls back to the shop's signature frame, the sheet labels it "auto", and the "Framed to look sharper" chip shows on ugly photos.

### Reels re-rendered
- `reels/offer-k1.webm` (+ `-contact.jpg`, `keys-offer-k1/`): the bigger M scalloped circle (680 px on the Reels cut, from 530).
  - It breaks out to a frame-wide hit on the drop, the end card slides up, and the loop is seamless.
- `reels/offer-k2.webm`: the ticket. Soft photo, so the ticket punches on the beat instead of breaking out.
- `reels/product-reel-k1.webm`: the scallop window opens to full bleed on the drop.
- **Not re-rendered:** `product-reel-c1-collab.webm`, `before-after-k3.webm` and the `phone/` composites still show round 1. The C1 frame 0 still (`collab/`) is current.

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

## The eight templates
### New in
4:5 carousel, 5 slides: arch cover, three reframes of the same photo (wide, mid, close), "How to order".
- The product sits in an arch on a tinted mat: the mat, not the photo's background, sets the mood, so a bedsheet or a kitchen counter drops out.
- One loud thing per slide: the price pill on the cover, a 64 px accent rule on details, the first numeral on "How to order".
- Detail captions are set in the display serif, not body sans, so the carousel reads like a menu card, not a form.

Files:
- Elegant: `newin-k1-s1.jpg`, `newin-k1-s2.jpg`, `newin-k1-s3.jpg`, `newin-k1-s4.jpg`, `newin-k1-s5.jpg`, `newin-k2-s1.jpg`, `newin-k2-s2.jpg`, `newin-k2-s3.jpg`, `newin-k2-s4.jpg`, `newin-k2-s5.jpg`, `newin-k3-s1.jpg`, `newin-k3-s2.jpg`, `newin-k3-s3.jpg`, `newin-k3-s4.jpg`, `newin-k3-s5.jpg`
- Bold: `newin-k1-bold-s5.jpg`, `newin-k1-bold.jpg`
- Status (9:16): `newin-k1-status.jpg`, `newin-k2-status.jpg`, `newin-k3-status.jpg`
- Ugly photo: `newin-k2-ugly.jpg`, `newin-k3-ugly.jpg`
- Collab: `newin-c1-s1.jpg`, `newin-c1-s2.jpg`, `newin-c1-s3.jpg`, `newin-c1-s4.jpg`, `newin-c1-s5.jpg`, `newin-c1-status.jpg`
- Hindi 2-line QA: `hindi-2line-newin.jpg`
- Phone: `newin-k1-feed.jpg`

### Product Reel
9:16 beat Reel. Frame 0 = name + price in the arch (reads with sound off); a shot per beat; on the drop the arch opens to full bleed, the price pill springs and the logo lands; the end returns to frame 0 plus a CTA.
- "One photo, many shots": each photo gets a wide and a 1.35x beat, so 4 photos read as a shoot, not a slideshow.
- Benefit words replace the name during the build, centred on REELS_CX; Hindi words fade in whole, since typing them letter by letter breaks conjuncts.
- Ugly photos never go full bleed: the arch stays and just zooms on the drop.

Files:
- Elegant: `reel-k1-frame0.jpg`, `reel-k2-frame0.jpg`, `reel-k3-frame0.jpg`
- Ugly photo: `reel-k1-ugly.jpg`
- Hindi 2-line QA: `hindi-2line-reel.jpg`
- Phone: `collab-c1-reels.jpg`, `reel-k1-reels.jpg`

### Price list
4:5 (one slide) and a native 9:16 Status frame (8 rows per frame, "1/2").
- Set like a printed menu: centred masthead, rule, label, dotted leaders, tabular ₹ prices, accent dashes only on section heads.
- K1 is the 12-item stress test with no photo band; K2/K3 have a 936x300 photo band on top.
- Rows size from the space left, so 6 or 12 items both fill the page without a gap or a squeeze.

Files:
- Elegant: `prices-k1.jpg`, `prices-k2.jpg`, `prices-k3.jpg`
- Bold: `prices-k3-bold.jpg`
- Status (9:16): `prices-k1-status.jpg`, `prices-k2-status.jpg`, `prices-k3-status.jpg`
- Phone: `prices-k2-feed.jpg`

### Offer
9:16 first (Status, plus the Reel cut) and 4:5. A huge serif number overlaps a matted circle window, inside a 2 px hairline frame in the accent.
- The hairline frame replaces the red starburst: it is the one loud thing and keeps the post calm enough to sit on a shop grid.
- The number is the hero at 380-400 px; "OFF" is a small tracked superscript, "छूट" is set full in Tiro Devanagari.
- Changed from the brief: the number does not roll up from 0, because frame 0 must already read; it settles from 104% instead.

Files:
- Elegant: `offer-k1-feed.jpg`, `offer-k1-story.jpg`, `offer-k2-feed.jpg`, `offer-k2-story.jpg`, `offer-k3-feed.jpg`, `offer-k3-story.jpg`
- Bold: `offer-k2-bold-feed.jpg`, `offer-k2-bold-story.jpg`
- Ugly photo: `offer-k1-ugly.jpg`
- Hindi 2-line QA: `hindi-2line-offer.jpg`
- Phone: `offer-k3-status.jpg`

### Customer love
4:5 carousel: quote cover, a slide of two chat screenshots on paper cards, "Your turn?" end slide.
- The cover is type only: a big accent quote mark, a handwritten header with the city, the review in the display serif, the counter the owner types in.
- The chat cards are cropped below the name bar (no name, no number, no avatar) and tilted -2° / +1.5° like prints on a table.
- This is the photo-free job in the Today rotation: it still looks rich on a day with no new photo.

Files:
- Elegant: `love-k1-s1.jpg`, `love-k1-s2.jpg`, `love-k1-s3.jpg`, `love-k2-s1.jpg`, `love-k2-s2.jpg`, `love-k2-s3.jpg`, `love-k3-s1.jpg`, `love-k3-s2.jpg`, `love-k3-s3.jpg`
- Status (9:16): `love-k1-status.jpg`, `love-k2-status.jpg`, `love-k3-status.jpg`
- Phone: `love-k2-feed.jpg`

### Restock
9:16 Status first, plus 4:5. A full-bleed photo with a ring-text stamp (BACK / 3 LEFT / सिर्फ़ 3 बचे).
- The stamp is the one loud thing: accent disc, paper edge, ring text in the label face; it lands with a spring.
- Ring text scales its font to fill the circle and never stretches letter spacing, so the Hindi shirorekha stays joined.
- Ugly photos switch to the arch on the ground with an echo blur behind it; the copy moves under the arch.

Files:
- Elegant: `restock-k1-feed.jpg`, `restock-k1-story.jpg`, `restock-k2-feed.jpg`, `restock-k2-story.jpg`, `restock-k3-feed.jpg`, `restock-k3-story.jpg`
- Status (9:16): `restock-k1-status.jpg`, `restock-k2-status.jpg`, `restock-k3-status.jpg`
- Ugly photo: `restock-k1-ugly.jpg`, `restock-k3-ugly.jpg`
- Hindi 2-line QA: `hindi-2line-restock.jpg`
- Phone: `restock-k1-status.jpg`

### Before / after
4:5 carousel (split + full "after" slide) and a 9:16 Reel with a wipe on the bar-2 downbeat.
- The split has a 4 px paper divider and a knob, so it reads as "swipe" even as a still.
- K3 shows paste (लगाते ही) and colour 2 days later (2 दिन बाद), the before/after mehendi artists actually post; K2 shows dye vat to dupatta.
- In the Reel the service card holds through the drop, and the wipe runs back in the last half bar so the loop is seamless.

Files:
- Elegant: `ba-k3-s1.jpg`, `ba-k3-s2.jpg` (K1/K2 dropped in the fix pass: no honest same-subject pair)
- Hindi 2-line QA: `hindi-2line-ba.jpg`
- Phone: `ba-k3-feed.jpg`

### Festival + order
4:5 and a Status card. The product sits in a jharokha window inside a 2 px accent keyline with an occasion motif.
- Motifs are line drawings in the accent (Christmas stars and a dotted garland, Sankranti kites and manjha, a toran with diyas for New Year), never clip art.
- Deep ground for evening festivals (Christmas, New Year), paper for day ones (Sankranti).
- The order line and the WhatsApp number sit right under the greeting: it is a sales post, not a greeting card.

Files:
- Elegant: `fest-k1.jpg`, `fest-k2.jpg`, `fest-k3.jpg`
- Status (9:16): `fest-k1-status.jpg`, `fest-k2-status.jpg`, `fest-k3-status.jpg`
- Ugly photo: `fest-k1-ugly.jpg`
- Hindi 2-line QA: `hindi-2line-fest.jpg`
- Phone: `fest-k2-status.jpg`

Reels:
- `reels/product-reel-k1.webm` (720x1280 VP9 + Opus), key frames `reels/product-reel-k1-contact.jpg`, 1080-wide frames in `reels/keys-product-reel-k1/` (7 files, named `<ms>__<moment>.jpg`)
- `reels/product-reel-c1-collab.webm` (720x1280 VP9 + Opus), key frames `reels/product-reel-c1-collab-contact.jpg`, 1080-wide frames in `reels/keys-product-reel-c1-collab/` (6 files, named `<ms>__<moment>.jpg`)
- `reels/before-after-k3.webm` (720x1280 VP9 + Opus), key frames `reels/before-after-k3-contact.jpg`, 1080-wide frames in `reels/keys-before-after-k3/` (5 files, named `<ms>__<moment>.jpg`)
- `reels/offer-k2.webm` and `reels/offer-k1.webm` (720x1280 VP9 + Opus), key frames `reels/offer-k*-contact.jpg`, 1080-wide frames in `reels/keys-offer-k*/`

| Reel | Beat (music/v1) | Cut | Structure |
|---|---|---|---|
| Product Reel K1 | Chai Break, 90 BPM | 24.00 s + 10.67 s (4 bars) | bars 1-2 build (shot per beat, 3 words), bar 3 drop at the track's second drop (29.33 s), bar 4 end = frame 0 + CTA |
| Product Reel C1 | Desi Swag, 104 BPM | 25.38 s + 9.23 s | same, with the FREE GIFT · @neel.threads label on every frame |
| Before/after K3 | Rooftop Tabla, 94 BPM | 17.88 s + 10.21 s | wipe on the bar-2 downbeat, card from the drop (bar 3), wipe back in the last half bar |
| Offer K2 / K1 | Dhol Bounce, 124 BPM | 25.16 s + 7.74 s | frame 0 has the CTA; sheen at 1 s; drop (bar 2): K1 breaks out to a frame-wide photo, K2 (soft) grows the circle; photo swap every 2 beats; bar 4: CTA end card slides up and away to frame 0 |

## Other files
- `grid/grid-crop-overlay.jpg`: covers with the part the 3:4 grid crop trims shaded red (4:5 loses 34 px each side; 9:16 keeps y 240-1680). Nothing that matters is trimmed.
- `grid/profile-grid-3x4.jpg`: the cropped covers as a profile grid.
- `qa/`: the brief's Hindi QA name "गुलाब पिस्ता केक" on six templates (matras and conjuncts intact, no tracking).
- `ugly/ugly-contact-sheet.jpg` and `ugly/rescue-*.jpg`: raw ugly photo → template, with what the kit did (7 pairs).
- `phone/`: `ba-k3-feed.jpg`, `collab-c1-feed.jpg`, `collab-c1-reels.jpg`, `fest-k2-status.jpg`, `love-k2-feed.jpg`, `newin-k1-feed.jpg`, `offer-k3-status.jpg`, `prices-k2-feed.jpg`, `reel-k1-reels.jpg`, `restock-k1-status.jpg`
- `_renderer/`: the HTML/JS used to draw every file here (mockup tooling, not app code). Run from `_renderer/`: `python3 prep2.py`, `python3 gen3.py`, `node run.js jobs-fix.json ..`, `FRAMES=/tmp/f node video.js reels-fix.json`, `python3 rescue.py`, `node phone.js`, `python3 grid.py`.
- `CREDITS.md`: photo sources and licences.

## Looks
- **Elegant** (Paper look): ground = brand colour tinted to L 0.96, ink #1B1714, accent = brand colour. Deep look on the Christmas and New Year festival posts.
- **Bold** (3 templates, one per kit): New in K1, Offer K2, Price list K3. Ground = brand colour, ink = Paper, the price pill flips to Paper.
- **Status**: native 9:16 for all five static templates (fix pass; the generic card adapter is no longer used).
- **Collab**: the label pill "FREE GIFT · @neel.threads" (Label 26, Paper on 85% Ink) on every slide and every Reel frame; the last slide becomes "Get the look" (where to buy, code, "gifted to me").

## What changed across the critique rounds
1. Round 1 → 2: Offer number tripled in size and overlaps the circle; Customer love cover re-flowed (it had a dead middle); chat screenshots enlarged and given a reply bubble; New in captions moved to the serif; Before/after "after" slide re-flowed (title overlapped); Restock stamp got a paper edge (it vanished on indigo).
2. Round 2 → 3: Product Reel lost the muddy blurred backdrop and the endless mat; CTA moved above y 1482 and the wordmark shows only on the Status cut; Offer no longer starts at "0%"; Hindi ring text no longer stretches letter spacing (it was splitting matras); ugly photos get an automatic lift; the Collab cover label moved off the product name; the creator's last slide is no longer a shop's "How to order".
3. Photos: the boutique kit moved from block-print kurtas to bandhani dupattas because that is what licensed photos exist for; copy follows.

## Open points for the lead (after the fix pass)
- **K2 photos are still 960 px**, because no licensable hi-res bandhani was found. K2 stays matted and never goes full bleed. A real shop's own photos (or a shoot) would fix this.
- **The K3 Before/after is a mock pair** (one photo, recoloured). Before the pilot, get a real same-hand pair from a mehendi artist.
- **The ugly scenes are licensed photos, degraded.** They are real beds, rooms and clutter, but staged by photographers. Before the owner review, a team phone set (a steel counter under a tube light) would be stronger proof.
- **The very dark K3 scene stays grainy after the fix.** The grade lifts it honestly; it does not invent detail.
