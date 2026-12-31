# Smooth template page swipe
Branch fix/smooth-template-page. Spec: smooth-home.md part 4.
Built: a slide swipe counts as scrolling (cards under it hold); slides are painted only at rest, one a frame, two either side
(unpainted ones show the card tone); the slide number renders only the count, not the page; the slides two away wait for the
full photos, so opening paints them once.
Measured (qa/lag.mjs, 4x, frames over 50 ms in 4 swipes on, two runs): w5-album main 27/32, branch 15/13; d-till 5/5, 6/5.
No slide painted while moving. Target of 6 is not met on w5-album: the rest is cards painting with a finger down and the strip still,
plus frames at rest. Page at rest: 0 pixels differ (3 templates, slides 1/2/last, 390x844 and 360x800).
Page scroll after swiping reads higher than main (same as main without swiping): cards that held do that work later.
Open: qa/template-page.mjs still says "at most 3 slides hold pixels" (now up to 5): 46/52; main 52/52. back.mjs fails on both.
Opening (not changed): slides 1-2 repaint when full photos arrive; "More like this" paints its first pictures at 350 ms.

## Branch fix/smooth-slides (second review)
- Fault 1 fixed: an unpainted slide in view or about to be (0.6 slide ahead) is painted while moving. 4x, w5-album: empty 0 ms at flicks 40/350 ms and resting finger (main 0); frames over 50 ms in the lag swipes on 6 (main 29).
- Fault 3 fixed: `src/posters/words.json` holds what each picture says; used only while the card says the same (festive 308, puzzle 333, cover 365 of 366 days; else it paints itself). `qa/posters.mjs` walks a year.
- Fault 2 (loader with slow fonts) NOT started. Not run on the final code: template-page (58/58 before the picture-words change), template-back, slow-photos, swp-open, swp-gone, trending, design-engine, lag twice, fade/film scripts.
