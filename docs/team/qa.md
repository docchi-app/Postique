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
   - Any change in LiveCanvas, WordBox, WordTools, Editor selection, Back or the keyboard: `W=360 node qa/touch-mix.mjs` (and `W=412`), `node qa/keyboard.mjs 360 single|carousel|creator` (and 412).
     "Another design" or drafts: `node qa/design-engine/swp-stuck.mjs`. All also run by `.github/workflows/touch-check.yml` on main: red = look before the next change.
3. Screenshots at 390 px and 1280 px of every changed screen; 0 console errors; Hindi mode checked.
4. simplify + code-review skills on the diff; security-review when touching network, sw.js or file input.
5. Report: AC1..n pass/fail with evidence; "not tested" (e.g. real low-end Android, iOS Safari, MediaRecorder on device).
qa-shots/ may live on the branch for review but is never merged to main.

## UI polish (owner rule D-044; every UI change, before the owner sees it)
- Shots at 390x844 and 360x800 @2x, dark, en + hi, of every changed screen and every detent of every sheet (qa/audit-ui.mjs).
- No ring, shadow, focus outline or selected pill touches a clipping edge: ≥2 px clear on all 4 sides, first and last item included.
- Every horizontal scroller: start/end padding = gutter (16), last item fully reachable, a peek of the next, no overflow past the screen.
- No text cut mid-word/sentence: one line ends in an ellipsis, multi-line uses line-clamp; check the longest hi string at 360.
- Every tap target ≥44x44 (visual can be smaller; pad the hit area).
- No non-auto overscroll-behavior on a box the user doesn't scroll (B-041: it ends the scroll chain, so a swipe starting on it does nothing). Swipe gate: qa/sheet-touch.mjs + qa/overlay-touch.mjs (real CDP touch).
- Every sheet/dialog/menu: scrim, page behind locked (wheel + touch), Back closes it, scrim tap closes non-destructive ones.
- One transient at a time: a toast never covers a sheet button; toasts queue behind dialogs.
- Sheet heights fit their content; no empty band under a single row at half.
- Sticky headers opaque (or blur + divider); content never readable behind titles.
- No fake, sample or stale data presented as real: names, counts, sizes, badges match the draft; copy names buttons that exist.
- One spacing scale (4/8/12/16/24) and the radii in design-system.md; left edges of header text and content align.
- Bottom CTAs clear the gesture bar (safe-area bottom + 16) and the keyboard.
- Empty, broken and loading states look intentional (shimmer, icon, one action), same look everywhere.
- Patterns: Instagram, CapCut, Canva, Snapseed, Google Photos. Bottom sheets for actions, centred dialogs only for destructive confirms.

- B-042a: qa/vrung.mjs forces each H.264 rung (?vrung) and stubs encoder failures; run it for any export change. audio-sync supports RUNGS=1,3,4,5.
