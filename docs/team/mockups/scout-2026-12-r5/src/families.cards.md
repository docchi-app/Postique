# Group "families": four frame-style families (scout 2026-12 r5)
Spec for the style axis: `src/families.md`. Every mockup is a 5-slide carousel, 1080×1350, authored as one continuous strip and cut into slides, so the seams are truly seamless.
Photo area was measured by hit-testing photo pixels on a 6 px grid (occluding frames and paper subtracted). The script also checked every slide for text crossing a seam or edge and for text under 28 px: none found (round 2).

## family-paper: Paper, "Quiet Atelier" (mockup: "Rajasthan, slowly")
- Pitch: an editorial travel journal on deckle cotton paper, with a tracing-paper caption, one tear, one piece of tape, a kraft band under the swipe and italic roman folios. Atelier, not scrapbook.
- Format: carousel, 5 slides, 9 photos (1 / 1 / 2 / 3 / 1).
- Frame: deckle mounts (5 px jitter), a torn print with a fibre fringe, one tape piece, a tracing sheet with blur behind, and a kraft band that ends 60 px before seam 2|3. Since round 3, no element crosses a seam.
- Round 2: removed the fold creases, the seam-crossing tracing sheet and two of the three tapes. The micro mono folios became 44 px italic numerals or were dropped; labels are now 28 px.
- Type and palette: Cormorant Garamond italic, Tiro Devanagari, Inter Tight caps, DM Mono. Colours `#e3dccd` oat, `#f8f5ee` paper, `#b38c5f` kraft, `#2a2520` ink, `#9a3b28` oxide.
- Motion: none (still). Optional: the tracing sheet slides in by 12 px when the slide appears.
- EN: "Rajasthan, slowly." / "Eat first. Plan later." · Hinglish: "Pehle khana, phir plan." / "Dhire-dhire, ek diary."
- Photo area: 65.3 / 65.4 / 60.8 / 75.6 / 61.1 %
- Fit 3 · build M (needs a deckle/torn polygon, a tape and tracing painter, and a blur-under for tracing). Risk: the tracing blur costs a redraw per sheet, and the grain must be subtle or it looks dirty.
- Posting test: Riya: maybe (a college trip). Arjun & Neha: yes, after a trip, captioned "Rajasthan, slowly. 5 pages, 2 of us." Kabir: maybe (too quiet for reach, good for a travel series).
  Sunita: yes, as a Paper lookbook, captioned "New block prints, slowly made." Meera: maybe. Ishaan: yes, for a "places we'll go" letter, captioned "pehle khana, phir plan — when you land."
- Templates in the family: Slow Travel Journal · Recipe from Nani · Boutique Lookbook: Paper Edit · Wedding Thank-you.

## family-instant: Instant, "Pinned Light" (mockup: "goa, finally.")
- Pitch: huge instant prints on a limewash wall, with handwritten captions and a date. The signature is a warm **light leak** on the hero print and a **last print that is still developing** (milky, clearing in motion).
- Format: carousel, 5 slides, 8 photos (1 / 2 / 1 / 3 / 1).
- Frame: square, mini and wide instant prints with gloss and an inner vignette, ±4° rotation and deep one-light shadows. Exactly one washi strip per print, inside its slide. Round 2: removed the pins and the tucked print, and nothing crosses a seam.
- Type and palette: Kalam (Latin and Devanagari) for captions, Inter Tight for meta. Colours `#e6e1d8` wall, `#fdfcf9` print, `#2f2b27` graphite, `#b0bca0` sage, `#e2baaa` blush. Leak: soft warm `rgba(255,150,80,.18)`. Developing milk `#d6dace`.
- Motion: the last print develops from milky to clear over 2.5 s; prints settle 2° as they drop in.
- EN: "goa, finally." / "same time next year?" · Hinglish: "golden hour, har hour." / "namak wale pair"
- Photo area: 63.6 / 62.5 / 63.3 / 68.0 / 62.0 %
- Fit 3 · build S–M (rect frames, rotation and shadows are easy, and captions are ordinary text slots). Risk: still the most familiar look; the leak and developing print carry the difference, so keep them on by default. The handwritten face must stay Kalam (it has Devanagari).
- Posting test: Riya: yes, captioned "goa, finally. (mummy ko mat batana)". Arjun & Neha: yes, captioned "us, mostly. year two." Kabir: maybe (a dump format, decent saves).
  Sunita: maybe (Shop Polaroids with prices in the margin). Meera: yes, for a birthday wall, captioned "happy 60th, papa". Ishaan: yes, captioned "still developing — same city next year?".
- Templates in the family: Weekend Dump · Birthday Wall · Couple Anniversary · Shop Polaroids.

