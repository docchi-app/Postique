# Group "new": round 5 cards (4 templates)

## new-abeer: Abeer, "Colour Arrives" (Holi Reel, Mar 2027) ★ webm
- Pitch: each photo starts grey; on the beat a gulaal bloom spreads and turns the photo to colour where it passes.
- Format: Reel 9:16, 4 photos, about 7.5 s (beats 0.5 / 2.2 / 3.9 / 5.6 s), end line at 6.3 s.
- Frame language: none. Full-bleed photo; the "frame" is the soft-edged powder bloom with drifting grains at its rim.
- Type + palette: Instrument Serif (title, end line), Tiro Devanagari Hindi (colour word), Inter Tight caps. Pigments gulaal #E4407B, haldi #F2B705, neel #2F5BD3, hara #1FA36B; text #FFFFFF.
- Motion: grey hold → beat → organic blob mask grows (ease-out, 0.95 s), multiply pigment wash at the rim, about 1,400 grains drift out and fade → hard cut to the next grey photo on the next beat. No zoom, no shake.
- EN: "Holi, 2027. Four colours, four friends." / "You look better in colour."
- Hinglish: "Rang chhoot jayega. Yeh din nahi." / "Rang lagao, phir photo lo."
- Photo area: 100% every frame (full bleed). Above the 60–80% band on purpose: this is a Reel, and the colour reveal needs the whole frame.
- Fit 3 · Build M (blob mask = blurred offscreen path + source-in; grains = seeded particles; grayscale via ctx.filter).
- Risk: ctx.filter blur/grayscale cost on low-end Android at 1080×1920 (pre-render a grey copy once per photo and a low-res blurred mask; cap grains). A photo that is already grey-ish (night shot) gives a weaker reveal.
- Posting test: Riya YES (Reel, "holi hai 💗💛💙💚"); Arjun & Neha YES (Reel, "first Holi together, still finding gulaal in places"); Kabir YES (Reel, reach play on Holi week; "grey → colour" is a strong 1 s hook); Sunita MAYBE (works for a Holi offer only if an offer line can replace the end line); Meera YES (Status, "Holi ki shubhkamnayein"); Ishaan MAYBE (has no Holi photos together; would post solo shots).
- Files: src/new-abeer.html (storyboard), src/new-abeer-video.html, src/new-abeer.js (shared renderer), src/new-abeer.philosophy.md, new-abeer.png, new-abeer.webm (540×960, 9 s, 0.93 MB).

## new-toran: Toran, "The Guest's Season" (wedding-season seamless carousel)
- Pitch: one marigold garland runs unbroken across every slide; under it, one big photo per function. Made for the guest, not the couple.
- Format: carousel 1080×1350, 4–8 slides (cover, 1 per function, end diptych), 5 photos in the mockup.
- Frame language: crisp photo plate with a gilt hairline 14 px inside the edge, on ivory card stock. The garland is drawn in code: petal rosettes in 4 oranges, mango leaves every 7th flower, hanging strands at nail points 270 px from each seam, so a nail never sits on a seam.
- Type + palette: Cormorant Garamond italic (function names), Inter Tight tracked caps (dates), Tiro Devanagari Hindi (शादियों का मौसम). Ivory #F6EFE3, marigold #E8901C / #F2B53A, leaf #3F6B3A, kumkum #7A1F2B, gilt #B8924A.
- Motion: none needed. Optional: the garland sways 2° in a Story/Reel version.
- EN: "Mehendi, and the colour came dark." / "Six weddings. One lehenga, worn twice."
- Hinglish: "Sangeet, uncle had the mic first." / "Shaadi kisi ki bhi ho, photos humari hain."
- Photo area: cover 62.5% · body 69.2% · end diptych 67.8%.
- Fit 3 · Build M (garland = one global path drawn per slide window; the rest is standard slots).
- Risk: a busy garland next to a busy photo. Keep the garland ≤190 px and the photo plate calm. The joke copy must stay kind to the couple.
- Posting test: Riya YES (carousel, "cousin's shaadi, I was the main character"); Arjun & Neha YES (carousel, "wedding season, we RSVP'd yes 5 times"); Kabir MAYBE (good-looking but low reach as a carousel; would want the Reel version); Sunita YES (carousel, "Shaadi season edit: new lehengas in store"; slide names become product names); Meera YES (carousel + Status, "Bhai ki shaadi ❤️"); Ishaan NO (missing the season abroad; maybe "watching on video call").
- Files: src/new-toran.html, src/new-toran.philosophy.md, new-toran.png.

