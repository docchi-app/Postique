# Plan DA: Season 1 (Wrapped, Ek Dor, Three Lights)
Spec: features/season-1.md @ 40a2d4e. Design: scout/2026-12 r5 cards. Code read: wave0/wrapped.ts, wave2/beatdump.ts, engine/beat/{plan,clock,transitions,types,safe}.ts, engine/types.ts, engine/photo.ts, ui/ExportSheet.tsx, ui/Editor.tsx, templates/index.ts, ui/homeSplit.ts, fonts, qa/*.

## Verdict
All four templates are template-only. No change under src/engine/** is needed. Two one-line UI changes are needed for memory (MUST 3).
Two spec defaults would ship broken: Q2 (Reel tempo) and "Ek Dor Long = 6–8 photos". Wrapped has to leave the integration branch to make 24 Dec.

## MUST (5)
1. **Ship Wrapped alone, first, with two builders.** feat/season-1-wrapped-carousel and feat/season-1-wrapped-reel go to main on their own (normal Review DA and owner shots). They do not wait for feat/season-1 integration with Ek Dor.
   `src/templates/wave3/index.ts` (WAVE3) does not exist yet, so every builder would create it. Before spawning anyone, the lead seeds a stub on main: an empty `WAVE3` + `DRAFT_COPY`, `...WAVE3` first in TEMPLATES, an empty homeSplit row. After that each builder adds one line.
2. **Wrapped Reel timing: replace Q2.** The current default drops or repeats months. Evidence from plan.ts:
   - No music, Short, `cutEvery 1`: a beat is 0.8 s → 3 bars = 9.6 s = 12 segments. Take away the cover and the index and you get **9 months**. December is gone in the default preview.
   - No music, Long, `cutEvery 2`: 17.6 s = 22 segments. `photo = seg % 13` wraps, so **January to September play a second time**.
   - Song hits (rolls/drops) add and remove cuts, so a seg→month map built on cuts is unstable.
   - Engine transitions (whip/slide/glitch mix in a frozen frame) fight the designed wipe-up and the odometer. The mat and running head would slide around.

   **Change:** `beat: { cutEvery: {short: 2, long: 2}, noCuts: true, outroBeats: {short: 2, long: 4}, accents: 'beat' }`. Do not use `beat.photo`/`seg`. The template schedules months from `beat.timing.beatFrames` up to `outroFrame`:
   - The cover gets ≥2 beats.
   - Months per beat step = the largest of {4,3,2,1,½} where cover + 12·step fits. Spare beats go to the cover.
   - The deal-out to the index is the end card (the one transition point).

   **All 12 months always show.** Checked: 120 bpm Short = 16 beats → 2 + 12×1 + 2 (= the 7.9 s mockup). 70 bpm Short = 12 beats → half-beat months. No-music Short = 24 × 0.4 s → 1 beat (0.4 s) a month. No-music Long = 44 beats → 3 beats (1.2 s) a month.
   - Hits are ignored here (noCuts). That is OK because AC4 says hits are optional.
   - AC4 "all 8 transitions": they apply only to the cut into the index. Say so in the spec.
   - Use `stillBeat` on a month plate.
3. **Settle slot counts now (they cannot change after drafts exist), and cap memory.**
   - The engine has one `slots` per template, so Short and Long cannot use different photo counts. Ek Dor: **5 slots for both lengths**. Long gives each station more beats; the card's own fix is "4 beats per photo for 15 s". Delete "Long 6–8 photos".
   - Three Lights: **3 slots**. The cover triptych reuses the three body photos with different crops. Fixed templates have no "reuse if empty" UI.
   - Wrapped carousel: **13**. Order them slot 0–11 = Jan–Dec, slot 12 = cover, so a chronological multi-pick lands right.
   - Memory: `ExportSheet.tsx:256` uses `exportSideMany` only for `d.seq`. A fixed 13-slot template gets `exportSide(…,13)`, which is floored at **2048 px**: 13 × 2048×1536×4 B ≈ 160 MB before filtered copies. That is above the 2 GB-phone budget the comment there describes.
     Change it to `d.seq || d.tpl.slots > 10 ? exportSideMany : exportSide`.
     Also cap the preview decode for `slots >= 12` at 1280, as seq already does: `Editor.tsx:506`. Both are one-line UI edits; the lead must OK them.
4. **Ek Dor: no panorama bitmap; the camera is a pure function of t.**
   - A pre-rendered layer 6–13× wide is 14 040×1920 ≈ 27 MP at 1080 (more at preview DPR). That is over iOS Safari's ~16.7 MP canvas limit: it fails or draws blank. Even where it works it is about 100 MB.
   - Each frame, draw only what is in view: the sky gradient, roofs as a cached `Path2D` in world units, the string curve, the 1–2 visible prints, and the kite. That is cheaper than one big drawImage.
   - Cache only small things: arc-length table and roof paths per photo count; the matted print per Img at on-screen size. Use a WeakMap and drop it when the photo or filter changes.
   - draw() is called out of order: scrubbing, export, frozen frames for transitions, qa/same.mjs. So the spring camera is precomputed per `BeatTiming` (WeakMap<BeatTiming, Float32Array> at 240 Hz) and only *read* at `beat.f`. Never integrate across calls.
   - `noCuts: true` with no end-card boundary means 0 boundaries, so transitions have no effect (the pull-back is continuous). Rewrite AC4 for Ek Dor: "transitions not applicable". Hiding the row when `boundaries()` is empty is a SHOULD.
   - Stations come from `timing.beatFrames`: intro 2 beats, then 5 photos × k beats, then the pull-back. k = floor(free beats / 5), at least 2 (1 at very slow tempos). A Short at 70 bpm has only 12 beats.
   - Fix the spec text: "a photo every 2nd beat, 2 beats rest" contradicts the approved r2 design (one station every 3 beats, 2 beats of rest).
5. **Wrapped panorama with real photos.** The mockup seam was hand-cropped (r3) to sit on sky or water. A user's photo in the 2040×1040 window crosses the seam at x=1080 (slide 3|4).
   - Crop keeps a found face/focus ≥15% of the window width away from the seam. Shift `fx` to put it in the left or right third.
   - A portrait photo in this slot zooms to a thin band. Show it, and hint the slot "wide photo".
   - Put a portrait and a face sample through AC5.

## SHOULD
- **December never gets a plate on the carousel.**
  - Bodies: S2 01–02, S3–4 one month, S5 03/04/06/07, S6 08–09, S7 "10 or 11". That covers 10 months; two (incl. Dec) exist only as index thumbs.
  - Default: S7 = 3-up 10/11/12 at ≥65% photo, panorama = month 05.
  - Alternative that also cuts the ask to 12 photos: cover = December's photo.
- **Odometer:** Instrument Serif digits are proportional, so a drum roll jitters. Put each digit in a fixed cell (the widest digit's width), measured once per font and type style.
  - The type styles swap the `serif` role, so test the odometer in every style (AC2).
  - Year as a field (default "2026"). Roll from year−1 only when the field is numeric; otherwise no roll.
- **Fonts (Q1):** agree with the default.
  - No new faces in engine/fonts.ts. Tiro only through the typestyle on-demand loader; Anek fallback otherwise.
  - Instrument Serif has only weight 400 (no Light), so 232 px numerals will look heavier than Cormorant Light. Flag this on the owner shots and don't fake it with a thin stroke.
- **Index (12 cells) every frame** at 60 fps preview: drawImage from 1280–2048 px sources 12× a frame is heavy on mid phones. Cache a small cover-crop per Img (WeakMap) for the cell size.
  - Measure p95 against w2-beatdump for the Reel too, not only Ek Dor.
- **Ek Dor captions** sit screen-anchored inside the REELS bands (`safe.ts`), not world-anchored. If they ride the camera, qa/safezones STRICT will catch them mid-glide.
- **Three Lights:** keep it abstract (no flag, chakra or emblem; Flag Code/Emblem Act).
  - "78th Republic Day" is correct for 26 Jan 2027. Make it a field, not computed.
  - Tinted paper per slide and the horizon line are plain strip-wide draws: trivial.
- **QA scripts to extend:**
  - qa/video.mjs and qa/reels-exports.mjs cases for both new Reels: short/long, no music, 70 and 175 bpm.
  - qa/notify-known-ids.json: the new ids.
  - Re-run home-tabs/feed shots; Home order changes.
  - qa/same.mjs is unaffected for existing ids.
  - Add a unit check: "12 months scheduled at 60/90/120/175 bpm and no music, both lengths".
- **Home:** both Wrapped cards on both sides (as w0-wrapped is), `isNew`, Reel with `kind: 'reel'`.
- **Remove "short year 6 frames if cheap".** It is not cheap: variable slides (`defineSeq`) are cover + N bodies with their own slots, and a two-slide panorama does not fit that model. Move it to LATER.

## LATER
Short-year (6 frames) variant · seasonal Home ordering by date (Wrapped down after 5 Jan, Ek Dor up) · hide the Transitions row when a plan has no boundaries · per-slot photo hints ("something warm/white/green") · Lohri/Pongal skins, Airmail/Train (shared travel.ts) · a 60 bpm "slow" Wrapped Reel.

## Builder split and order
| Builder | Scope | Size | Start | Target |
|---|---|---|---|---|
| W-A1 | w3-wrapped12 carousel + `wave3/almanac.ts` (palette, mat/bevel, month names EN/HI, copy), first checkpoint push ≤2 h | M | now | merged 22 Dec |
| W-A2 | w3-wrapped12-reel (scheduler, odometer, wipe, deal-out); uses its own helpers until almanac.ts lands, then imports it | M | now | merged 22 Dec |
| W-B | w3-ekdor + `wave3/travel.ts` | L (highest risk) | now (different files) | 8 Jan |
| W-C | w3-threelights | S | after Wrapped merges (or W-A1 does it after its carousel) | 18 Jan |

Engine changes: none under src/engine/**. Two UI one-liners (MUST 3) go in the W-A1 branch, with the lead's OK.
