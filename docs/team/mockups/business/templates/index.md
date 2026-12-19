# Business templates: mockups (designer D-A)

Phone-real mockups of the eight R1 Business templates (features/business.md, briefs in research/shovel-da.md §9). Not app code.
Kits are fictional: **K1** Gulmohar Bakes (Pune, Hinglish, deep rose), **K2** Neel Threads (Jaipur, English, indigo), **K3** मेहर स्टूडियो (Lucknow, Hindi, henna green), **C1** @riya.wears × Neel Threads (Collab, free gift).

All exports are 1080 wide (4:5 = 1080x1350, 9:16 = 1080x1920), JPEG q90. Phone composites are 390 px wide at 2x (780x1688).
Rendered with HTML/CSS in headless Chromium from `_renderer/` (fonts from Google Fonts; photos from `CREDITS.md`). Three critique rounds; the main fixes are listed at the end.

## Start here
- `grid/profile-grid-3x4.jpg`: 12 covers as a shop profile grid (3:4 crop). Does it look like one shop per kit?
- `phone/`: each template in context (feed post, Status, Reels UI).
- `reels/*.webm`: the three beat Reels plus the Collab Reel, cut to our own beats (sound on).
- `ugly/ugly-contact-sheet.jpg`: each template with a bad photo: the photo as taken next to what the template makes of it.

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
- Ugly photo: `newin-k1-ugly.jpg`, `newin-k3-ugly.jpg`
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
- Ugly photo: `prices-k2-ugly.jpg`
- Phone: `prices-k2-feed.jpg`

### Offer
9:16 first (Status, plus the Reel cut) and 4:5. A huge serif number overlaps a matted circle window, inside a 2 px hairline frame in the accent.
- The hairline frame replaces the red starburst: it is the one loud thing and keeps the post calm enough to sit on a shop grid.
- The number is the hero at 380-400 px; "OFF" is a small tracked superscript, "छूट" is set full in Tiro Devanagari.
- Changed from the brief: the number does not roll up from 0, because frame 0 must already read; it settles from 104% instead.

Files:
- Elegant: `offer-k1-feed.jpg`, `offer-k1-story.jpg`, `offer-k2-feed.jpg`, `offer-k2-story.jpg`, `offer-k3-feed.jpg`, `offer-k3-story.jpg`
- Bold: `offer-k2-bold-feed.jpg`, `offer-k2-bold-story.jpg`
- Ugly photo: `offer-k3-ugly.jpg`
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
- Ugly photo: `love-k1-ugly.jpg`
- Phone: `love-k2-feed.jpg`

### Restock
9:16 Status first, plus 4:5. A full-bleed photo with a ring-text stamp (BACK / 3 LEFT / सिर्फ़ 3 बचे).
- The stamp is the one loud thing: accent disc, paper edge, ring text in the label face; it lands with a spring.
- Ring text scales its font to fill the circle and never stretches letter spacing, so the Hindi shirorekha stays joined.
- Ugly photos switch to the arch on the ground with an echo blur behind it; the copy moves under the arch.

Files:
- Elegant: `restock-k1-feed.jpg`, `restock-k1-story.jpg`, `restock-k2-feed.jpg`, `restock-k2-story.jpg`, `restock-k3-feed.jpg`, `restock-k3-story.jpg`
- Status (9:16): `restock-k1-status.jpg`, `restock-k2-status.jpg`, `restock-k3-status.jpg`
- Ugly photo: `restock-k2-ugly.jpg`
- Hindi 2-line QA: `hindi-2line-restock.jpg`
- Phone: `restock-k1-status.jpg`

### Before / after
4:5 carousel (split + full "after" slide) and a 9:16 Reel with a wipe on the bar-2 downbeat.
- The split has a 4 px paper divider and a knob, so it reads as "swipe" even as a still.
- K3 shows paste (लगाते ही) and colour 2 days later (2 दिन बाद), the before/after mehendi artists actually post; K2 shows dye vat to dupatta.
- In the Reel the service card holds through the drop, and the wipe runs back in the last half bar so the loop is seamless.

Files:
- Elegant: `ba-k1-s1.jpg`, `ba-k1-s2.jpg`, `ba-k2-s1.jpg`, `ba-k2-s2.jpg`, `ba-k3-s1.jpg`, `ba-k3-s2.jpg`
- Ugly photo: `ba-k3-ugly.jpg`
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
- `reels/offer-k2.webm` (720x1280 VP9 + Opus), key frames `reels/offer-k2-contact.jpg`, 1080-wide frames in `reels/keys-offer-k2/` (7 files, named `<ms>__<moment>.jpg`)

