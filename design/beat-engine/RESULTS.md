# W2 beat engine: results (branch feat/beat-engine)

Checked on the final commit with the dev server (Chromium headless, software canvas). No audio anywhere: S2 decides it.

| AC | Result |
|---|---|
| AC1 build, same.mjs | `npm run build` clean. `qa/same.mjs` vs main: 179 carousels/grids/puzzles identical, 108 stories identical; only flashcut and countdown differ (expected). w2-beatdump is new. |
| AC2 `qa/beat.mjs` | 4753 checks pass: no-music grid (every cut 24 frames, Short 9.6 s / Long 17.6 s for cutEvery 2), 12 tempos x Short/Long x 3 templates, drifting beats, late first beat, 9-frame minimum, Auto rule table + snapshot. |
| AC3 `qa/transitions.mjs` | Windows in frames (Flash 1+5, Zoom 1+6, Slide 3+3, Whip 2+2, Glitch 0+6, Fade 3+3; 120-250 ms), 0 diff outside, strongest frame is the cut frame for all six, seeded (two runs + fresh page identical), cold seek = played, contact sheet `transitions-contact.png`. |
| AC4 `qa/video.mjs` | flashcut + countdown x Short/Long x {none, 90, 128, 175 BPM}, beatdump, plain-cut spike tests (top-N frame jumps = the cuts exactly), 20 s Long (600 frames) with Glitch: all exactly the plan's frames, constant 30 fps PTS, H.264 1080x1920, <= 14.2 MB, first take every time (no retry). Densest Glitch cases (beatdump Long at 90 and 175 BPM, a cut every beat) 12.7 and 13.2 MB. |
| AC5 `qa/reels-ui.mjs` | 60 checks, 390x844 and 360x800, en + hi: blocks on flashcut only, Short/Long changes loop length + export sheet text, all 8 transitions reach the preview and the draft, tiles 72x96, first/last tile 16 px from the edge with a peek, 0 console errors. |
| AC6 cost rule | One live draw per frame and at most one frozen render per cut over a 528-frame Long export (Glitch needs none). 3 x 600-frame exports: heap 3.7 -> 3.8 MB (+2.7%). Preview window cost: see caveat 1. |
| AC7 Home cards | A card sends no `reel`: Short, no music, no transitions, loops with no hold. Not run: `qa/feed.mjs` (W1 owns it). |
| AC8 | `qa/exports.mjs` ok (flashcut, countdown, beatdump too); `qa/safezones.mjs` PASS (same known cases). New `qa/beat-zones.mjs`: Short and Long, every accent frame, 9 type styles, Story and Reels bands: PASS for default text; only the 48-char English and the Hindi test lines (very long text) overflow the Reels right strip, listed as known. |
| AC9 `qa/drafts-reel.mjs` | Round trip, old record, v:2 / bogus / odd values -> Short/Auto, no CantOpen; main's codec opens a W2 record and drops `reel`; `sameEdits` sees length and transition. |
| editor-perf | Same numbers as main (edit p95 16.8 ms, detent worst 50 ms, finger drag worst 17-33 ms at 4x), one noisy run showed edit p95 33 ms. |

## Times
- 600-frame export (20 s, Glitch): 16.2, 16.6, 16.4 s (about 36 frames/s), WebCodecs, unthrottled headless. 528 frames (flashcut Long): 14-16 s.
- Not tested: a real low-end phone, MediaRecorder fallback late-frame count, iOS Safari.

## Caveats the lead should know
1. **Preview window cost misses the 1.25x target for three effects in headless software canvas at 4x CPU:** Flash 1.2, Zoom 1.2-1.4, Glitch 1.2-1.4 pass or are near; Slide 1.8-1.9, Fade 1.5-1.7, Whip 2.5-3.2 (full-frame blits are CPU work there; a phone canvas is GPU). Mitigations already in: the incoming frame is painted one frame before the window, Glitch needs no extra render, Whip blits only the visible part. `qa/editor-perf.mjs` reports the numbers and fails only past 3.0. Worth a real-phone check.
2. **Not on Home yet:** `w2-beatdump` is `hidden: true`. Un-hide it with its line in `homeSplit.ts`, add its id to `qa/notify-known-ids.json` and run `node scripts/trending-ids.mjs` (otherwise qa/notify-ids.mjs and the trending check fail). Also mark flashcut and countdown/beatdump `kind: 'reel'` as planned.
3. **pages.yml not dispatched:** its `deploy` job has no branch guard, so a dispatch on a feature branch would deploy it to production. Its build steps were run locally (`npm run build`, trending ids check, native-api check). android.yml ran green on the branch push.
4. **Look changes you will see:** flashcut words are now fitted to a Reels-safe width (230 units, centred at x=165) and pop in from 0.78x instead of 1.5x, so no text touches the Reels bands on any accent frame; flashcut's built-in white flash is gone (it is the Flash transition now, so Home cards and Cut show none); countdown's reveal text moved up (above y=494) and pops by scale. Existing flashcut drafts go from 6 s to 9.6 s (Short).
5. **Auto with cutEvery 2** can only reach pool slots 0 and 2 (the spec's `(ci*7+3)%4`): at 128 BPM it never picks Whip or Zoom for flashcut. Beatdump (a cut every beat) reaches all four.
6. **Outside my file list (not touched):** `src/engine/ladder.ts` samples `template.duration` (the Short length) for its photo-size dry run; `src/drafts/snap.ts` thumbnails render the Short plan. Neither breaks anything.
7. Look panel at the half detent on 360x800: the Reel tab's content (split + transitions) is taller than the half sheet, so the tile labels sit under the fold and the body scrolls; at 390x844 everything fits. The hint line shows at the full detent only, as other hints do at half.
