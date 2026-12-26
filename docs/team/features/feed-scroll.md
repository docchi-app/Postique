# Feed scroll smoothness (Home template grid)
Status: live (merged 10155b4), owner phone test pending · Tier: T2 (perf only, no visual change) · Branch: feat/feed-scroll

## Why
Owner on SM-S928B (120 Hz, build 51307e3 area): "Scrolling the template feed is not smooth." The editor is now 0% janky (meter), and template open is "better now".
The feed was never measured: the jank meter only runs in the editor.

## What we know (lead read, not measured)
- Home.tsx: every card is an animated LiveCanvas (autoPan) at up to DPR 3 (2 with maxDpr2). The canvases pause offscreen through an IntersectionObserver in LiveCanvas, so roughly 4–6 animate at once.
- Each card also has its own IntersectionObserver (watchCard) that calls loadSamples(t.samples,'thumb') as the card nears the screen, so image fetch and decode happen during the fling.
- watchCard(t) and the `input` object are new on every render, so the ref and IO are re-created and LiveCanvas may re-render or redraw on each Home render.
- Likely costs per scroll frame: 4–6 full canvas draws at 120 Hz, image decode, layout/paint of shadows or blur on the cards. To be confirmed by measuring.

## Acceptance
AC1 Measure first: extend the jank meter to Home scroll (native panel + web ?perf): p50/p95/p99, janky %, stalls, LoAF, covering "last fling" and "last 10 s on Home". Add a qa/feed.mjs scroll scenario (Pixel emulation, DPR 2.625, 4× CPU, prod build, programmatic fling down and up through the whole list). Report before/after.
AC2 Fix what the measurements show. Candidates, in order: pause card animation while the user is scrolling (resume ~150 ms after scroll end, holding the current frame, so there is no visible jump); draw cards at DPR ≤ 2 and ≤ 30–60 fps (cards are small); decode thumbs off the main thread (createImageBitmap / decoding=async) and before they enter view (a wider rootMargin); stable refs and memoised inputs so Home re-renders don't touch canvases; cheap compositing (no per-frame box-shadow/filter repaint, contain: paint / content-visibility on offscreen cards).
AC3 Looks identical at rest: same card frames when not scrolling (screenshot compare at rest), and the intro and view-transition into the editor still work (card → editor morph).
AC4 New behaviours sit behind flags in the measurement panel, default ON: feedPauseOnScroll, feedLowDpr. This lets the owner A/B them.
AC5 No regressions: qa/back.mjs, qa/same, qa/exports, qa/smooth all pass; web bundle grows < 2 kB gz; 0 console errors.
AC6 CI green (android.yml); APK builds.

## Out of scope
Editor work, export, P1c feel (B-019).

## Built (merged 10155b4)
- Cards hold their frame while the page scrolls and resume ~150 ms after scrolling stops. Only page scrolling counts (inner scrollers are ignored). Catch-up redraws happen only when a card's own photos change, at most 3 per frame; a card that has never drawn is drawn immediately.
- One shared thumbnail IntersectionObserver with a 700 px margin; Card and input are memoised. Home jank meter (last fling + last 10 s; native panel and web ?perf).
- Flags: feedPauseOnScroll ON, feedLowDpr OFF (its 30 fps cap changed resting frames by 4–8% of pixels and gave no gain).
- qa/feed, 4× CPU, software raster: fling p50 117 → 33–50 ms, stalls > 50 ms 171 → 59; frames until a card shows its picture after entering view: p50 2 / max 2, same as main; resting view unchanged.
- Not adopted: drawing cards before they are on screen. It raised rest p50 from 67 to 83–117 ms; 36/40 cards still draw when they enter view, as on main.

## 26 Dec: papers painted in a worker (live, d5a08b55)
qa/feed.mjs, 4x CPU, 3 runs, main before → after: p95 66.7 → 99.9 ms, p99 316.6 → 200, stalls over 50 ms 33 → 41, longest 703 → 458, script 6883 → 5259 ms.
So the long freezes are shorter, and there are a few more tiny hitches. Not timed on a real phone.
