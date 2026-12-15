# QA gate (definition of done for every builder)

1. `npm run build` (tsc + vite) clean.
2. Run dev server (`npm run dev`, port 5173), then the scripts that apply (Playwright, Chromium preinstalled; not an app dependency):
   - `node qa/safezones.mjs`: any template/text/type-style change. Must pass (2 known long-text cases).
   - `node qa/exports.mjs`: any export/render change. 4K image 2160×3840, real MP4, 0 console errors.
   - `qa/same.mjs` (URL_A=main build, URL_B=branch build, both serving qa/harness.html): any shared engine change.
     Carousels, grids, puzzles must be pixel-identical unless the spec says otherwise.
   - `node qa/shots.mjs OUT --only=...`: contact sheets for visual review.
   - Wave-0 carousels (`w0-*`): `node qa/wave0.mjs OUT` (renders, seeded: rerun = same bytes; default copy must not shrink), `qa/wave0-taps.mjs`
     (rotated prints and circles pick the right slot), `qa/wave0-slices.mjs` (a slide alone = that slide of the strip), `qa/wave0-editor.mjs`
     (Home order, Text tab groups, Hinglish switch, empty handle; needs a built site). `qa/exports.mjs bento,w0-wrapped,w0-dump,w0-tips` and `qa/video.mjs` cover their saves.
3. Screenshots at 390 px and 1280 px of every changed screen; 0 console errors; Hindi mode checked.
4. simplify + code-review skills on the diff; security-review when touching network, sw.js or file input.
5. Report: AC1..n pass/fail with evidence; "not tested" (e.g. real low-end Android, iOS Safari, MediaRecorder on device).
qa-shots/ may live on the branch for review but is never merged to main.
