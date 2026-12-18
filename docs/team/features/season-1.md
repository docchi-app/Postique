# Season 1: 2026 Wrapped (carousel + Reel), Ek Dor kite Reel, Three Lights (Republic Day)
Status: LIVE (merged to main 2026-12-18, owner OK D-062) · Tier: T2 (new templates) · Base branch: feat/season-1 @ baea4e2 (empty wave3 registry first in TEMPLATES + harness copy hook). Builder branches from it: feat/season-1-wrapped-carousel (W-A1), feat/season-1-wrapped-reel (W-A2), feat/season-1-kite (W-B), later feat/season-1-republic (W-C). Wrapped merges to main ALONE first.
Report to: session_01DKV8rjLt74T7AHXRX1rfmu   (use this id with send_message, not "@parent")

## Goal
Ship the three ideas the owner approved from scout round 5 (2026-12-18, D-061), in time for their dates:
**Wrapped** (live by 24 Dec, people post year recaps 25 Dec – 5 Jan), **Ek Dor** kite Reel (live by 8 Jan, Sankranti 14 Jan), **Three Lights** (live by 18 Jan, Republic Day 26 Jan).
Hand-coded templates like wave 0–2 (the template factory is not built yet).

## Non-goals
No template factory/data format (study A, later). No new music. No other scout ideas. No change to the existing "Year wrapped: 5 slides" (it stays; the new one leads Home).

## Design source (approved by the owner; match it)
Branch `scout/2026-12` @ acf2875, folder `docs/team/mockups/scout-2026-12-r5/`:
- Wrapped: `wrapped-carousel.png`, `wrapped-reel.png/.webm`, `src/wrapped-carousel.html`, `src/wrapped-reel.html`, `src/wrapped.cards.md` (slide list, sizes, timeline), `*.philosophy.md`.
- Ek Dor: `travel-kite.png/.webm`, `src/travel-kite.html`, `src/travel-kite.video.html`, `src/travel-kite.philosophy.md`; shared engine notes in `docs/team/research/scout-2026-12-r5.md` §1 "Travelling-object Reels".
- Three Lights: `season-republic.png`, `src/season-republic.html`, `src/season-republic.philosophy.md`.
The HTML sources have exact sizes, colours, eases. Read `git show origin/scout/2026-12:<path>`; never merge that branch.

## Context to read
START.md (UI quality bar), qa.md, architecture.md (first 30 lines), design-system.md "Template art rules", features/variable-slides.md, features/music-r1.md (beat plan), features/b048-beat-hits.md (hits; skim).
Code patterns: `src/templates/wave0/wrapped.ts` + `wave0/kit.ts` (carousel), `src/templates/wave2/beatdump.ts` + `src/engine/beat/*` (beat Reel), `src/templates/index.ts`, `src/ui/homeSplit.ts`, `src/templates/fonts.ts`, `src/engine/fonts.ts`, `qa/notify-known-ids.json`.

## The templates
| id | Name (EN / HI) | Kind | Slides / length | Photos | Builder |
|---|---|---|---|---|---|
| `w3-wrapped12` | 2026 in twelve frames / बारह तस्वीरें, एक साल | carousel 1080×1350, seamless panorama on slides 3–4 | 8 slides | 13 (cover may reuse a month); variable-slides "short year" = 6 frames if cheap | W-A |
| `w3-wrapped12-reel` | Twelve frames, one year / बारह तस्वीरें | beat Reel 9:16 | Short: one month per beat (12 + cover + index end card); Long: one month per 2 beats | 13 | W-A |
| `w3-ekdor` | Ek Dor: the kite reel / एक डोर | beat Reel 9:16, travelling object | Short 4 photos (a photo every 2nd beat, 2 beats rest); Long 6–8 photos | 4–8 | W-B |
| `w3-threelights` | Three lights / तीन रोशनियाँ | carousel 1080×1350 | 4 slides (triptych cover + केसरी, सफ़ेद, हरा) | 4 (cover reuses the three) or 6 | W-C |

