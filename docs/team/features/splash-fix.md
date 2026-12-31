# Splash: the dot did not turn into Home
Cause (reproduced in Chromium): the button moved after the slide was aimed (drafts row in late, 64 -> 206 px) and the code swapped the end for a plain fade; other such swaps were in the code too.
Cause of frame drops (not proven, needs the phone): since 6c28c8c6 card canvases were painted under the opening and again as it ended.
Fix: aim again instead of fading; no card painted, paper warmed or trending read until the opening is over (paints wait 1 s more).
