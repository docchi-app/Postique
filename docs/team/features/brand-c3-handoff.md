# C3 opening a template: handoff (second session, stopped at the token limit)
Branch `feat/brand-c3`. Built, partly proven, NOT ready to merge.

## Built
- `src/brand/arrive.tsx/.css`: the tapped picture (found from the last click, so no card changed) glides 360 ms over a 200 ms veil, B's loader, light from 0.4 s, caption from 0.52 s (CSS delays, so a busy page cannot hold them). `cancelArrive()` drops it.
- `src/App.tsx`: `openNew`, `restore` (quiet and drafts) and `openDraft` use it. `pushState` and `opening.current` stay before any wait. Going in under a picture skips the view transition; going back keeps it (S4).
- `src/ui/motion.ts` `hold()`: the preview's intro waits until the cover has gone.
- Route bar (C8): drafts opened without a picture, and saving on the way out. Not on Settings, tabs or start with photos.

## Measured (built site, 390x844, tap to all settled, median of 5, ms; both builds run at the same time, so compare pairs only)
| | main | this branch |
|---|---|---|
| carousel 1x / 6x | 759 / 2412 (7 opens) | 720 / 1870 (7 opens) |
| story (`ticket`) 1x / 6x | 868 / 2316 | 733 / 1673 |
| Creator (`cr-newin`) 6x | 1782 | 1676 |

Creator 1x: main 783, this branch 814.
The 6x problem is fixed; its causes, found with traces:
1. Sample photos that came in after the editor was there redrew it and all its thumbnails, one time per photo, and our timers waited behind that. Now the preload starts right after the cover's first frame (next to the draft read), and the way out is one browser animation with a delay, not timers.
2. The hidden photo grid was mounted in "idle" time while the cover was still up (`whenIdle` in `Editor.tsx` now waits for `settled()`).
3. Light out, then cover out, ran one after the other (560 ms). Now they go together (240 ms).
Also fixed: `hold()` was called after the editor had mounted, so its intro did not wait for the cover. It is now called at the tap.
At 1x the editor still mounts about 30 to 85 ms later than main (the 200 ms veil); settled is earlier.

## Checked
- Back at 0 and 250 ms (CPU 4x): Home, no cover left, card visible. Double tap: one editor. No page errors.
- Frames: a carousel at 1x and a reel at 6x, one strip, BEFORE the fix that makes the cover fill its box (`.arv .bl-fc canvas`). That fix has not been looked at.

## Differs from the mockup
- The page's header and tools come in when the editor is ready, not at 140 ms, so on a slow open only picture, light and caption show (no Back arrow; the phone's Back works).
- The cover goes to the editor's real picture place, not 250 px. The first time the place is a guess and moves a little when the editor is there.
- Light, caption and cover fade into the editor's own picture together (mockup: the light goes, the cover stays).

## Left
The checks above under "Checked" are from BEFORE the changes to `land()`; do them again.
1. Creator posts: `CreatorFeed.make` works before `openNew`, so the cover first shows 364 ms after the tap at 6x. `picture()` in `arrive.tsx` drops a tap older than 500 ms: a slower phone silently gets the old screen transition. Decide: start the cover in the card tap, or accept.
2. Frames, not looked at at all since the change: cover fills its box, no jump at the handover, corners and shade, at 320, 360, 390, 412, normal and reduced motion. `frames.cjs` has no width or reduced motion argument yet (`lib.cjs` takes `w`, `h`, `rm`, `dpr`).
3. Back arrow from the first moment: NOT built. The mockup shows header and tools from 140 ms (220 ms fade). The arrow must call the same path as the phone's Back (`requestLeave` in `App.tsx` cancels `opening`), look and sit like `.v2-back` in `Editor.tsx`, and be above the veil.
4. Back at 0, 100, 250, 500 ms and while loading; double tap.
5. Slow network, unfinished draft of the same template, drafts row, "Reels with music" row, Templates for this song, going back to Home, route bar on screen.
6. `build:native`, qa scripts that open a template or a draft (`back.mjs`, `slowcancel.mjs`, `drafts-back.mjs`, ...), /simplify on the diff.
7. The loader's words for screen readers are inline in App.tsx (`bringForward`); move them to `i18n.ts` with its owner.

Hindi is paused (D-124): no new Hindi words or checks. The loader's screen reader words are English only for now.

## How to run
`npm run build`, serve `dist` on 4602 (main's build on 4603). `time.cjs <url> <cpu> <template id,...> [opens]` (ids that start with `cr-` make a kit first; `LONG=1` lists every open), `back.cjs 0,250` (port 4602), `frames.cjs <url> <template id> <out.png> <cpu>`, `geo.cjs <url> 390x844`.
In the open editor the first Back closes the sheet, the second leaves (main too).