| Reel | Beat (music/v1) | Cut | Structure |
|---|---|---|---|
| Product Reel K1 | Chai Break, 90 BPM | 24.00 s + 10.67 s (4 bars) | bars 1-2 build (shot per beat, 3 words), bar 3 drop at the track's second drop (29.33 s), bar 4 end = frame 0 + CTA |
| Product Reel C1 | Desi Swag, 104 BPM | 25.38 s + 9.23 s | same, with the FREE GIFT · @neel.threads label on every frame |
| Before/after K3 | Rooftop Tabla, 94 BPM | 17.88 s + 10.21 s | wipe on the bar-2 downbeat, card from the drop (bar 3), wipe back in the last half bar |
| Offer K2 | Dhol Bounce, 124 BPM | 23.23 s + 7.74 s | number settles at 0 s, sheen at 1.2 s, the drop (bar 2) pulses the number and swaps the circle photo each bar, last bar returns to photo 1 |

## Other files
- `grid/grid-crop-overlay.jpg`: covers with the part the 3:4 grid crop trims shaded red (4:5 loses 34 px each side; 9:16 keeps y 240-1680). Nothing that matters is trimmed.
- `grid/profile-grid-3x4.jpg`: the cropped covers as a profile grid.
- `qa/`: the brief's Hindi QA name "गुलाब पिस्ता केक" on six templates (matras and conjuncts intact, no tracking).
- `ugly/ugly-contact-sheet.jpg`: raw ugly photo → template, for all nine ugly renders.
- `phone/`: `ba-k3-feed.jpg`, `collab-c1-feed.jpg`, `collab-c1-reels.jpg`, `fest-k2-status.jpg`, `love-k2-feed.jpg`, `newin-k1-feed.jpg`, `offer-k3-status.jpg`, `prices-k2-feed.jpg`, `reel-k1-reels.jpg`, `restock-k1-status.jpg`
- `_renderer/`: the HTML/JS used to draw every file here (mockup tooling, not app code; paths point at a scratch folder).
- `CREDITS.md`: photo sources and licences.

## Looks
- **Elegant** (Paper look): ground = brand colour tinted to L 0.96, ink #1B1714, accent = brand colour. Deep look on the Christmas and New Year festival posts.
- **Bold** (3 templates, one per kit): New in K1, Offer K2, Price list K3. Ground = brand colour, ink = Paper, the price pill flips to Paper.
- **Status**: native 9:16 for Price list and Restock; the generic adapter (card at 840 wide, name at y 262, CTA pill at y 1560) for New in, Customer love, Festival and the Collab cover.
- **Collab**: the label pill "FREE GIFT · @neel.threads" (Label 26, Paper on 85% Ink) on every slide and every Reel frame; the last slide becomes "Get the look" (where to buy, code, "gifted to me").

## What changed across the critique rounds
1. Round 1 → 2: Offer number tripled in size and overlaps the circle; Customer love cover re-flowed (it had a dead middle); chat screenshots enlarged and given a reply bubble; New in captions moved to the serif; Before/after "after" slide re-flowed (title overlapped); Restock stamp got a paper edge (it vanished on indigo).
2. Round 2 → 3: Product Reel lost the muddy blurred backdrop and the endless mat; CTA moved above y 1482 and the wordmark shows only on the Status cut; Offer no longer starts at "0%"; Hindi ring text no longer stretches letter spacing (it was splitting matras); ugly photos get an automatic lift; the Collab cover label moved off the product name; the creator's last slide is no longer a shop's "How to order".
3. Photos: the boutique kit moved from block-print kurtas to bandhani dupattas because that is what licensed photos exist for; copy follows.

## Open points for the lead
- **Status adapter** (New in, Customer love, Festival) is a clean card on the ground, but it is still a shrink. If the owner fails 2 of 5, draw those three natively (§12).
- **Ugly set** is real photos degraded (dark, soft, noisy, colour cast, tilt). No licensed "product on a bedsheet" photo was found; the nearest are the henna hand on a patterned cloth (K3) and the cluttered fabric shelves (K2).
- **Photo sharpness**: sources are 960 px thumbnails (Wikimedia limits); full-bleed frames are upscaled and a little soft. The layouts are not affected.
- **K3 Before/after** uses two different hands (paste and colour). A real artist would shoot the same hand.
