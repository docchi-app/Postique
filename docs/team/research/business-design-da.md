# Business mockups: Design DA (lead #13)

Reviewed 2026-12-19. Templates `design/business-templates` @ 946db71, screens `design/business-screens` @ 8de483a.
Method: every still, board and phone shot looked at; the 4 webm Reels cut into 1 fps strips (ffmpeg) plus the key frames; renderer source read where a size was in doubt.
Bar: "top notch on a real phone", and "would a Pune baker, a Jaipur boutique or a Lucknow mehendi artist post this today instead of a Canva or Brands.live post?"

**Verdict.** The templates are a real step up from Canva and Brands.live on *taste*: calm grids, a serif with Indian warmth, Hindi that is set properly. But they are not yet proof of the two things that sell Postique to a shop: that a **bad photo** comes out looking good, and that a **Reel** is more than a still with a soundtrack. The screens are tidy UI, but the feed was drawn before the templates existed. It shows other designs, invented data and non-product photos, so the owner would be judging two different products. Fix the MUSTs below before the owner sees either set.

## Lead's notes, checked
1. **Ugly photos are only degraded clean photos. TRUE.** All nine in `ugly/ugly-contact-sheet.jpg` are clean stock shots with noise, blur or a colour cast added. None is on a bedsheet, a steel counter under a tube light, or a cluttered floor. The kit is barely shown working: there is no echo fill except Restock's plain arch, the house grade does not fix the blue cast (`newin-k1-ugly.jpg`), and `love-k1-ugly.jpg` just puts the photo in a small arch on the end slide.
2. **The auto Status version is a shrunken card. TRUE, and worse than it looks.**
   - The shop name appears twice (`status/newin-k1-status.jpg`, `love-*`, `fest-*`). On `phone/restock-k1-status.jpg` it appears three times: the WhatsApp header, the pill and the ring text.
   - The card is scaled to 0.78, so the 26 px labels inside it render at about 20 px: "NEW IN · DECEMBER", "18 ORDERS THIS WEEK", and the Collab label in `collab/newin-c1-status.jpg`. That breaks the 26 px minimum text size and the ASCI legibility intent.
   - There is an empty band of about 280 px under the CTA.
3. **The 960 px sources look soft. TRUE.** You can see it on the full-bleed Restock (all 3 kits), on the close crops of New in (`newin-k1-s4.jpg`, `collab/newin-c1-s3/s4.jpg`) and on the Reel drop frames.
4. **The screens' "before" feed has broken-looking placeholders. TRUE, and the "after" feeds are worse.** See S-M1.

## TEMPLATES

### MUST (T-M1..T-M5)
**T-M1. Prove the ugly-photo kit on real ugly photos.**
- Files: `ugly/*`, `ugly/ugly-contact-sheet.jpg`.
- Shoot or source 6–12 photos that really are ugly: a cake on a bedsheet, a dupatta on a bed, a hand under a tube light, a steel counter, a dark kitchen, a phone-shadowed shot. A team member's phone is fine. Use our own photos, not licensed ones.
- Render each through New in, Product Reel, Restock and Offer.
- Show all of the kit working, visibly:
  - the mat taking over the background
  - the subject crop of 1.15–1.3×
  - the house grade fixing the cast
  - the echo blur behind the window
  - auto-mat switching full-bleed Restock to the arch, with the "Framed to look sharper" chip
- Put each before → after pair side by side. This is the single image that sells the product against Canva, and right now it is missing.

**T-M2. Before/after must show the same subject in both halves.**
- Files: `elegant/ba-k1-s1.jpg`, `ba-k2-s1.jpg`, `ba-k3-s1/s2.jpg`, `reels/before-after-k3*`.
- K1 shows raw dough on a mat next to *different* baked cookies. K2 shows teal shibori next to *different* blue bandhani. K3 shows two different hands; the "after" hand wears rings and is a different pose.
- To any viewer, all three read as two unrelated photos, which is exactly the "fake" signal a mehendi artist's audience punishes.
- Fix: source or shoot one true pair per kit: the same hand as paste and then as stain, the same cake as base and then decorated. If no pair exists, drop K1 and K2 Before/after from the owner set rather than show a false one.
- Also, the shop wordmark straddles the divider at x 540 (`ba-k1-s1`, `ba-k2-s1`, `ba-k3-s1`). Move it to the bottom-left of the "after" half, or onto a pill.

