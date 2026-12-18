# Review DA: Season 1 Wrapped (A1 carousel + A2 Reel)

Targets: feat/season-1-wrapped-carousel @ ff7b20f, feat/season-1-wrapped-reel @ 9f1afbb, both on feat/season-1 @ baea4e2. Spec: features/season-1.md (DA outcome MUST 2, 3, 5).
I tested on a local merge (A1 then A2; not pushed). Conflicts were wave3/index.ts, homeSplit.ts (both personal and creator) and notify-known-ids.json. I kept both lines each time, carousel first. tsc -b is clean.

## What is green on the merge (run one at a time)
- `qa/same.mjs` (base vs merge): 179 carousels/grids/puzzles + 117 stories identical, 0 different.
- **swipeTiming engine edit** (`src/engine/export.ts:992`): I computed `swipeSeconds` for every carousel × look × variable slide count on base and on the merge. The only difference is `w3-wrapped12`, which now runs 13.55 s instead of 15.8 s. No existing fixed carousel has 8 or more slides (the most is 5), and variable carousels were already `seq`. `longestSwipe` is unchanged (w0-dump 7 bodies, 15.00 s). So there is no regression.
- `qa/video.mjs`: all checks pass. The Wrapped swipe is 406 frames, 3.9 MB. All 6 Wrapped Reel cases (Short/Long × no music/70/175) have the right frame counts and are ≤ 13.3 MB.
- `qa/wave3.mjs` and `qa/wave3-reel.mjs` pass, 0 console errors. `qa/safezones.mjs` passes. `qa/overlay-touch.mjs` 25/25 (card 0 is still a carousel). `qa/music-song.mjs` 24/24. `qa/wrapped12reel-plan.mjs` 818 checks pass.
- The ExportSheet `slots > 10` one-liner changes no existing template: none has 10 or more slots without `seq`.
- Drafts round-trip, by my own Playwright check: both templates with 13 photos save 13/13 photos and reopen with them.
- Perf (harness, scale 3, real samples, a draw every 0.37 s):

  | Template | p50 | p95 |
  |---|---|---|
  | Wrapped Reel, Short | 25.6 ms | 40.8 ms |
  | Wrapped Reel, Long | 27.8 ms | 38.7 ms |
  | w2-beatdump, Short | 40.0 ms | 64.4 ms |
  | w2-beatdump, Long | 40.1 ms | 54.0 ms |

  A carousel slide takes 9–19 ms (the first draw of slide 8 takes 81 ms). loadSamples takes 1.1 s.

Pre-existing failures, also on base baea4e2, so not caused by Wrapped:
- `drafts-back` "open existing + Back: still one record, untouched" (1 of 26). Wrapped drafts are also rewritten on a plain Back.
- `drafts.mjs` AC1 aborts at `.a-sheet [role=tab]`, and MISC "not rewritten" fails (138 of 140 pass). Because AC1 aborts before its Hindi "card 0" step, that step never runs on Wrapped.
- `music-editor` "released start snaps to a downbeat" fails at 360 en and 360 hi (89 of 91 pass).

## MUST (5)

**M1. In the Reel, months start off the beat at many common tempos, including library songs.** `src/templates/wave3/wrapped12reel.plan.ts:55-58`. The 2.5 s cover cap moves the spare beats into the months. `each = (free - coverBeats)/12` then becomes fractional (1.083, 0.583, 3.417…), so the month wipes fall between beats.
- Measured: number of the 12 months that start exactly on a beat frame.

  | Length | BPM | Beats per month | On the beat |
  |---|---|---|---|
  | Short | 90, 92 (library) | 0.583 | 1/12 |
  | Short | 124, 126, 128 (library) | 1.083 | 1/12 |
  | Short | 75–92 and 121–144 | fractional | 1/12 |
  | Long | 90–94 | 1.75 | 3/12 |
  | Long | 134–184 | 2.58 / 3.17 / 3.42 | 1–2/12 |

