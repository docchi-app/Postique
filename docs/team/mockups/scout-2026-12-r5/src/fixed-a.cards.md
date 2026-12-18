# fixed-a: round-3 favourites reworked so the photos fill the slides (round 5)

Photo area = the union of photo rects ÷ slide area (1080×1350). Measured with a playwright script over each slide's own photos; mats, frames and colour fields are NOT counted.

## fixed-exhibition — Exhibition, "Full Wall"
- **Pitch:** your camera roll as a quiet gallery show, now with works that fill the wall.
- **Format:** carousel 4:5, seamless wall strip. 5 slides shown (cover, Cat. 01, large work across 3→4, Cat. 03 + Exit). 4 photos.
- **Frame:** gallery frame: thin charcoal moulding (9px), slim bright mat (16px), soft drop shadow. Ceiling-light pools and a hairline skirting run unbroken across the seams. The large work crosses the seam at wall height.
- **Type + palette:** Cormorant Garamond italic (titles), Inter Tight (labels and catalogue caps). Wall #EFEBE4→#E2DCD2, frame #1C1C1C, mat #FBFAF6, ink #1F1D1A, label grey #6B655C.
- **Motion:** none (still carousel).
- **Lines:** "Untitled (Me, waiting for the cab), 2026." · "The Ghats, From the Back Seat, 2026." · "Please do not touch the works. Double-tap is fine." · Hinglish: "Kalakaar: main. Model: bhi main." · "Gift of Nani, who insisted."
- **Photo area:** 61.4 | 62.0 | 70.9 | 70.9 | 61.7 %
- **Round 2 changes:** all text is now ≥28px (labels 28px caps, notes 30px, titles 38px). The cross-seam work was re-cropped and shifted so the seam falls in the gap between the 2nd and 3rd person, with no head on the seam. "Please do not touch…" and the sub-captions are now 30px. The last work was widened to hold the photo area above 60%.
- **Round 3 changes:** the cross-seam work is now golden-field (a wide Ghats valley, no subject), so the seam falls on open forest and sky. The label now reads "Cat. 02, The Ghats, From the Back Seat, 2026 / Everyone else was asleep. The view was not." Photo area unchanged.
- **Fit 3, M** (seamless strip + frame/label slots; the cross-seam work needs a 2-slide photo slot).
- **Risk:** where the seam falls on the cross-seam work depends on the user's photo (in this mock it cuts between two people's arms). Needs a "nudge" control or a safe guide. Labels are 20–24px: phone-legible but small.
- **Posting test:** Riya YES (IG carousel, "Small Things, 2026 — a retrospective nobody asked for"). Arjun&Neha YES (anniversary, "Room 1: us, 2026"). Kabir maybe (pretty, but low reach format). Sunita maybe (new-stock "exhibition" works for one shoot, not weekly). Meera no (WhatsApp Status, not carousels). Ishaan maybe (year-in-review of video-call screenshots feels odd framed). **Yes: 2**

## fixed-rang — Rang, "Sampled Light, Full Bleed"
- **Pitch:** a day in five sampled colours: the photo is the slide, the palette is its caption.
- **Format:** carousel 4:5, 5 slides (cover, 8:10 am, 4:10 pm, 6:40 pm, end with a 2×2 grid and a 20-colour ribbon). 4 photos (the end slide reuses them).
- **Frame:** near full-bleed photo in a 48px cream margin. A slim edge-to-edge swatch band sits directly under it (116px on body slides, 30px on the cover, 44px ribbon on the end). Colour names are set inside the chips (hex codes removed in round 2), with ink chosen automatically by luminance.
- **Type + palette:** Tiro Devanagari Hindi (रंग, 300px), Cormorant Garamond italic (time captions), Inter Tight caps (names), Space Mono (hex). Cream #FAF6EF, ink #222222. The swatches are sampled from the photos (median-cut): Malai #CAB4AD, Chai #C8A393, Firozi #6C9D9F, Mor #488883, Kajal #44413A / Chandan #E7D4CE, Badami #CBAA98, Mitti #B0744E, Gerua #914F25, Kattha #733D19 / Doodh #D2E4E6, Aasmani #6CB1E2, Neel #3088CD, Nila Gumbad #056DC9, Syahi #07264F / Holi: #F1A949 #D77D43 #A54D41 #526E68 #65494D.
- **Motion:** none.
- **Lines:** "8:10 am, the first chai." · "Which one is yours?" · Hinglish: "Holi ka palette, bina daag ke." · "Aaj ka rang: kulhad."
- **Photo area:** 62.3 | 73.9 | 73.9 | 73.9 | 63.1 %
- **Round 2 changes:** hex codes deleted. Colour names are now 36px Cormorant italic inside the chips. The band is slimmed to 76px and the freed height went to the photo (+42px). Folios are 28px mono. The cover/end micro-labels were dropped, and the remaining caps are 28px.
- **Fit 2, M** (needs the pixel-sampling helper with clustering plus luminance-based ink; the layout itself is simple).
- **Risk:** sampling must cluster, not average (median-cut on the Holi photo gave mud until we filtered for saturation). The user has to name 5 colours per slide, so we need a default name dictionary keyed by hue.
- **Posting test:** Riya maybe (Holi Story). Arjun&Neha no. Kabir YES ("Jaipur in 15 colours", saves bait). Sunita YES (IG + Status, "naya block print, 5 shades, aapka kaunsa?"). Meera YES (Holi Status, "holi ke rang, ghar se"). Ishaan no. **Yes: 3**

