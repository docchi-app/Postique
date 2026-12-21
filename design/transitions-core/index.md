# Transitions core: owner mockup clips (D-085 / D-086)
Branch `design/transitions-core`. Clips are 540x960 (9:16), 30 fps, 9.7 to 10 s, with a Postique song from `music/v1` (local review only, do not ship). Compare clips are side by side (not 9:16).
Overlay: top-right dot = beat (orange = bar start, hollow = skipped beat); bottom strip = beat ticks, orange diamonds = change points; the orange pill near each change = what changes, which beat, offset in frames, transition + length.
Re-render: `python3 design/transitions-core/render.py out && design/transitions-core/compare.sh out && python3 design/transitions-core/check.py out`

| Clip | What it shows |
|---|---|
| `clips/1a-twelve-frames-BEFORE.mp4` | Twelve frames today: cover, 12 months, end card on Dhol Bounce 124 BPM. Months are hard cuts; one blip at the end card. |
| `clips/1b-twelve-frames-AFTER-lively.mp4` | Same, new rules: a transition at all 13 changes (12 months + end card), each ends on a beat; Lively = about 0.4 beat (6 frames). |
| `clips/1-compare-BEFORE-vs-AFTER.mp4` | 1a left, 1b right, one soundtrack. |
| `clips/2a-photo-reel-AFTER-Auto-Calm.mp4` | Personal photo-cut Reel (cut every 2 beats, Desi Swag 104 BPM), Auto at Calm: fades and slides, about 1/2 beat (7 frames). |
| `clips/2b-photo-reel-AFTER-Auto-Bold.mp4` | Same photos, Auto at Bold: whip / zoom / glitch / flash, a 3-frame snap just before each beat. |
| `clips/2c-photo-reel-AFTER-named-Fade-Calm.mp4`, `2d-...-named-Whip-Bold.mp4` | Named Fade at Calm and named Whip at Bold, for comparison with Auto. |
| `clips/2-compare-Auto-vs-named-Calm-Bold.mp4` | 2x2: Auto-Calm, Fade-Calm / Auto-Bold, Whip-Bold. Audio from 2a. |
| `clips/3a-creator-offer-BEFORE.mp4` / `3b-creator-offer-AFTER-Lively.mp4` / `3-compare-...` | Creator "offer" ticket on Neon Drop 126 BPM. Before: fixed 9-frame (0.3 s) dissolve at template timing, off the beat (see the +/- frame offsets in the pill). After: same engine as Personal, Creator Auto at Lively, on the beat. |
| `clips/4a-countdown-BEFORE.mp4` / `4b-countdown-AFTER-Bold.mp4` / `4-compare-...` | Countdown 8 to 1 plus end card (one number per 2 beats, Neon Drop). Before: hard cuts, one end-card blip. After: a punch at every number, Auto at Bold. |
| `clips/5-fast-song-every-2nd-beat.mp4` | About 157 BPM: a change on every 2nd beat only (hollow dots = skipped beats), each photo about 0.77 s. |

## Numbers (check.py, from the rendered clips)
- Every change frame is the rounded beat frame: offset at most 0.5 frame (pills show it); the window ends on it (AC2 shape).
- Auto vs named inside transition windows (mean abs diff / 255): Auto-Calm vs Fade-Calm 23.0, Auto-Bold vs Whip-Bold 34.9, Auto-Calm vs Auto-Bold 46.7; no pixel-identical window frame (AC3 shape).

## What is faked (be honest)
- NOT the app's renderers. This is a separate Python/numpy/PIL port of the look of fade, slide, whip, zoom, flash, glitch (from `src/engine/beat/transitions.ts`). Curves, glitch slices and zoom are close, not pixel-equal to the app.
- "Templates" are approximations built from the app's sample photos: a month caption for Twelve frames, a countdown number, a ticket card for the Creator offer. Fonts are Inter, not the template or Creator fonts; no Hindi text; no real filters, colours, frames, or safe-zone linting.
- Creator BEFORE is only its documented behaviour (0.3 s dissolve at fixed times), not a render by the Creator motion engine. Clip 1a end-card blip is a flash with 4 + 6 frames, like today's window.
- Auto = my pools per Look Motion level plus a small camera drift so it never equals a named one (R4); the real pools are a spec decision. Window lengths (Calm 1/2 beat, Lively 0.4, Bold 0.18 with a 3-frame minimum) are my reading of R2, to be confirmed.
- Clip 5: no bundled song is above 150 BPM (max is Baraat Trap 145), so it is Baraat Trap sped up 1.08x (about 157 BPM) with its beat grid scaled to match. The 2-beat rule there is applied by hand, not by an engine.
- Beat grids are the shipped `music/v1` maps; the song is cut at 0 s, not at the hook. Previews are 540x960, low bitrate.
