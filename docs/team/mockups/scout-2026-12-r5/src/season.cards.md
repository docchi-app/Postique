# season (round 5): occasion set, Jan 1 → Feb 14, 2027

Calendar / posting windows (ship templates ≥1 week ahead):
| Occasion | Template live by | Peak posting window |
|---|---|---|
| New Year | Dec 26 | Jan 1, 06:00–13:00 (stragglers to Jan 3) |
| Lohri | Jan 6 | Jan 13, 18:00–23:00 |
| Makar Sankranti / Uttarayan | Jan 6 | Jan 14 (and 15) 07:00–12:00; verify 2027 panchang date |
| Pongal | Jan 6 | Jan 14–17 (Bhogi → Kaanum), peak Thai Pongal morning |
| Republic Day | Jan 19 | Jan 25 evening → Jan 26 noon |
| Valentine's | Feb 1 | Feb 7–14 week, peak Feb 14 19:00–23:00 |

---
## 1. season-newyear: "First Light (Frame 001/365)"
- Pitch: the year is a roll of 365 frames; the carousel is the first exposures: first light, first chai, first people, "360 frames left."
- Format: carousel 4 slides 1080×1350 (works 4–6), 5 photos (1+1+1+2). Seamless: continuous sprocket holes along top and bottom of the whole swipe.
- Frame: film strip / negative base with sprocket holes, amber edge print (frame counter, timestamp).
- Type: Instrument Serif italic (headline 150px), DM Mono edge print, Tiro Devanagari for Hindi words. Palette #15120F film base, #F1E9DC ivory, #E39A3B amber.
- Motion: optional: advance-the-roll slide-in (strip pans left 40px with a shutter-blink to white for 2 frames) on Reels/Story variant.
- EN: "first light. before the messages, before the plans. just this." / "360 frames left. shoot them slowly."
- Hinglish: "saal ki pehli chai. same kulhad, नया साल." / "pehli photo 2027 ki, aur tum isme ho."
- Photo area: 67 / 67 / 67 / 66 %.
- Fit 3, build M (sprocket strip + auto frame counter from slide index + auto date).
- Risk: film-strip is a known aesthetic; the counting wit (frame N/365, "X frames left") must be auto-computed so it stays clever. Avoids the in/out-list trope fully.
- Posting test: Riya yes (Story → feed carousel, "first light, first chai, first people 🎞️"); Arjun & Neha yes ("frame 001/365, with you"); Kabir maybe (likes the format, wants a Reel version for reach); Sunita maybe (could do "first stock of 2027" but not her core); Meera maybe (Status wants a single still: slide 1 alone works); Ishaan yes ("first light in Pune / first light in Toronto", two frames on end slide).
- Round 2 changes: all edge print / frame counter / kicker now 28px DM Mono in #E0A060 (readable on black); no text under 28px. Film-family frame kept (becomes Film's seasonal member). Photo area unchanged 67/67/67/66%.
- Round 3 changes: none requested (5/5).
- Files: src/season-newyear.html, season-newyear.png, src/season-newyear.philosophy.md