## Acceptance criteria
AC1 Looks match the approved mockups (layout, palette, type hierarchy, frame language); photos fill ≥60% of every slide/frame at rest, as measured in the cards.
AC2 Text never on a photo edge cut or a carousel seam; inside safe zones (stories/Reels bottom band per engine/beat/safe.ts); long captions fit/shrink, never clip; Hindi renders in every type style and in Hindi UI mode.
AC3 Editable: every caption/title as a field with EN default + Hinglish + Hindi copy (DRAFT_COPY); photos via the normal slots; accent/palette follows existing conventions. Ek Dor: the object is selectable at least between kite and one other object only if cheap (default: kite only).
AC4 Reels: work with no music (fixed grid), with Postique beats and My songs (hits optional), Short and Long, all 8 transitions + Auto; exports pass qa/video.mjs (frame count, H.264 1080×1920, ≤15 MB). Ek Dor camera: spring-follow with the object leading, photo rest centred, finale pull-back; panorama layers pre-rendered once per photo set (never per frame); preview p95 frame time no worse than w2-beatdump on the qa harness.
AC5 Carousels: seamless strip export (per-slide images) correct; panorama crosses the seam as designed; variable slides only where the spec says.
AC6 Registered: src/templates/wave3/ (WAVE3, DRAFT_COPY), first in Home (seasonal), homeSplit entries with kind and isNew, ids added to qa/notify-known-ids.json, samples set (use public/samples like the mockups).
AC7 No regressions: qa/same.mjs 0 diffs on existing templates, drafts, back, exports, video suites green (run one suite at a time); bundle/OTA unaffected except new code.
AC8 Phone-real shots (390 px wide UI + exported frames) for the owner review page, on branch design/season-1 (pushed once).

