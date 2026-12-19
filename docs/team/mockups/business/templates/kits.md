# Shared fake kits (canonical; D-A templates and D-B screens use these exact values)

Source of truth: `_renderer/tpl.js` (KITS, colours) and `_renderer/copy.js` (all copy). Everything is fictional.

| | K1 | K2 | K3 | C1 (Collab) |
|---|---|---|---|---|
| Name | Gulmohar Bakes | Neel Threads | मेहर स्टूडियो (Mehr Studio) | @riya.wears |
| Handle | @gulmohar.bakes | @neel.threads | @mehr.studio | @riya.wears, 8.4K, fashion |
| City | Pune | Jaipur | लखनऊ (Lucknow) | n/a |
| Language | Hinglish | English | Hindi | English |
| WhatsApp | 98765 43210 | 98290 12345 | 94150 67890 | n/a |
| Brand colour (accent) | oklch(0.50 0.150 8), deep rose | oklch(0.40 0.140 268), indigo | oklch(0.47 0.095 122), henna green | brand = @neel.threads |
| Ground (Paper look) | oklch(0.958 0.016 20) | oklch(0.957 0.012 255) | oklch(0.958 0.018 105) | K2's |
| Deep ground | oklch(0.255 0.060 8) | oklch(0.235 0.065 268) | oklch(0.255 0.045 128), gold accent oklch(0.80 0.110 82) | |
| Logo mark | 5-petal gulmohar flower | dotted block-print stamp with a buta | keri (paisley) with dots | avatar "R", no face |

Fixed inks: Paper #F6F1E9, Stone #E7DFD3, Ink #1B1714.

## Products and prices used in posts
**K1 Gulmohar Bakes**
- New in: Dark Chocolate Truffle Cake, ₹1,100 / kg (half kg ₹600), eggless
- Product Reel: Brown Butter Cookies, ₹450 / box of 6
- Restock: Fudge Brownies, ₹380 / box of 4 ("BACK"); ring text "FRESH TODAY · PUNE" (no shop name: the wordmark already shows it)
- Offer: 15% OFF on every Christmas order above ₹1,500, till Sunday 21 Dec
- Before/after: Custom cookie boxes, ₹450 onwards
- Festival: Merry Christmas, plum cake orders open till 23 Dec
- Price list "Menu · December" (12 items), all eggless on request:
  - Cakes, per kg: Chocolate truffle 1,100 · Gulkand pista 1,200 · Red velvet 1,150 · Lotus Biscoff 1,350 · Christmas plum cake 900
  - Cookies & brownies: Brown butter cookies (6) 450 · Double choc cookies (6) 480 · Fudge brownies (4) 380 · Walnut brownies (4) 420
  - Tea loaves: Banana walnut 520 · Orange poppyseed 480 · Marble 450
- Customer love: 18 orders this week; quote "Cake 10 minute mein khatam. Agle birthday ka order abhi se fix!" (Aditi, Baner)
- Delivery areas: Kothrud, Baner, Aundh, Viman Nagar

**K2 Neel Threads** (bandhani dupattas + block-print kurtas)
- New in: Indigo Bandhani Dupatta, ₹1,450
- Product Reel: Bandhani Mul Dupattas, ₹990 onwards
- Restock: Indigo Bandhani Dupatta, "3 LEFT"
- Offer: 20% OFF on every bandhani dupatta, till Sunday 21 Dec
- Before/after: Bandhani in your colour, ₹650 per dupatta, ready in 10 days
- Festival: Happy Makar Sankranti, orders ship till 10 Jan
- Price list "Price list · Winter edit": Kurtas: Dabu indigo kurta 1,850 · Bagru straight kurta 1,650 · Kalamkari A-line 2,100. Dupattas: Bandhani mul dupatta 990 · Indigo bandhani dupatta 1,450 · Bandhani chanderi dupatta 1,850
- Customer love: 9 parcels this week
- Shipping: Jaipur next day, elsewhere 4 to 6 days; exchange within 7 days

**K3 मेहर स्टूडियो**
- New in (service): राजस्थानी दुल्हन मेहंदी, ₹5,100 से, kicker "नई डिज़ाइन" (fix pass)
- Product Reel: ऑर्गेनिक मेहंदी कोन, ₹600 / 12 कोन
- Restock: "सिर्फ़ 3 बचे": दिसंबर की दुल्हन बुकिंग, सिर्फ़ 3 तारीख़ें बचीं
- Offer: 20% छूट पूरे दुल्हन पैकेज पर, रविवार 21 दिसंबर तक
- Before/after: दुल्हन मेहंदी ₹5,100 से; लगाते ही → 2 दिन बाद
- Festival: नया साल मुबारक, 31 दिसंबर की पार्टी मेहंदी, बुकिंग 28 तक
- Rate card "रेट कार्ड · दिसंबर": मेहंदी: दुल्हन मेहंदी, हाथ और पैर 5,100 · दुल्हन मेहंदी, सिर्फ़ हाथ 3,100 · अरेबिक मेहंदी, दोनों हाथ 500 · मेहमानों की मेहंदी, प्रति व्यक्ति 250. सैलून: फ़ेशियल 1,200 · थ्रेडिंग 50 · वैक्सिंग, फ़ुल आर्म्स 300
- Customer love: इस हफ़्ते 14 बुकिंग
- Areas: गोमती नगर, हज़रतगंज, अलीगंज; ₹1,000 advance on booking

**C1 @riya.wears × @neel.threads**
- Free gift (barter). Label on every slide and frame: "FREE GIFT · @neel.threads"; caption first line "Ad · @neel.threads (free gift)"
- Code RIYA10 (10% off, till 31 Dec)
- One product, one name, one price (fix pass): Bandhani Mul Dupatta, ₹990, photo k2-drape, on every slide, Reel and Status.

## Renderer
`_renderer/` runs offline: photos in `photos/use/` (`<slot>.jpg` and the degraded `<slot>.ugly.jpg`), fonts in `fonts/` (OFL) via `fonts.local.css`. Stills: `node run.js <jobs.json> <outdir>` (jobs from `gen.py` and `gen2.py`). Reels: `node video.js reels.json` (needs ffmpeg). `phone.js`, `prep.py` and `uglysheet.py` still point at the original scratch paths; edit them before use.