**T-M3. Reels: frame 0 must sell with the sound off, and they must stop reading as slideshows.**
- **Before/after K3** (`keys-before-after-k3/00000__f0-before.jpg`): frame 0 is only a hand plus a tiny "लगाते ही" pill. It has no service name, no price and no hook, which breaks §9.0 and §12.
  - Fix: put the service + price card on frame 0. The wipe still reveals the result.
- **Offer K2** (`offer-k2.webm`, 7.7 s): the composition never changes; only the circle photo swaps. It has **no CTA at all** (the still `offer-k2-story.jpg` has one), and the bottom 30% is empty.
  - Fix: keep the CTA pill from frame 0.
  - On the drop, let the photo break out of the circle to a full-bleed or half-frame hit on photos that pass quality.
- **Product Reel K1** (`product-reel-k1.webm`):
  - The arch fills only the top two-thirds, and the bottom ~25% is empty pink in every frame (a Status viewer sees that band).
  - From about 6 s to 10.7 s the frame is almost static: drop, settle, then end, all on the same photo.
  - The "Brown Butter Cookies" are four *different* cookies from four bakeries (CREDITS: Crumbl, Milfey, Ikigai, a school class). That is a slideshow of stock photos, the §12 failure.
  - Fix: use 4 shots of *one* product (in the app the user gives 4 photos of the same thing; mock that).
  - Shorten the hold after the drop to 1 bar, and give the end CTA a pill. Right now it is plain 26 px text, weaker than the stills.
- Owner check: watch each webm on a phone with the sound muted before showing it.

**T-M4. The auto Status adapter needs its own composition, as the §12 pre-mortem demands.**
- Files: `status/newin-*`, `love-*`, `fest-*`, `collab/newin-c1-status.jpg`.
- Drop the outer shop name; the card already carries it.
- Scale the card to fill x 72–1008 (that is 936 wide, not 840), so the inner labels stay ≥ 26 px.
- Move the CTA pill to y ~1560 and remove the empty band under it.
- For the Collab Status, re-place the label at x 72, y 262 *on the canvas*, at full 26 px, not inside the scaled card.
- Since the designer already flags this as "still a shrink", run the 2-of-5 test now. The likely result: draw native 9:16 for New in and Customer love; keep the adapter for Festival only.

**T-M5. Sizes below the 26 px minimum.** All from `_renderer/templates.js`:
- Restock ring text is 22 px on feed (line 295). The Hindi ring "मेहर स्टूडियो · लखनऊ · दुल्हन मेहंदी" on `restock-k3-feed.jpg` is barely legible.
- The Price list "1/2" is 24 px (line 187).
- WhatsApp timestamps are 22 px.
- Fix: ring text ≥ 26 px with fewer words ("GULMOHAR BAKES · PUNE"), and page counter ≥ 26.

### SHOULD
- **Customer love looks fabricated.**
  - All chat cards use the same hard-coded times (9:41 / 9:42 / 9:58 pm, templates.js:233).
  - Both K1 cards end with the identical reply "Thank youuu, so happy 🥹". Both K3 cards end with "बहुत शुक्रिया! 🙏".
  - Real input is a dark-mode WhatsApp screenshot with a doodle wallpaper and a status bar. Mock at least one card from a real-looking dark screenshot crop, because that is what sellers have.
  - Vary the replies and the times.
- **Hindi wording that reads as translated English:**
  - "लखनऊ से प्यारे शब्द" → "लखनऊ की दुल्हनों ने कहा ♡" or "आपका प्यार, लखनऊ से"
  - "अब आपकी बारी?" → "अगली दुल्हन आप?" / "आप भी बुक करें"
  - "सच्चे ऑर्डर, सच्ची बातें" → "सीधे हमारे व्हाट्सऐप से"
  - The "नया आया" kicker on a *service* (bridal mehendi) → "नई डिज़ाइन" or "इस सीज़न"