- Only 120/94/104/112/145 bpm Short are fully on the beat.
- The Home card says "Your year, one beat a month", and the song screen badges it "On the beat". The beat dot pulses on beats while the plates change off them.
- Repro: `schedule(compilePlan(PLAN_SPEC,'short',{bpm:124}))`, then check `starts.filter(f => beatFrames.includes(f))`.
- Fix: keep `each` on the ½-beat grid (the largest of {4,3,2,1.5,1,½} that fits). Give the leftover to the cover even when it runs past 2.5 s (for example 124 bpm Short: cover 6 beats = 2.9 s). Or let the cover cap only choose between ½-beat options. Then add the check "every month start ∈ beatFrames or a half-beat" to `qa/wrapped12reel-plan.mjs` at 90, 124, 128, 175.

**M2. The panorama seam goes through a real portrait face (MUST 5).** `src/templates/wave3/almanac.ts:258-311`.
- Any photo narrower than the 1.96:1 window (every portrait, square or 4:3) covers the full width at zoom 1. A face in the middle therefore lands on the seam. Zooming in makes the face wider, so a face wider than about 0.14 of the photo can never reach a third.
- My `panoPlace` sweep, face boxes as the face finder returns them:

  | Photo | Face | Zoom | Clear | Face in window |
  |---|---|---|---|---|
  | 3:4 | 0.30 wide, centred (a selfie) | 1.5 | 0.03 | 0.02–0.47 |
  | 3:4 | 0.45 wide | 1.0 | 0.00 | 0.28–0.73 (the seam cuts the face in half) |
  | 9:16, 1:1, 4:3 | same faces | | same results | |

- The builder's own `qa/wave3.mjs` prints `WARN huge face portrait: … clear 0`. The shot "portrait with a face" uses a synthetic face box on the back of a head (dupatta-turned) at a heavy zoom, so it does not show this.
- Repro: `panoPlace` with `faces:[{x:0.35,y:0.25,w:0.3,h:0.4}]` on a 3000×4000 Img, window 680×346.7.
- Fix (lead/owner pick):
  - (a) When `clear < SEAM_CLEAR` for a found face, flag slot 05 in the Photos tool: "Face on the fold: a wide photo works best". The UI rule bans silent bad output.
  - (b) As well, when no safe zoom exists, choose the placement that keeps the face centre farthest from the seam, not zoom 1 centred.
  - Add a shot with a real front-facing selfie.

