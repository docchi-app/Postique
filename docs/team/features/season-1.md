# Season 1: 2026 Wrapped (carousel + Reel), Ek Dor kite Reel, Three Lights (Republic Day)
Status: planned · Tier: T2 (new templates) · Branch: feat/season-1 (integration) ← feat/season-1-wrapped, feat/season-1-kite, feat/season-1-republic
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

## DA outcome
(lead fills after the Plan DA)
## Built
## Review DA findings + resolution
## Decisions (→ D-061)
## Incidents / Later