- **Product and copy consistency inside the Collab set.**
  - The cover says "Indigo Bandhani Dupatta" but shows a purple/red/green bandhani.
  - The C1 Reel sells "Bandhani Mul Dupatta ₹990".
  - The last slide sells "Indigo bandhani dupatta ₹1,450".
  - Pick one product, one name and one price.
- **The New in detail slides 2–4 are the same photo zoomed three times** (`newin-k1-s2..s4`, `newin-k3-s2..s4`, collab). On a phone this reads as a repeat, not "many shots", and the 960 px sources go soft at the close crop.
  - Show the default as "use up to 4 of your photos; reframe only when there is 1", and mock the 3-photo case.
- **The Sankranti kite string crosses the headline** (`elegant/fest-k2.jpg`: the dotted manjha runs through the "H" of "Happy"). Clip the motif to outside the text box.
- **The Hindi 2-line QA is mostly 1-line.** `qa/hindi-2line-reel/offer/restock/ba/fest.jpg` set "गुलाब पिस्ता केक" on one line, so the 2-line case that clips matras is only tested on New in. Force 2 lines (narrower box or a longer name).
- **Prices K3 Status rows look smaller than K1 Status** (`status/prices-k3-status.jpg` vs `prices-k1-status.jpg`). Check that Hindi rows get the brief's 1.1×, not less.
- **Swap the Offer K2 photo** for one that reads as a product: the bandhani texture in a circle reads as "fabric", not "dupatta". Use the draped dupatta (`k2-drape`).
- **Run the brand contrast check on Restock K1**, where white text sits on the brownie and powdered sugar: halo or deepen the shade.

### LATER
- Higher-res sources (≥ 2000 px, Unsplash/Pexels originals) for the owner review page. 960 px thumbnails undersell full-bleed.
- A Bold look for every template, not 3. The pilot will measure Bold against Elegant (§12), so both must exist.
- An Offer "loud" variant with a price-strike for Diwali-season sellers, who expect more noise than this.

## SCREENS

### MUST (S-M1..S-M3)
**S-M1. Redraw every template card in the screens from D-A's templates and the same kit data.** Files: `08`–`14`, `16`–`21`, `23`, `25`–`29`, boards `30`, `31`, `33`.
- The feed cards are D-B's own placeholder designs and do not match the templates the owner will see next to them:
  - Offer: left "10% off" with a circle bottom-right, against D-A's centred number in a hairline frame.
  - Restock: "BACK IN STOCK" disc on paper, against D-A's full-bleed photo with a ring stamp.
  - Festival + Today: a circle window, against D-A's jharokha arch.
  - Price list: small rows in a large empty card, against D-A's rows that fill the page.
- The kit data differs between the sets:
  - K1 price list: screens have Red velvet ₹1,250, Rose pistachio and Pineapple. Templates have Red velvet ₹1,150, Gulkand pista and Lotus Biscoff.
  - Brand handle: `@neelthreads` in screens, `@neel.threads` in templates.
  - Product: "Indigo dabu dupatta" in screens, "Bandhani" in templates.
  - Offer: K2 "All block prints" in screens, "on every bandhani dupatta" in templates.
- Fix: render the cards from `templates/_renderer` (or paste in D-A's exports) and use one shared kit file for both sets.

**S-M2. Honest data: remove the invented and broken values.** The screens' own rule ("day 1: no card shows prices or product names they never typed") is broken in its own feeds.
- **Before feed** (`08-feed-before.png`, `30`): "Product name", "₹000", "00% off", "LOGO / Your shop" read as broken, not as samples.
  - Use honest sample content with a visible "Sample" tag, the way Canva shows template text, or empty slots that say "Your photo" and "Your price".
- **After feeds** (`12`, `13`, `14`, `30`), invented values:
  - stock: "Sirf 6 boxes bache", "Only 6 left"
  - offers: "10% off Brownie boxes", "15% छूट", "20% off All block prints"
  - prices: "Indigo dabu kurta ₹1,850"
  - dates: "Order by 22/23 Dec"
  - product names: "Truffle cake, aaj fresh"
  - Fix: every value either comes from setup or shows an "Add offer" / "Add price" pill, like the Price list card already does.
- **Non-product photos sold as products:**
  - K1 Restock "Fudge brownies" is a cup of tea.
  - K1 Offer is a café interior.
  - K2 Restock "Indigo dupattas" is a Jaipur arch corridor.
  - K2 Festival is a blue door.
  - K3 Before/after "before" is a black-and-white fist bump.
  - Use the kit's own product photos (D-A's slots).
