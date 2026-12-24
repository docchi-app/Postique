# Brand B / B2 hand-off (B2 stopped at its token limit)
Branch `feat/brand-b2`. `npm run build` and `build:native` clean. Read this, not the older hand-off.

## Done in B2
- `brand/preview.html` (B9; dev server: `/brand/preview.html`). `window.__show(props)` renders one loader still.
- Frames against the mockup (pause CSS animations, set the same currentTime, same box, same font): list, open (0/450/900/1800/2700 ms), export (slide 3 of 7; 0/850/1700/2550), save (0..2600), sleeve shut (0..410). Element boxes identical; left-over pixels are caption fade phase and the slide number in the harness. Save at 0 ms is 0 px (a first capture can be stale: take two).
- Fixed: save/share buttons stayed up for the first 0.4 s (mockup removes them at once); `Still` threw when the sheet closed before its draw timer; export/save wrapper keeps class `making` (qa hooks).
- `qa/back.mjs` against the built preview: 106 ok, but only with `.first()` on its file input (two inputs; main fails the same way).
- `qa/nativesave.mjs` (same `.first()`): 26 ok, 5 FAIL. Four discard-prompt checks fail on main too. The fifth wants a % while saving: the approved save loader has none, so that check needs changing (qa owner).

## B3 (stopped at its token limit)
- nativesave: save check now wants the save loader moving, then gone: 3/3 runs. 4 discard-prompt checks fail on main too: the test is out of date (leaving saves a draft, "Saved as draft"; checked in IndexedDB). No work lost.
- `qa/olddraft.mjs <main checkout>` (both built): old draft with a song opens and saves, 7/7.
- `qa/exporttime.mjs <main checkout> [runs]`: 5 slides -6.8 % (3 runs). 10 s video +6.3 % (8 runs, over the 5 % limit), a second 8 runs +10.7 % (with a will-change trial, reverted). Loader animations off: -5 %; only the slide tilt off: +1 % (5 runs). Headless, software rendering; no phone.
- `qa/loadersheet.mjs OUT` (preview on 4173): captions one line at 320/390/412, reduced motion, 2 s block: ok. Cancel during slides is flaky: sometimes not back within 18 s ("Slide 2 of 5", Cancel disabled). A rough probe also saw it on main; cause not found.
- Picture: `qa/b2/export-loader.jpg`.

## Not done
Story export; `qa/slowcancel.mjs` (also its `.mu-tile` step now needs the song sheet's "Use", see olddraft.mjs); save loader at 320-412; small sizes 16/24/40; route bar; preview.html look; simplify and code-review skills; Hindi (D-124: none).
- Lead 17, arrived after B3 stopped (not done): `qa/back.mjs` lines 257/259 accept `.making, .bl-mk`; file input selector exactly `.editor input[type=file][multiple]` (as in feat/brand-c2 0be79e7); `qa/slowcancel.mjs` reads the new percentage line, checks as strict as before.