## family-film: Film, "Light Table" (mockup: "Himachal, frame by frame")
- Pitch: the swipe is the film transport. One unbroken strip of film base runs across the slides; each slide is a frame, with amber edge codes, a red grease-pencil "keeper", and the strip cut and turned for a stacked pair.
- Format: carousel, 5 slides, 7 photos (1 / 1 / 2 half-frame / 2 turned strip / 1).
- Frame: a positive film strip (sprocket holes 34×48 at a 67.5 px pitch, 960 px windows, a frame pitch of 1080 so the seams fall in the black gaps), edge print, a grease-pencil loop, a vertical strip holding two wide frames (788×582 and 788×612) and a re-cut strip on the end slide.
- Round 2: edge print is 28 px in a new 32 px lane (holes moved outward), with only a frame number and one code per slide. Meta lines are 28 px, and the 3-up is gone.
- Type and palette: Instrument Serif and DM Mono, with Kalam 700 for the grease pencil. Colours `#ebe7de` lightbox, `#1b1612` film base, `#e09a3e` amber, `#c3311f` grease, `#1d1a16` ink.
- Motion: in a Reel version, the strip advances one frame per beat (a horizontal pan with a 3 px gate weave).
- EN: "Himachal, frame by frame." / "End of roll." · Hinglish: "keeper. baaki sab blur." / "do halves, ek subah."
- Photo area: 62.8 / 62.8 / 61.2 / 64.8 / 62.8 %
- Fit 3 · build M (repeating patterns, a seam-pitched layout and one SVG-like stroke). Risk: 4:5 frames are not true 35mm, but that is a deliberate stylisation. Edge codes must never use real stock names.
- Posting test: Riya: maybe. Arjun & Neha: yes, captioned "Himachal, frame by frame. roll 03." Kabir: yes, as a series format, captioned "36 frames from Spiti — which one's the keeper?"
  Sunita: no (product shots look odd in film frames). Meera: no. Ishaan: yes, with a half-frame pair "Pune | Toronto", captioned "do halves, ek subah."
- Templates in the family: Road Trip Roll · Concert Night · Then & Now (half-frame) · **New Year: First Light** (the seasonal member, from season-newyear).

## family-arch: Arch & window, "Jharokha", sandstone day (mockup: "मेहंदी की शाम / an evening of mehendi")
- Pitch: each photo is a view through a cusped Mughal arch in a sandstone wall, for wedding season. Arches span 90% of the slide; the wall is quiet (a cornice and one jaali band). The arcade rhythm goes 1, 2, 3, 1, 1.
- Format: carousel, 5 slides, 8 photos (1 / 2 / 3 / 1 / 1).
- Frame: a cusped pointed arch clip (Bézier head with 3–5 scallops), carved terracotta hairline outlines, a soffit shade and a glass sheen. Devanagari sits on the wall under the arch, and labels sit on plaque pills (34/32 px).
  Seams fall on solid wall.
- Round 2: re-skinned from Diwali night to sandstone day for weddings, removed the lamp festoon, widened the arches from about 85% to 90% of width, and enlarged the plaques. Night indigo is kept as a variant in the spec.
- Type and palette: Tiro Devanagari Hindi leads, with Cormorant Garamond italic. Colours `#e7d6bf` sandstone, `#9a6340` carved line, `#3a2619` ink, `#8c5434` terracotta italic, `#efe2cf` plaque.
- Motion: in a Story/Reel version, the glass sheen sweeps once per slide and the view inside the arch pushes in 4% (the arch itself stays still).
- EN: "an evening of mehendi." / "see you at the pheras." · Hinglish: "Mehendi ki shaam." / "Aur phir, sangeet."
- Photo area: 61.6 / 62.3 / 67.2 / 61.6 / 61.6 %
- Fit 3 · build M (an arch polygon generator, a lattice pattern and plaques). Risk: it sits near the 60% floor because the type lives on the wall, so do not shrink the arches further. Kitsch creeps in if motifs are added.
- Posting test: Riya: yes (a cousin's wedding Story), captioned "mehendi ki shaam ✨". Arjun & Neha: yes (a friend's wedding, or their own anniversary in the sandstone variant), captioned "aur phir, sangeet."
  Kabir: maybe (a wedding-season collab). Sunita: yes (her bridal and festive edit in arches), captioned "Mehendi edit — now in store." Meera: yes, on WhatsApp Status, captioned "मेहंदी की शाम — bhai ki shaadi!"
  Ishaan: maybe (a wedding back home without him).
- Templates in the family: Mehendi ki Shaam · Sangeet Night (night variant) · Jaipur Weekend · Festive Greeting (night variant for Diwali and Eid in season).

## Round 3 changes
- Paper: the kraft band now ends 60 px before seam 2|3, and the chai print moved 70 px left. Nothing but slide-contained elements touches any seam (checked by cropping ±40 px around all 4 seams). Photo area is 65.3 / 65.4 / 60.8 / 75.6 / 61.1 %.
- Instant: the light leak is now a soft warm glow at the print edge, ≤18% opacity.
- Film: slide 4's lower frame is now `golden-field` (bright from edge to edge, no dark band).
- Arch: slide 3 is a full-height trio (310/330/310 × 1080), 67.2% photo.
- All files: sample paths are relative (`../../../../../public/samples/full/`).

## Sub-families (in families.md): Stamp (perforated, ₹ or Devanagari denomination, cancel mark across a seam; about 55% photo area, so it needs a grid) · Gallery mat (bevelled bone mat, picture light; the quietest) · later: glass, fabric.

## Files
- `src/family-paper.html`, `src/family-instant.html`, `src/family-film.html` and `src/family-arch.html`, with their `.philosophy.md` files
- `family-paper.png`, `family-instant.png`, `family-film.png` and `family-arch.png` in `scout-2026-12-r5/`
- `src/families.md` (the style-axis spec) and `src/families.cards.md` (this file)
