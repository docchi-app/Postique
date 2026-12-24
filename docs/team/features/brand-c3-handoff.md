# C3 opening a template: handoff (session stopped at 180K)
Branch `feat/brand-c3`. Built, partly proven, NOT ready to merge.

## Built
- `src/brand/arrive.tsx/.css`: the tapped picture (found from the last click, so no card changed) glides 360 ms over a 200 ms veil, B's loader, light from 0.4 s, caption from 0.52 s (CSS delays, so a busy page cannot hold them). `cancelArrive()` drops it.
- `src/App.tsx`: `openNew`, `restore` (quiet and drafts) and `openDraft` use it. `pushState` and `opening.current` stay before any wait. Going in under a picture skips the view transition; going back keeps it (S4).
- `src/ui/motion.ts` `hold()`: the preview's intro waits until the cover has gone.
- Route bar (C8): drafts opened without a picture, and saving on the way out. Not on Settings, tabs or start with photos.

## Measured (built site, 390x844, median of 5 opens of one carousel, tap to editor mounted / everything settled, ms)
| CPU | main | this branch |
|---|---|---|
| 1x | 188 / 776 | 246 / 555 |
| 6x | 1458 / 2488 | 1404 / 3561 |
OPEN PROBLEM: at 6x the cover leaves about 1.1 s later than main settles. Cause not looked into. Suspects: in `land()` the two frames, then 400 ms for the light, then the 160 ms fade run one after the other.
At 1x the editor mounts about 60 ms later: the editor waits for the 200 ms veil.

## Checked
- Back at 0 and 250 ms (CPU 4x): Home, no cover left, card visible. Double tap: one editor. No page errors.
- Frames: a carousel at 1x and a reel at 6x, one strip, BEFORE the fix that makes the cover fill its box (`.arv .bl-fc canvas`). That fix has not been looked at.

## Differs from the mockup
- The page's header and tools come in when the editor is ready, not at 140 ms, so on a slow open only picture, light and caption show (no Back arrow; the phone's Back works).
- The cover goes to the editor's real picture place, not 250 px. The first time the place is a guess and moves a little when the editor is there.
- When the light has shown, the cover then fades into the editor's own picture.

## Left
1. The 6x problem above, then measure again (alone).
2. Look at new frames (cover fills its box) and against the mockup at the same times.
3. Back at 60, 150, 400, 600, 900, 1500 ms. Runs of these ended in script errors or timeouts (delays were passed as text), so they say nothing either way.
4. Slow network, unfinished draft of the same template, drafts row, Creator cards, stories, "Reels with music" row, Templates for this song, reduced motion, 320 and 412, going back to Home, route bar on screen.
5. `build:native`, qa scripts that open a template (`back.mjs`, `slowcancel.mjs`, `drafts-back.mjs`, ...), simplify and code-review skills.
6. The loader's words for screen readers are inline in App.tsx (`bringForward`); move them to `i18n.ts` with its owner.

Hindi is paused (D-124): no new Hindi words or checks. The loader's screen reader words are English only for now.

## How to run
`npm run build`, serve `dist` on 4602 (main's build on 4603). `node qa/brand-c3/time.cjs <url> <cpu>`, `back.cjs 0,250` (port 4602), `frames.cjs <url> <template id> <out.png> <cpu>`, `geo.cjs <url> 390x844`.
In the open editor the first Back closes the sheet, the second leaves (main too).
