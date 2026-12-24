# Brand B / B2 hand-off (B2 stopped at its token limit)
Branch `feat/brand-b2`. `npm run build` and `build:native` clean. Read this, not the older hand-off.

## Done in B2
- `brand/preview.html` (B9; dev server: `/brand/preview.html`). `window.__show(props)` renders one loader still.
- Frames against the mockup (pause CSS animations, set the same currentTime, same box, same font): list, open (0/450/900/1800/2700 ms), export (slide 3 of 7; 0/850/1700/2550), save (0..2600), sleeve shut (0..410). Element boxes identical; left-over pixels are caption fade phase and the slide number in the harness. Save at 0 ms is 0 px (a first capture can be stale: take two).
- Fixed: save/share buttons stayed up for the first 0.4 s (mockup removes them at once); `Still` threw when the sheet closed before its draw timer; export/save wrapper keeps class `making` (qa hooks).
- `qa/back.mjs` against the built preview: 106 ok, but only with `.first()` on its file input (two inputs; main fails the same way).
- `qa/nativesave.mjs` (same `.first()`): 26 ok, 5 FAIL. Four discard-prompt checks fail on main too. The fifth wants a % while saving: the approved save loader has none, so that check needs changing (qa owner).

## Not done
1. Export timings before/after (main vs branch, 5 slides and a 10 s video, run alone). B4, S2 (5% limit).
2. Browser runs: story export, swipe video looked at, old draft with a song (make it on main, open and save on the branch, same origin).
3. Export loader seen inside the real sheet with real slides; Cancel during slides.
4. 320/390/412 widths, Hindi shots (nativesave writes some, only saving-en was looked at), every caption on one line at 320.
5. Reduced motion (B8), 2 s blocked page (B7), small sizes 16/24/40 against the mockup, route bar look.
6. preview.html: its icons, iframe, buttons and reduced-motion toggle were never looked at.
7. `qa/slowcancel.mjs`: reads `.making-row .num` for the export %, which the loader replaced (`.bl-line2`); it also needs the dev server, not run through.
8. simplify and code-review skills on the diff.