## fixed-shabdkosh — Shabdkosh, "Illustrated Reference"
- **Pitch:** a dictionary of your person, where each word now gets a full-page plate.
- **Format:** carousel 4:5, 5 slides (cover शब्दकोश, थोड़ा, चाय, जुगाड़, दोस्त). 5 photos.
- **Frame:** a book plate: one 984×908 plate edge-to-edge in the measure under a running head with a hairline. The entry (headword, romanisation, pronunciation, part of speech, definition) sits in the band above, the usage line and plate number below.
- **Type + palette:** Noto Serif Devanagari 600 (headwords, 178px), Cormorant Garamond (definitions, italic usage), Space Mono (pronunciation, plate number). Paper #FDFCFA, ink #111111, plate duotone #5F7690 (grayscale photo + colour blend + 10% paper screen).
- **Motion:** none.
- **Lines:** "thoda (adj.): your unit for anything between one and forty minutes." · "chai (n.): an excuse. Also, therapy." · Hinglish: "“Thoda ruk, aa rahi hoon.” Arrived 9:40. Plan was 9." · "“Bas ek chai, phir chalte hain.”"
- **Photo area:** 64.2 on all 5 slides.
- **Round 2 changes:** the gap from the definition to the plate is now about 40px (header band tightened, headword 150px). The plate grew to 984×950. The usage line is now serif italic 32px. Folios are 28px mono. The pronunciation, the superscript sense numbers and the plate sub-captions were dropped (they were micro-labels).
- **Fit 3, S** (one fixed layout, a duotone filter, Devanagari text styles).
- **Risk:** long headwords (शब्दकोश) need auto-fit, and long definitions must stay at 3–4 lines. The duotone hides colour that some users will want (offer "ink" vs "true colour" filters).
- **Posting test:** Riya YES (bestie birthday carousel, "a small dictionary of you, Anu edition"). Arjun&Neha YES (Valentine's, partner edition, "thoda = your 40 minutes"). Kabir maybe (word-of-the-week series). Sunita no. Meera maybe (sister's birthday Status, one slide). Ishaan YES ("dost (n.): the person 11,000 km away"). **Yes: 3**

## fixed-rasmein — Rasmein, "Colour Mount"
- **Pitch:** a wedding told ritual by ritual, each photo held in its own colour.
- **Format:** carousel 4:5, 5 slides shown (cover A & N, हल्दी, मेहंदी, संगीत, फेरे). The full template adds a Vidaai/end slide. 5 photos.
- **Frame:** colour mount: a full-height photo (968×1044) in a flat field of the ritual colour, 56px at the sides and foot, a deeper head band for the name. The seams are hard, clean colour edges (no blend, no grain across the cut). This fixes the round-3 "muddy seams". One gold hairline runs through every head band, unbroken across the strip. **Sangeet is included.**
- **Type + palette:** Tiro Devanagari Hindi (ritual names, 128px), Cormorant Garamond (A & N, italic lines), Inter Tight caps. Ivory #EDE6DA, Haldi #CCA853, Mehendi #6F8462, Sangeet #2C304C, Phere #6F3633 (round 2, desaturated), gold hairline #C9A45C.
- **Motion:** none (optional: field colour wipes on swipe in a Reel version).
- **Lines:** "Haldi: nobody's outfit survived." · "Sangeet: the uncles rehearsed. It showed." · Hindi/Hinglish: "रस्में पुरानी, लोग अपने." · "Bhai ki shaadi, char rang mein."
- **Photo area:** 69.2 on all 5 slides.
- **Round 2 changes:** field colours desaturated about 28% (Haldi #CCA853, Mehendi #6F8462, Sangeet #2C304C, Phere #6F3633), so the photos are the only saturated thing. The caps lines are now 28px and the cap/italic spacing was opened up.
- **Round 3 changes:** the cover's top-right block is cut to two lines ("The wedding of" caps + the Devanagari ritual list); the italic venue line was removed.
- **Fit 3, S–M** (a field + photo slot per slide; ritual names and order must be editable).
- **Risk:** ritual sets differ by community (needs editable names and colours). Dark night photos (Sangeet/Phere) on dark fields can merge at the edge, so keep the 1px keyline.
- **Posting test:** Riya YES (cousin's wedding, "4 rasmein, 1 voice left"). Arjun&Neha maybe (a friend's wedding; YES for their own). Kabir maybe (wedding-shoot recap for clients). Sunita maybe (bridal-wear "styled for each rasm"). Meera YES (Status, one slide per day, "bhai ki shaadi ❤"). Ishaan no. **Yes: 2**

## Files (all under docs/team/mockups/scout-2026-12-r5/)
- src/fixed-exhibition.html, src/fixed-exhibition.philosophy.md, fixed-exhibition.png
- src/fixed-rang.html, src/fixed-rang.philosophy.md, fixed-rang.png
- src/fixed-shabdkosh.html, src/fixed-shabdkosh.philosophy.md, fixed-shabdkosh.png
- src/fixed-rasmein.html, src/fixed-rasmein.philosophy.md, fixed-rasmein.png
- src/fixed-a.cards.md (this file)