- **`28-share-k3-hi.png`** caption has "व्हाट्सऐप 94150 00000", a placeholder number. K3's number is 94150 67890.
- **Logo avatar:** the K1 logo in the header and Settings (`09`, `22`, `23`) carries tiny "Gulmohar" script that is unreadable at 44 px.
  - Show the logo mark only (the flower) at avatar size, or the initial on the brand colour, and test it at 32 and 44 px.

**S-M3. Tap-count boards must draw the flow they claim.**
- **`33-flow-new-post-4-taps.png`, step 4:** the target screen is the *Christmas cakes* Today share sheet, with the Christmas caption, not the price list being shared.
  - Redraw it with the Cakes price list behind the sheet and a price-list caption.
- **`32-flow-setup.png`** claims 13 taps. Counting its own labels, the photo step (Add photos, pick 3, Add, Next) is 6 taps, so the total is 14.
  - The photo step's screen also shows no "Add photos" button; the photos are already there.
  - Draw the empty state, or fix the count.
- **`31`:** 5 taps checks out. But step 5 shares a "Video · 9:16" Status that the user never saw: the editor shows the 4:5 card.
  - Show the Status version in the share sheet preview (a thumbnail, or a 4:5 ⇄ 9:16 toggle).

### SHOULD
- **The Share button icon is an empty circle** (feed "◯ Share", the WhatsApp Status button in `20`, `27`, `28`, `31`). It reads as a missing icon or a radio button. Use the WhatsApp glyph on the Status button and a share glyph on the cards.
- **Mixed phone chrome:** the status bar is iOS (signal/wifi/battery and the 9:41 style) while the Photo Picker and the target are Android. The audience is Android India, so use Android status bar icons throughout.
- **Collab caption line:** the screens say "Free gift · @neelthreads". business.md M4 and D-A's phone mock say "Ad · @brand". Choose one rule; "Free gift" is ASCI-allowed for barter. Record it in the spec and use it in both sets.
- **Collab preview pill** (`26`): the label preview is so small it is unreadable on the post thumbnail. Show the label at real size relative to the canvas.
- **Hindi UI strings:**
  - the chip "रेट" → "रेट कार्ड" or "दाम"
  - "रील ·बीट पर" has a missing space; make it "रील · बीट पर"
  - check the longest Hindi chip at 360 px
- **The setup never asks for city or @handle**, yet templates use the city ("Kind words from Pune", "Pune mein delivery"). Show where they come from: an optional field on step 1, or the kit page.
- **The setup progress bar looks like 7 segments for 6 steps** (`02`–`07`). Check the count.
- **Customer love card on day 1:** "Your customer's words go here" in a hand font looks like a template. Make it "Paste a review screenshot" with a button.

### LATER
- 360×800 shots, Hindi at 360, every sheet detent (qa.md UI polish). These are not drawn; the index defers them to the builder, which is fine for mockups.
- WhatsApp and Instagram hand-off screens.

## Three best things, keep them
1. **The type and the restraint.** Instrument Serif with Inter Tight, tinted grounds from the brand colour, and one accent per post. The profile grid (`grid/profile-grid-3x4.jpg`) really looks like three distinct, premium shops. Nothing in Brands.live looks this calm.
2. **Hindi done right.** Tiro and Mukta with no tracking, unbroken shirorekha in ring text, natural lines like "हथेली से कोहनी तक, बारीक जाल वाला डिज़ाइन" and "सिर्फ़ 3 तारीख़ें बचीं, जल्दी बुक करें", and Latin digits for prices. Keep this as the bar for all Hindi copy.
3. **The Today flow and the Collab rules.** A 5-tap Today with an honest skip chip ("Using your photo from Tue · Change", under the post, not on it). A share sheet led by the last target. A Collab label that is locked, on every frame, with ASCI words and a one-line reason. These are the product's clearest advantages over Canva.