## 2. season-sankranti (+ season-harvest-covers): "Uttarayan" harvest family, three skins
- Pitch: one template family for the sun turning north: Lohri (ember), Makar Sankranti (thread), Pongal (kolam). Family photo first, regional script set beautifully, one drawn motif per skin, no clip-art.
- Format: carousel 4 slides (Sankranti skin shown), 5 photos (1+1+2+1); covers strip of 3 × 1080×1350. Same skeleton for all skins: photo 984×1000 inset 48, script title baseline, English line, date label. Seamless: one continuous manjha thread across the whole Sankranti carousel (computed as a single curve, meets itself at every seam; no kite drawn), rising out of the top of the last slide.
- Frame: fine inset rule on the photo (gallery mat feel); skin motifs drawn in code: Lohri rising sparks + warm night grade; Sankranti madder thread with glint; Pongal kolam threshold band (pulli dots + two interwoven loops, turmeric and green).
- Type: Tiro Devanagari Hindi/Marathi (मकर संक्रांति 124px, तिळगुळ घ्या, गोड गोड बोला), Noto Serif Gurmukhi 600 (ਲੋਹੜੀ ਦੀਆਂ ਵਧਾਈਆਂ), Noto Serif Tamil 600 (பொங்கலோ பொங்கல்), Cormorant Garamond italic, Inter Tight caps.
- Palettes: Lohri #1C100B / #F2B45C / #F3E3CC; Sankranti #E4ECF0 / #1E2F55 / #C8325A / til-gul #EADFC8; Pongal #F5F0E4 / #3C6B35 / #D9A21B / #B9861A.
- Motion (Reel/Status variant): Lohri sparks drift up; Sankranti thread draws in along its path; Pongal kolam line traces itself dot to dot.
- EN: "the sun turns north. so do we, up to the terrace." / "the longest night, the warmest circle."
- Hinglish: "ढील दे! happy sankranti, from our terrace to yours." / "aasmaan aaj humara hai. everyone's an expert today."
- Photo area: Sankranti carousel 67 / 69 / 64 / 67 %; covers 67 / 67 / 67 %.
- Fit 3, build M (one skeleton, 3 skins; needs Gurmukhi + Tamil font loading in engine).
- Risk: (a) script fonts must load in the Canvas engine (Gurmukhi/Tamil not yet in our set?); Tamil title is long, set at 58px to fit one line next to the date: ask a native reader to check all three scripts. (b) Stand-in photos (prayer flags, imarti stall) are not Sankranti-true; real use relies on user family/terrace photos. (c) Sankranti date 14 vs 15 Jan 2027 must be checked before shipping the date label.
- Posting test: Riya maybe (Lucknow: Khichdi more than Sankranti; would post slide 1 to Story with "ढील दे!"); Arjun & Neha maybe (Bengaluru Sankranti, would want a Kannada skin: "Sankranti habbada shubhashayagalu"); Kabir no (low reach occasion for him); Sunita yes (Jaipur kite day is huge: Sankranti cover + "Sankranti sale" end slide on WhatsApp Status); Meera yes (family festival Status, Pongal or Lohri skin by family, "Lohri di lakh lakh vadhaiyan"); Ishaan maybe (would send the cover to family, not post).
- Next skins to add: Kannada (Sankranti), Gujarati (ઉત્તરાયણ), Telugu (సంక్రాంతి), Bihu (Assamese).
- Round 2 changes: manjha thread now runs BEHIND the photos (z-order), visible only in margins/gutters, never crosses a photo or text; prayer-flag photo replaced by sunrise-road cropped to sky; all labels 28px. Covers: thread re-routed along the bottom and up the right margin; Pongal dot border replaced by one fine rule + a single small 3×3 kolam mark; date row moved under the English line at 28px (no collisions); Tamil title up to 72px. Photo area: carousel 67/69/64/67%, covers 67% each.
- Round 3 changes: Sankranti photos now read the day: terrace/family cover, sunrise-road sky, til-gul slide = sweets crop (no shop sign) + family group (friends-sunset-backs), end slide ढील दे! under golden-field (no palm tree); thread stays behind photos, never over a subject. Covers: Pongal photo is now golden-field (harvest, warm grade), the stray pink curve at the Sankranti cover's top-right is gone (thread ends behind the photo). Photo area unchanged (67/69/64/67%, covers 67%).
- Files: src/season-sankranti.html, season-sankranti.png, src/season-sankranti.philosophy.md; src/season-harvest-covers.html, season-harvest-covers.png, src/season-harvest-covers.philosophy.md