## Files owned
W-A: src/templates/wave3/wrapped12.ts, wrapped12reel.ts (+ any shared wave3/almanac.ts). W-B: src/templates/wave3/ekdor.ts (+ wave3/travel.ts helper). W-C: src/templates/wave3/threelights.ts.
Shared, ONE-LINE edits only (lead resolves conflicts at merge): src/templates/wave3/index.ts, src/templates/index.ts, src/ui/homeSplit.ts, qa/notify-known-ids.json, src/templates/fonts.ts, src/engine/fonts.ts.
Engine changes (src/engine/**) need the lead's OK first (message, don't wait: proceed on the default below).

## Defaults for open questions (proceed; flag in report)
Q1 Fonts: Cormorant Garamond / DM Mono in the mockups → default: use the app's loaded faces (Instrument Serif for numerals/captions, Space Mono for labels) to avoid new downloads for every user; Tiro Devanagari Hindi only if it loads on demand like typestyle does, else Anek Devanagari. Flag if the look suffers visibly.
Q2 Wrapped Reel tempo: plan in beats (`cutEvery` short 1, long 2); at slow songs the plan may drop months (keep cover, ≥8 months, index). Default: the plan compiler's normal behaviour; no special-casing beyond that.
Q3 Ek Dor camera/panorama: implement inside the template (draw at t from BeatClock) with a small wave3/travel.ts helper; no engine change. If an engine hook is truly needed, message the lead with why.
Q4 Old "Year wrapped: 5 slides": stays, moves after the new one.
Q5 Lohri/Pongal skins, Airmail/train variants: not now (LATER).

## QA steps
qa.md gate + "UI polish" checklist; qa/same.mjs, qa/video.mjs, qa/exports.mjs, qa/safezones.mjs, drafts, back; new: photo-area check per slide (script or measured in report); Ek Dor perf (p95 frame time on harness).
GitHub usage (D-057): push only at real checkpoints; at most one workflow_dispatch of android.yml per branch at the end; never re-run in loops.

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting. Report at 250K context and hand off from your last pushed commit.

## DA outcome (Plan DA session_01DKV8rjT1D6vtqtqTZQbVRG, report docs/team/research/da-season-1.md on da/season-1) — ALL MUST + listed SHOULD taken; these OVERRIDE the sections above
MUST 1 Wrapped ships alone, first, two builders (carousel W-A1, Reel W-A2), straight to main after Review DA + owner shots. W-C (Three Lights) starts after Wrapped.
MUST 2 Wrapped Reel timing (replaces Q2): `beat: { cutEvery: {short: 2, long: 2}, noCuts: true, outroBeats: {short: 2, long: 4}, accents: 'beat' }`. Never use beat.photo/seg. The template schedules months from `beat.timing.beatFrames` up to `outroFrame`: cover ≥2 beats; beats per month = largest of {4,3,2,1,½} so cover + 12 months fit; spare beats go to the cover; the deal-out to the index is the end card (the only transition point). ALL 12 months always show (120 bpm Short = 2 + 12×1 + 2; no-music Short 0.4 s a month; no-music Long 1.2 s a month). Hits ignored (noCuts). Transitions apply only to the cut into the index (AC4 reworded). `stillBeat` on a month plate. Unit check: 12 months scheduled at 60/90/120/175 bpm and no music, both lengths.
MUST 3 Slot counts frozen: Wrapped carousel 13 (slots 0–11 = Jan–Dec, 12 = cover), Wrapped Reel 13 (same order), Ek Dor 5 (both lengths; Long = more beats per station), Three Lights 3 (cover triptych reuses them with other crops). Memory (lead OK given): `src/ui/ExportSheet.tsx:256` → `d.seq || d.tpl.slots > 10 ? exportSideMany : exportSide`; `src/ui/Editor.tsx:506` cap preview decode at 1280 for `slots >= 12` (as seq does). W-A1 makes both one-liners.
MUST 4 Ek Dor: NO panorama bitmap (27 MP > iOS canvas limit). Draw only what is in view each frame (sky gradient, roof Path2D in world units, string curve, 1–2 visible prints, kite). Cache small things only (arc-length table, roof paths per photo count, matted print per Img at on-screen size; WeakMap, dropped on photo/filter change). Spring camera precomputed per BeatTiming (WeakMap<BeatTiming, Float32Array> at 240 Hz) and READ at beat.f; draw() must be a pure function of t (scrub, export, frozen frames, same.mjs). `noCuts: true`, no end-card boundary → transitions not applicable for Ek Dor (AC4 reworded). Stations from timing.beatFrames: intro 2 beats, 5 photos × k beats (k = floor(free/5), ≥2; 1 at very slow tempos), then pull-back. Design = one station every 3 beats with 2 beats rest (r2), not "every 2nd beat".
MUST 5 Wrapped panorama (slides 3–4): crop keeps a found face/focus ≥15% of the window width away from the seam (shift fx to the left or right third); a portrait photo zooms to a band: allowed, and the slot hint says "wide photo". Test with a portrait and a face sample.
SHOULD taken: December gets a plate (S7 = 3-up 10/11/12 at ≥65% photo; panorama = month 05) · odometer digits in fixed-width cells, tested in every type style; year is a field (default "2026"), roll from year−1 only if numeric · fonts per Q1, no new faces in engine/fonts.ts, Tiro only via the typestyle on-demand loader; flag on shots that Instrument Serif 400 is heavier than Cormorant Light · cache small cover-crops per Img for the 12-cell index; measure p95 vs w2-beatdump for both Reels · Ek Dor captions screen-anchored inside REELS bands · Three Lights abstract (no flag/chakra/emblem), "78th Republic Day" is a field · QA: video/reels-exports cases (short/long, no music, 70 and 175 bpm), notify-known-ids, NOTIF_NAME entries, Home shots · Home: both Wrapped cards on both sides, isNew, Reel kind 'reel'.
Removed: "short year 6 frames", "Ek Dor Long 6–8 photos". LATER (→ backlog): short-year variant, seasonal Home ordering by date, hide Transitions row when a plan has no boundaries, per-slot photo hints, Lohri/Pongal skins, Airmail/Train, 60 bpm slow Wrapped Reel.
## Built
Integration feat/season-1 @ 8ca7230 (lead merges + fixer). Templates in src/templates/wave3/: wrapped12.ts + almanac.ts (carousel, 13 slots, panorama face-safe crop), wrapped12reel.ts + wrapped12reel.plan.ts (noCuts month scheduler on ½ beats, cover ≤2.5 s, grapheme odometer), ekdor.ts + travel.ts (in-view drawing, precomputed spring camera, stations from beatFrames, kite kept on screen), threelights.ts. Shared: export.ts swipeTiming shortens holds for 8+ slide carousels (only w3-wrapped12 affected); slots > 10 → exportSideMany / 1280 preview / 1280 draft restore (ExportSheet, Editor, drafts/codec); LiveCanvas onTime + Editor hides Words outlines of fields not on screen in Reels. New QA: wrapped12reel-plan, wave3, wave3-reel, wave3-ui, wave3-reel-ui, ekdor, ekdor-ui. Shots: design/season-1 @ 101c2d7 (+ per-template design/season-1-* branches).
Pre-existing failures (same on main, not ours): drafts AC1 b1, reels-shots (opens card 0), reels-ui 2, music-editor 2 (360x800 downbeat snap).
## Review DA findings + resolution
Wrapped (M1 ½-beat months, M2 panorama faces, M3 odometer graphemes, M4 codec cap, M5 merge counts), Ek Dor (M1 Short rests ≥0.8 s, M2 kite size, kite on screen), Three Lights (M1 swipe hint cap + SHOULDs) — all fixed. Integration QA: Ek Dor story top band, Reel Hindi name, stray Words outline — fixed.
## Review DA findings + resolution
## Decisions (→ D-061)
## Incidents / Later
