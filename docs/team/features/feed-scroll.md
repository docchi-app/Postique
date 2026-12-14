# Feed scroll smoothness (Home template grid)
Status: building · Tier: T2 (perf only, no visual change) · Branch: feat/feed-scroll · Report to: session_01DKV8rg8Y8HYnRCZycSHkqx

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
