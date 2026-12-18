# Frame-style families: a spec for a "Style" axis (scout 2026-12 r5, group "families")

The idea: one template (its layout, copy slots and motion) can be shown in several **frame families**. A family is one frame
language: ground, how a photo slot is drawn, overlap rules, a seam element, type roles and palette. The app shows
the families as a chip row ("Paper · Instant · Film · Arch"), and switching family re-skins the carousel without changing the user's photos or words.
Mockups: `family-paper|instant|film|arch.html/.png` (5 slides each, 1080×1350, all measured at 60–76% photo area, no text under 28 px).

## Shared engine contract (Canvas 2D)
- **Author in strip coordinates.** The carousel is one canvas, N×1080 wide. Each slide exports `drawImage(strip, -i*1080, 0)`.
  Anything that crosses a seam (a tape strip, kraft band, film base, cornice or festoon) is drawn once and stays seamless for free.
  The mockups do the same thing: they author one stage, then clone it per slide at an offset.
- **Slot = rect + painter.** The template gives the slot rects. The family supplies `paintSlot(ctx, rect, img, seed, role)`, which draws the frame and clips and draws the photo,
  plus `paintGround(ctx, W, H)`, `paintSeamThings(ctx, seams)` and `typeRoles`.
- **Seeded randomness**: every tear, rotation and wobble uses `mulberry32(slotIndex*97 + familySeed)`, so a re-render gives the same result and the export matches the preview.
- **Photo-area guard**: the template's slot rects must cover 60–80% of each slide. The family may *inset* the photo inside the slot
  (border, mount), but the inset must be ≤ 3% of the slot width (Instant's bottom margin is the only exception, and it is budgeted into the slot height).
- **Text never on a seam**: a text box must sit fully inside one slide, ≥ 60 px from the seam. Seam things carry no text.
- **Slot recipes per photo count** (slide coordinates, 1080×1350). Each family maps these onto its own frame:
  - 1 photo: one slot about 920×1080, centred a little high. The type zone is the bottom 140–170 px or an overlay on the photo.
  - 2 photos: a large slot with a small one overlapping it (Paper, Instant), two equal columns (Film half-frame, Arch pair), or two stacked wide frames (Film's turned strip).
  - 3 photos: a wide slot on top and two below (Paper, Instant) or a trio with a taller centre (Arch). Film caps at 2 per slide.

---

## Global rules (round 2)
- **No text under 28 px** at slide scale (folios, edge codes, labels). Drop a micro-label rather than shrink it.
- **Only a continuous ground motif (film base, cornice, jaali, wall) may cross a seam.** Every print, tape, kraft band and caption stays inside its own slide (round 3). Captions, tape, tracing sheets and pins stay ≥ 60 px inside their own slide, so a single slide never shows a cut sliver.

## 1. Paper: "Quiet Atelier" (editorial, not scrapbook)
- **Ground**: oat rag `#e3dccd` with two very soft radial lights and fractal-noise grain (multiply, α .3), as a 256 px pattern tile.
- **Slot frame**: a deckle mount. The paper `#f8f5ee` polygon has an edge jitter of 5 px every 4 px (low-frequency sine plus a random term, inward only).
  The photo is inset 16–18 px with straight edges. Shadow: `blur 18, offsetY 14, rgba(52,40,26,.20)` plus a 1 px contact shadow. Rotation is 0 to 1.5°.
- **Torn variant** (one per carousel): the photo is clipped with a 24 px tear on one side over paper torn 16 px, so a white fibre fringe shows.
- **No fold crease on photos** (dropped in round 2: it read as a fake effect).
- **Tape**: at most one piece per carousel, holding a corner where two prints overlap. Masking tape `rgba(222,208,176,.8)` with multiply and serrated ends, kept inside the slide.
- **Tracing sheet** (the caption carrier): `rgba(246,244,237,.66)` over a 3.5 px blurred redraw of the region beneath. It must end ≥ 60 px before the seam.
- **Kraft band**: ends ≥ 60 px before the seam (round 3; a band crossing the seam reads as a cut sliver). `#b38c5f` with anisotropic noise and torn top and bottom edges (7 px), 100 px tall.
  Its one italic line sits on one side of the seam only.
- **Type (editorial)**: titles in Cormorant Garamond italic 46–112, ink `#2a2520`. Devanagari in Tiro Devanagari 30–40, `#4a4036`. Place names in Inter Tight caps 28, tracked .18em.
  Folios are italic roman numerals in oxide `#9a3b28` at 44 px, or none at all. There are no mono micro-labels.
- **1/2/3 photos**: 1 = one deckle print, 940×1080. 2 = two prints overlapping by 120–180 px. 3 = a torn wide print on top and two prints below, with a tracing label bridging the rows.
- **Templates**: *Slow Travel Journal* (trip carousel, 5–8 slides); *Recipe from Nani* (family food story, with Devanagari notes on tracing);
  *Boutique Lookbook: Paper Edit* (new stock with fabric swatches on kraft, prices on tracing); *Wedding Thank-you* (one deckle print per guest family).

## 2. Instant: "Pinned Light" → signature: *light leak + still-developing print*
- **Ground**: limewash `#e6e1d8` with two diagonal light streaks (α .35–.45) and noise at α .22. One light source, so shadows go down and to the right.
- **Slot frame**: an instant print. Paper is a gradient `#fdfcf9→#f4f2ec`. Borders: square print 30 px sides and top, 220–240 px bottom. Mini: 24/40 px sides/top, 130–140 px bottom. Wide: 24 px all round, 104 px bottom.
  Photo edge: a 1 px line at α .10 and an inner vignette of 40 px at α .10, plus a 128° gloss. Shadow: `blur 50, offsetY 30, spread −18, α .42` plus a contact shadow. Rotation is −4° to +4°, and the hero print stays within ±2°.
- **Distinctive moves** (what separates it from stock polaroid templates):
  1. **The hero print nearly fills the slide** (1010×1230, photo 950×975).
  2. **A light leak** on one or two prints per carousel: subtle, a radial `rgba(255,150,80,.18)→0`, 260×820, just outside one photo edge. A stronger leak reads as a rendering error.
  3. **The last print is still developing**: a milky overlay `rgba(214,218,206,.97)→0` at 160°, fading out by 74%. The end caption plays on it ("still developing. send to the group →").
     In a Reel/Story it animates from milky to clear over 2.5 s.
  4. **A handwritten date** in the margin.
- **Fixings**: exactly **one strip of washi per print**, inside the slide (sage `#b0bca0` or blush `#e2baaa`, α .82, multiply, light stripes and serrated ends). **No pins, and no tucked prints crossing seams.**
- **Caption**: Kalam 400, graphite `#2f2b27`, lowercase, 46–86 px, in the bottom margin only. The date is Kalam 40 in `#6a625a`. Kalam covers Devanagari.
- **Seams**: nothing crosses. The rhythm comes from alternating rotations (−1.2°, +1.8°, +0.9°, −1°, −1.4°).
- **1/2/3 photos**: 1 = one square print (63%). 2 = a large print 960×1150 with a mini overlapping its lower right corner (62%). 3 = a wide print on top with two minis below, overlapping its margin (68%).
- **Templates**: *Weekend Dump* (friends, 5–10 slides); *Birthday Wall* (a print per year, captions as wishes); *Couple Anniversary* (a print per month, dated, with the last one developing);
  *Shop Polaroids* (each new piece as a print with the price written in the margin).

## 3. Film: "Light Table"
- **Ground**: lightbox ivory `#ebe7de` with a glow per slide (radial `#fbfaf6`, 900×700).
- **Strip** (seam element *and* frame): film base `#1b1612`, 1130 px tall (y 56→1186), drawn once across the slide range. Sprocket holes are 34×48, r 7, at a 67.5 px pitch,
  set 5 px from the outer edge of each 86 px rail. That leaves a **32 px lane between holes and window for 28 px edge print**. Frame windows are 960×958, r 9, with an inner shadow.
  The frame pitch equals the slide width, so **every seam falls in the 120 px black gap between frames**.
- **Edge print**: DM Mono **28 px**, amber `#e09a3e`, top rail only, two items per slide: a frame number (`▸ 14`) and one invented code (`SR 400 · 7Q`). Never use real stock names.
- **Grease pencil**: one per carousel, `#c3311f` at α .88, an 8 px stroke, a superellipse loop (k = 4) with wobble and overshoot, drawn twice, plus one Kalam 700 word ("keeper.") at 72 px.
- **Type**: the title in Instrument Serif 60–84 below the strip, `#1d1a16`. Meta in DM Mono 28 caps, `#6e675d`, one line at most per slide.
- **1/2 photos** (round 2: no 3-up): 1 = a full frame, 960×958 (63%). 2 = either a half-frame pair 468×958 or **the strip cut and turned vertical with two wide frames, 788×582 and 788×612** (65%). Pick photos that are bright to the frame edge, so no dark band shows.
  A third photo goes to the next frame or slide, never shrunk. The end slide picks the strip up from a cut edge.
- **Templates**: *Road Trip Roll* (the swipe is the roll); *Concert Night* (turned-strip pairs with a grease-pencil "keeper"); *Then & Now* (a half-frame pair);
  **New Year: First Light** (the seasonal member of the family, positioned from `season-newyear`; the roll's first frame of the year).

## 4. Arch & window: "Jharokha" (sandstone day is the default; indigo night is a variant)
- **Ground (day)**: sandstone `#e7d6bf` with a high soft light (`rgba(255,246,230,.55)`) and multiply plaster noise (α .28). For **night**: `#211c2e` with soft-light noise and gold hairlines `#c9a862`.
- **Slot frame**: a cusped Mughal arch. The head is a cubic Bézier from (0, s) through (0, .40s), (.30w, .17s) to (w/2, 0), mirrored; s is about 0.5 w.
  Cusps: an inward offset along the normal of `d·(1−|sin(π·c·u)|)^1.6`, with c = 3–5 and d = 8–15 px. The apex is offset .9d.
  **Arches span about 90% of slide width**: one arch 970 wide, a pair 475 + 40 + 475, a trio 310/330/310 at full height (1080) with 16 px gaps.
  The outline is a carved line in terracotta `#9a6340` (day) or gold (night): two lines at 12/24 px out on a single arch, one line at 8–10 px out on a pair or trio.
  Overlays inside the clip: a soffit shade (`rgba(90,50,25,.35)→0` over the top 20%) and a glass sheen (118°, α .16 and .07).
- **Continuous wall, kept quiet**: a cornice of two terracotta hairlines at y 34/42, and **one** jaali plinth band from y 1276 (a 44 px lattice at α .38 under a 1.5 px rule). Nothing else: **no festoon, no garland**.
  Seams fall on solid wall (55 px margins).
- **Type**: Devanagari leads, in Tiro Devanagari Hindi 64–76, ink `#3a2619`, set on the wall below the arch. English follows in Cormorant italic 48, `#8c5434`.
  Labels sit on plaque pills (fill `#efe2cf`, a 1.5 px terracotta rule and an outline offset 5 px) with Tiro 34 and Cormorant italic 32.
- **1/2/3 photos**: 1 = one arch 970×1080 (62%). 2 = a pair 475×1040 (62%). 3 = a full-height trio (67%). Never drop the side arches lower: they fall to about 45%.
- **Templates**: *Mehendi ki Shaam* (wedding season, the mockup); *Sangeet Night* (night variant); *Jaipur Weekend* (sandstone, travel);
  *Festive Greeting* (a one-arch Status still, night variant for Diwali and Eid in season).

## Smaller sub-families (text only)
- **Stamp**: perforated postage-stamp frames (semicircle bites, r 9 every 26 px, punched in the ground colour) with a denomination corner (`₹5`, `२६`) and a wavy cancel mark that crosses
  two stamps across a seam. Photo area tops out around 55% because of the perforation border, so use it for 2–4 stamps per slide in a grid, or for one giant stamp. It fits travel and Valentine's.
- **Gallery mat**: a museum mat in bone `#f2efe8` with a 45° bevel (a 6 px light inner edge), the photo at 86% of the mat, a title card in small caps beside it, and a picture light
  (a radial glow from the top). It is the quietest family and fits wedding, portfolio and boutique "new collection" posts. The mat is thin (24–40 px) to keep 60%+.
- **Glass / fabric** (later): frosted glass panes with a blurred photo behind a sharp one; khadi or silk texture grounds with stitched-edge slots.
