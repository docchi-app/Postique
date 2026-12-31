# Splash: the dot did not turn into Home
Cause (reproduced in Chromium): the button moved after the slide was aimed (drafts row in late, 64 -> 206 px) and the code swapped the end for a plain fade; other such swaps were in the code too.
Cause of frame drops (not proven, needs the phone): since 6c28c8c6 card canvases were painted under the opening and again as it ended.
Fix: aim again instead of fading; no card painted, paper warmed or trending read until the opening is over (paints wait 1 s more).

## Handoff (builder 14 stopped at its context limit; code at a9b3cfd)
- Checked: build; `qa/opening-ends.mjs` 15/15; the moved-button case ends in full.
- Left: (1) `node qa/splash-film.mjs <url>` table on the new build, also with DPR=2.8125 and APP=1; (2) before/after strips (`OUT=<dir> ... film`, before = main dd4eb93) pushed to `design/splash-shots`; (3) look at the ending where no part of the button is on screen (never run: at height 90 the button still shows).
- Not proven: the real phone (which trigger the owner hits; GPU frame drops).