**M3. The Reel odometer breaks Hindi and long years (AC2).** `src/templates/wave3/wrapped12reel.ts:115-116` and `:71`. The odometer splits strings with `Array.from` (code points), so vowel signs are drawn alone in their own cells.
- Year "नया साल" renders as "नय◌ा स◌ा…" with dotted circles. Devanagari digits ("२०२६") are fine.
- `fitYear` returns one `fs` (`:339`, used at `:398`) for the whole odometer. A long year such as "Two thousand twenty six" shrinks it toward 30, and every month numeral 01–12 is then drawn at about half size. The same happens in the builder's own long-Hindi sheet, which also shows "द◌ो…" on the cover.
- Repro: `qa.shot({id:'w3-wrapped12-reel', text:{year:'नया साल'}, t:0.5, real:true})`, and the same with `t:3`.
- Fix: use `graphemes()` for the cells, and draw the month states at `NUM_FS` (the year's own size only applies to the year states).

**M4. Draft restore missed the 13-slot memory one-liner (MUST 3).** `src/drafts/codec.ts:145` still decodes a non-`seq` template with 6 or more slots at 1536. A fresh Wrapped editor uses 1280 (`Editor.tsx:506`).
- Reopening a 13-photo Wrapped draft holds 13 × 1536×2048 (about 164 MB of bitmaps) instead of about 114 MB. That is the path a 2 GB phone hits after the app was killed.
- Fix (one line, same rule as the Editor): `j.seq || tpl.slots >= 12 ? (rawIn.length >= 12 ? 1280 : …) : …`.

**M5. Merge fallout that the lead must resolve, or `qa/wave0-editor.mjs` fails on main.** On the merge (built site), it fails "Personal | Creator counts": got `Personal21|Creator12` (hi: पर्सनल21|क्रिएटर12). The carousel branch asserts 20|11, written before the Reel card existed.
- Also keep the carousel before the Reel in `SPLIT.personal`. `music-editor` "no Music tool on a template that is not a Reel" opens card 0, and `overlay-touch` and `drafts-back` assume card 0 is a carousel. If the Reel comes first, those break.
- The `wave3/index.ts` header comment gets rewritten in the merge. Keep the original header.

## SHOULD
- S1. The carousel's year field does not carry through. The index title "2026, filed." and the sign-off "अलविदा, 2026" are fixed defaults (`wrapped12.ts:153,156`). Someone who sets the year to 2025 gets 2026 on slide 8, which is stale data on screen. The Reel builds both from `text.year` (`wrapped12reel.ts:491-493`). Build `done` and `bye` from the year the same way, or leave the year out of the defaults.
- S2. With two faces, the fallback to "biggest face alone" leaves the other face 0.10 from the seam (under 0.15): `almanac.ts:240,309` (sweep "two faces": window 0.25–0.70).
- S3. Thresholds disagree: the Editor uses `slots >= 12` (`Editor.tsx:506`) and the ExportSheet uses `slots > 10` (`ExportSheet.tsx:256`). Use one rule (or a `many` flag on the template) so an 11-slot template later is not decoded differently in the editor and in the export.
- S4. In the swipeTiming edit, `seq` now means "shorten holds" (`export.ts:992`). Rename it to `fit` so the next reader does not take it for variable-slide logic. Behaviour is verified above.
- S5. Reel vs mockup: the mockup's top row "A YEAR IN TWELVE FRAMES · VOL. 2026 •" is dropped (deliberate, Reels top band). Put this on the owner shots page so the owner approves the change knowingly. The Instrument Serif weight note is already flagged.
- S6. The spec said no-music Short is 0.4 s a month. The build gives 0.6 s (cover cap, lead's call). Record it in decisions so the spec and the test agree.

## LATER
- L1. Panorama sharpness: a 13-slot image export decodes every photo at most 1792 px (`photo.ts:37`). The panorama window is 680 units = 4080 px across the two 2160 slides, so the hero photo is upscaled 2.3× (4:3) to 3× (3:4), and more at the seam zoom. It is fine on Instagram (1080 px), soft in the saved 2160 files. Option: a per-slot decode budget (panorama + cover larger).
- L2. With absurd long Hindi, the Reel end card's ask line collapses to "ए… व…" and the title to "दो…, दो…" (`wrapped12reel.ts:529-542`). Collapse to one field instead.
- L3. The scheduler gives months under 9 frames below 45 bpm (Short 30–44 bpm: 3–5 frames, the end card is half the video). This cannot happen today (`music/detect.ts:105` MIN_BPM 70). Assert the range if that ever changes.
- L4. `SongTemplates.tsx:118` takes the Short/Long length subtitles from `cards[0].t.beat`, which is now the Wrapped Reel's spec (outro 2/4, cutEvery 2). With a song, the frames depend only on bpm and AIM, so the numbers look the same, but this was not asserted.
- L5. On the Home card, the "8 slides" pill covers the template's own header text on the thumbnail. Every carousel card does this. Owner taste.

## Not tested
A real phone, including iOS Safari memory with 13 full-size photos. Real face detection in a browser: the harness has none, so faces are injected boxes. MediaRecorder on a device. A full UI-polish pass on every shot: I reviewed the long-Hindi sheets, the panorama, the type sheets and the 360 hi Home.
