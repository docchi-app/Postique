# Review DA: Three lights (w3-threelights), Republic Day carousel
Target `feat/season-1-republic` @ 9acdcf9 (base `feat/season-1` @ baea4e2). Reviewer: Review DA (report only, no code changes). 2026-12-18.
Method: read the diff, matched it to `scout/2026-12` season-republic.html/.png/philosophy, rendered stress frames on the QA harness
(`qa.shot`, dev server, `--samples` photos), and ran the suites listed at the end. Unless noted, file:line means `src/templates/wave3/threelights.ts`.

## Verdict
Close to the mockup and solid: sizes, paper tones, 16/20 margins, horizon at 433.33 with one strip-wide gradient (continuous across seams),
photo area 63.2% on the cover and 64.8% on slides 2–4, abstract only (no flag, chakra or emblem), and the real Hindi copy renders in all 9 type styles
with nothing clipped. **One MUST.**

## MUST
1. **A long swipe hint runs over the tagline and off the slide's left edge** (AC2: "never clip").
   `:178` reserves the swipe hint's full width (`swW`, no cap), `:179` gives the tagline whatever is left (can go to zero or below), and `:186` draws the hint at full length.
   The tagline, which is the real content, is cut to "my…". A longer hint overlaps the tagline and is cut off at x<0.
   Repro: harness `qa.shot({id:'w3-threelights', text:{swipe:'swipe right to see all three lights of my day from the morning to the evening walk home →'}})`.
   The cover shows "…GHTS OF MY DAY…" starting off-slide and printed over "my…". With `text:'en'` or `'hi'` (the builder's own stress shots), the tagline is just "Su…" / "दोस्तों…".
   Fix direction: cap the hint (say ≤40% of the row) and ellipsize it like `labels()` does, so the tagline keeps the rest. Or the reverse: give the tagline priority and drop the hint when it doesn't fit.

## SHOULD
1. **Slot-3 crop is tuned to the sample and applied to every user photo.** `:45` `{zoom:1.28, fy:0.92}` (and the cover band `:51` `[1.3, 0.8]`) crop a person's photo to its bottom.
   With no face found (back of the head, hands, objects), the top of the subject is cut. Faces are fine: the engine's face crop wins.
   Repro: `addPhoto('tall', dupatta-turned.jpg)` and then `use:['tall','tall','tall']`. Slide 4 cuts the top of the head, while slides 2–3 (zoom 1, fy .5) frame it fine.
   Also with `friends-dhaba` in slot 3, the chai glass is cut at the top edge.
   Suggest: apply the tuned crop only when `img.sample` is set; user photos get zoom 1 and fy ≈ 0.45.
2. **The Colour tool barely does anything, and one choice breaks the idea.** `:254` offers 4 accents, but the accent only colours the first third of the 2 px horizon (`:193`).
   Picking a colour shows no visible change on a phone. The green `#3E7A3A` turns the saffron→ivory→green day into green→grey→green.
   Repro: `qa.shot({id:'w3-threelights', accent:3})`.
   Suggest: drop green from `accents` and let the accent also tint something people can see (e.g. the kesari word ink), or keep only saffron tones.
3. **Devanagari face differs from the mockup.** The philosophy makes Tiro Devanagari (a serif) the display face for केसरी / सफ़ेद / हरा and the cover title.
   The default `original` style draws them in Anek (a sans), so the cover and words read less "editorial" than the approved PNG. This is spec Q1's flagged default.
   Lead/owner call: either accept it, or set `typeDefault` to a style that carries Tiro (`editorial` looks closest in the harness sheet, and it loads on demand).
4. **"Sample photos" pill covers the occasion label.** Editor 390 shot (`editor-390-en.png`): the pill sits on "78TH REPUBLIC DAY" (the "7" is hidden). The same thing happens on the Home card, where the "4 slides" and "New" chips cover both labels.
   Both are existing app chrome, but this template puts text exactly there. UI polish ("no clipped pills"). Suggest: accept for the Home card; in the editor, check whether the pill can sit lower for this template, or accept it as known.
5. **Tech type style: the noon sentence shrinks to one tiny line.** Repro: real Hindi copy with `pack:'tech'`. Slide 3's c2 becomes a single line of about 9 units, much smaller than the other slides.
   `fitLines` (`:138`) chooses 1 balanced line at a small size because the font is wide. Cosmetic. A floor so it wraps to 2 lines before shrinking below about 11 would keep it even.

## LATER
- In Hindi UI mode, the canvas still starts on the English defaults ("my India, in three lights.", "78TH REPUBLIC DAY"). The Hindi set exists only in DRAFT_COPY (harness), as in the other templates.
  A Hindi example-words button is a cross-template feature.
- Mockup cover band 2 uses fx 58%. `cover()` has no fx, so the cup sits slightly left of where the mockup has it. Negligible.
- `spaceWidth` (`:84`) counts letter-spacing per grapheme, but `spaced()` spaces Devanagari per word. This overestimates Hindi label width (it truncates early, on the safe side). Not visible with the shipped copy.

## Checked and OK
- Matches the mockup: cover triptych 106.67×320 ×3 with gap 4; plates 328×320 at y 36; word 37.3 / sentence 13.4 italic in a 200-wide column at x 140; mono labels 9.5 at y 28;
  title 34.7 / tagline 14.7; papers #F4E1CB / #EDEBE4 / #D3DEC8 with the html's inks; ring and shadow per slide; horizon stops 0/.33/.5/.67/1 over the whole strip.
- Abstract only: no flag, chakra, emblem or flag hues. Copy: "78th Republic Day" is right for 26 Jan 2027, and it is a field.
- Hindi: the real DRAFT_COPY.hindi set renders in all 9 type styles (9 distinct hashes after `qa.pack()`), with no clipping, every mark clear of the photo and horizon, and labels ellipsized without overlap.
- Long text: the en/hi stress sets and long Latin/Devanagari words/titles all shrink and then ellipsize. Sentences stay above the horizon. All fields empty: no errors, clean slide.
- Faces: `qa.makeFace()` in all 3 slots keeps the face in every crop, including slot 3 at zoom 1.28.
- Animation start (t=0.3): bands rise in turn and words fade. Nothing is drawn over a seam.
- Registration: WAVE3 + DRAFT_COPY, first on Home on both sides with isNew, NOTIF_NAME, notify-known-ids.
- Suites, run one at a time on a built site: `qa/wave1-editor.mjs` ALL OK, `qa/wave0-editor.mjs` 0 fails (counts 20/11), `qa/notify-ids.mjs` ids ok (26/26).
- `qa/drafts.mjs ONLY=AC1` **fails identically on origin/main** (`.a-sheet [role=tab]` click timeout), so it is pre-existing and not caused by this branch.
  As a result, this template's draft round-trip could not be proven by AC1. It has no seq/variable slides and uses only generic fields and slots, so the risk is low.
- Not re-run by me: same.mjs and exports.mjs (the builder reports them clean).