## new-kshitij: Kshitij (क्षितिज), "One Horizon" (seamless travel carousel)
- Pitch: every trip photo's horizon sits on one shared line, so the swipe becomes one impossible landscape across a year of places.
- Format: carousel 1080×1350, 4–10 slides, 1 photo per slide. The photos butt edge to edge in the live carousel, with no gutter.
- Frame language: full-width photo band (1080×1020) between thin chalk-paper margins. A 2 px cream "survey line" with ticks every 45 px (long tick every 270 px) runs across every slide at y=787, and a red tick marks home. Crop guide in the editor: "drag until your horizon touches the line".
- Type + palette: Fraunces (place names), DM Mono (coordinates, km), Tiro Devanagari Hindi (cover word). Chalk #EFEAE0, ink #1E2328, horizon cream #F7F1E3, survey red #B4432F. Text kept ≥140 px from seams.
- Motion: none needed (the seamless line is the motion). Optional Reel: a horizontal pan along the line.
- EN: "Same sea. Different me." / "Every road ended at the same line."
- Hinglish: "Ghar se 712 km, dil se zero." / "Sunset time pe gaya. Hum nahi."
- Photo area: 80.0% on every slide (round 2).
- Fit 3 · Build S–M (needs one new editor affordance: a horizontal guide line shown while cropping).
- Risk: users with no clear horizon (city, food) won't line up. Fallback: the line becomes the "ground line" for any photo. Mountains with no horizon read slightly off.
- Posting test: Riya MAYBE (only after a trip; "3 trips, 1 horizon"); Arjun & Neha YES (carousel, "every place we went in 2026"); Kabir YES (carousel, travel creators love seamless; "swipe along the line →"); Sunita NO; Meera MAYBE (family holiday); Ishaan YES (carousel, "Pune 0 km · Toronto 12,000 km · same sky", a strong LDR use).
- Files: src/new-kshitij.html, src/new-kshitij.philosophy.md, new-kshitij.png.

## new-jaali: Jaali, "Light Through Stone" (Reel)
- Pitch: each photo starts in shade while a jaali's star-lattice of sunlight falls across it and drifts; on the beat the lattice opens and the photo stands in full sun.
- Format: Reel 9:16, 3–6 photos, about 1.8 s each. Story/Status still = the lattice-lit frame.
- Frame language: light, not a frame. The 8-point-star-and-cross Mughal lattice is cast as a slanted window of light with a soft falloff; the rest of the photo is in warm shade (brightness .34).
- Type + palette: Tiro Devanagari Hindi (धूप), Cormorant Garamond tracked caps and italic. Shade umber #2A1D14, sandstone #D9B47A, sun ivory #FFF4DE.
- Motion: the window of light drifts diagonally (the sun moving); on the beat the lattice scales up about 3.6× while the window widens and the shade lifts (0.6 s); cut on the next beat.
- EN: "Light, as it falls." / "Some afternoons the light finds you."
- Hinglish: "Dhoop thodi, sukoon zyada." / "Naya stock, nayi dhoop."
- Photo area: 100% every frame (full bleed; the shade is the photo itself, darkened).
- Fit 2–3 · Build M (star-path mask + skewed window mask + screen bloom; all Canvas 2D).
- Risk: the shade state can look muddy on dark photos (raise shade brightness per photo). At small sizes the lattice can read as a "pattern filter", so it needs the slanted window of light to stay believable.
- Posting test: Riya MAYBE (aesthetic Story); Arjun & Neha MAYBE (trip to Jaipur); Kabir YES (Reel, "golden hour, but make it haveli", an unusual look and good reach); Sunita YES (Reel/Status, "New in: Bandhani · light finds it best"); Meera YES (Status, wedding/mehendi); Ishaan NO.
- Files: src/new-jaali.html, src/new-jaali.philosophy.md, new-jaali.png.

## Round 2 changes (critic pass)
- Toran: CUT by the critic (too close to Rasmein; the garland reads as clip-art). Kept as a logged alternate and not reworked.
- Kshitij: reordered by real road distance (Mumbai 0 · Goa 587 · Gokarna 712 · Dhanushkodi 1,690 km; Goa 15.5° N). Dropped the tick micro-labels. All text is now ≥28px (coordinates and km in 28px DM Mono). Bands trimmed to 135px, so the photo is 1080×1080 = 80.0% on every slide.
- Abeer: true pink #E8288C, with the rim wash changed from multiply to source-over so the pink no longer turns orange. Frame 1 now shows the pink bloom. The end frame brings all four colours back as edge clouds. New end line: "Rang chhoot jayega. Yeh din nahi." Colour labels are 30px at slide scale with .12em tracking. Webm re-recorded: beats 0.5 / 2.0 / 3.5 / 5.0 s, clouds at 5.9 s, line at 6.7 s, 0.98 MB.
- Jaali: a true 8-point Mughal star with 4-point crosses and only slight skew, so the star no longer distorts into 6 points. Shade is about 30–35% darker with a warm umber tint instead of the earlier 66% dark. Each photo has its own light-window position, kept off the subject. When the lattice opens, the subject centre fills with full sun. "NEW IN · BANDHANI" is 34px with .16em tracking, sits above the subject, and has a soft shadow.

## Round 3 changes
- Abeer: soft warm-dark bottom scrim (from 56% of the height down, up to 86% opacity) under "हरा" and the closing line on the end frame. It fades in with the green beat in the webm (re-recorded, 0.93 MB).
- Jaali: "NEW IN · BANDHANI" is now Cormorant 700, 40px, .07em tracking, on a soft umber radial scrim. Frame 3 lattice opening lowered to 0.5, so the star lattice stays visible as edge light while the subject centre is in full sun.
- Image paths stay relative (../../../../../public/samples/full/).