## 3. season-republic: "तीन रोशनियाँ / Three Lights"
- Pitch: the tricolour without the flag: saffron morning light on stone, white noon on a table, green evening by water: "my India, in three lights."
- Format: carousel 4 slides, 6 photo slots (3 triptych on cover, can reuse body photos automatically + 1 per body slide). Seamless: one hairline horizon across the whole swipe, its colour shifting saffron → ivory → green.
- Frame: clean borderless prints on tinted paper; one tinted paper per light.
- Type: Tiro Devanagari Hindi (केसरी / सफ़ेद / हरा 112px), Instrument Serif italic, DM Mono labels. Palette kesari #F4E1CB / #9A4A14; safed #F7F5F0 / #2C2C2A; hara #DFE7D6 / #2F4B2E; horizon #D9731E → #BDB6A8 → #3E7A3A.
- Motion: none needed; Reel variant = 3 cuts on beat, paper tint cross-fades.
- EN: "my India, in three lights." / "noon on a whitewashed table. one chai, no hurry, a holiday."
- Hinglish: "kesari subah, safed dopahar, hari shaam. mera Bharat." / "this is my India. tumhara dikhao."
- Photo area: 63 / 65 / 65 / 65 %.
- Fit 3, build S (static layout; just tinted backgrounds + a gradient line).
- Risk: the reading "tricolour" depends on users picking warm / pale / green photos; template should hint per slot ("something warm", "something white", "something green") and offer a gentle tint filter. "78th Republic Day" label must be correct (2027 = 78th).
- Posting test: Riya yes (Story carousel of her city, "my lucknow, in three lights"); Arjun & Neha maybe; Kabir yes (strong format for a city-explainer carousel, "my Mumbai, in three lights"); Sunita yes (three fabrics in saffron/white/green: "Republic Day edit"); Meera maybe (prefers a single still: cover works as Status); Ishaan yes ("my India, from 12,000 km": old photos, nostalgia).
- Round 2 changes: सफ़ेद field #EDEBE4 + 1px #CFCBBF keyline; हरा field deepened to #D3DEC8 + keyline, houseboat cropped (128% zoom, low anchor) so the blown sky is a thin band; mono labels 28px. Photo area 63/65/65/65%.
- Round 3 changes: सफ़ेद photo separated from the field with a darker keyline (#B8B2A3) + soft drop shadow.
- Files: src/season-republic.html, season-republic.png, src/season-republic.philosophy.md

## 4. season-valentine: "The First & The Latest"
- Pitch: love as repetition: diptychs of the first and the latest of the same thing (trip, chai, photo of us), ending "and everything in between, I'd choose again."
- Format: carousel 5 slides (cover + 3 pairs + end; 2–6 pairs possible), 9 photos (2+2+2+2+1). Not seamless by design (each slide is a hung diptych); consistent mat baseline gives swipe rhythm.
- Frame: gallery mat: ivory mats with soft hang shadow; cover = old print with the newest pinned over its corner, slight 2° rotation.
- Type: Cormorant Garamond italic 72–100px, Inter Tight caps labels ("the first" / "the latest"), DM Mono dates. Palette #F3E6E1 blush paper, #6E1A26 oxblood, #2A1B1D ink, #FBF7F2 mat.
- Motion: optional: the latest print drops onto the cover with a small settle; pairs reveal left then right.
- EN: "first trip, latest trip. you sang. badly. I stayed anyway." / "we got better at the camera. not at goodbyes."
- Hinglish: "pehli wali bhi tum, abhi wali bhi tum." / "pehli chai se aaj ki chai tak, same order."
- Photo area (round 1): 61 / 61 / 61 / 61 / 65 %.
- Fit 3, build S/M (fixed diptych layout, editable pair titles + dates).
- Risk: needs couples who have an old photo (most do); new couples (<1 yr) can use "first date / latest date". Distinct from round 3 Long Letter / Days of Us / Same Moon (no letter, no counter, no moon split).
- Posting test: Riya maybe (would adapt for a best friend: "first and latest, bestie"); Arjun & Neha yes ("first chai, latest chai. still you. ❤️ #since2019"); Kabir maybe (couple creator would, solo no); Sunita no (could use "first collection / latest collection" but not for Valentine's); Meera yes (Status for husband, "pehli wali bhi tum, abhi wali bhi tum"); Ishaan yes ("first goodbye at the airport / latest one", long-distance pairs).
- Round 2 changes: header line cut; each pair grown to 1040px tall; the latest print now overlaps the first, tilted 1.6° vs −0.8° (the stop-the-scroll move); "the first trip / the latest trip" as 40px italic overlines under the photos, dates 28px mono; end slide is one full-bleed latest photo with type on a dark gradient; cover meta 28px. Photo area 61/72/72/72/100% (end slide full-bleed by design).
- Round 3 changes: firsts now run in believable order (first chai 07·2019 → first photo of us 09·2019 → first trip 03·2020); slides reordered to match.
- Files: src/season-valentine.html, season-valentine.png, src/season-valentine.philosophy.md

Notes: all photos are app samples (no couple or family photos exist; stand-ins used). Photo area measured by rasterizing .ph rects per slide (mats/frames not counted).
