# Brand B hand-off (builder at its context limit)
Branch `feat/brand-b`, code at 3aa1c941 (contains C's e2f3ed3, mark.ts). `tsc` and `npm run build` clean.

## Done (code only)
- `src/brand/`: captions.ts, loaders.tsx/.css (BrandLoader, BrandMini, useWait 400/300 ms), turn.ts (4:5 steps equal the mockup's, checked: 0 difference; other shapes worked out the same way), routeBar.ts/.css, stills.tsx.
- ExportSheet: export loader with real slides, "Slide n of N" / video %, save and share loader with sleeve 0.43 s. Home: list loader; card shimmer is a plain ink-2 tile. i18n: slideNo, loadingTemplates (en, hi).

## Not done
1. `brand/preview.html` (B9).
2. No visual comparison with the mockup: no loader frame has been looked at. Only run: page loads with no console errors and `.bl-list` appears when fonts are slow (the shot was taken after it had gone).
3. Export and save never run in a browser. B4 timing not measured (5 slides, 10 s video). Save loader only shows in the app (`isNative`).
4. B7 blocked-page capture, B8 reduced motion, 320/390/412 and Hindi shots, qa scripts, `npm run build:native`, simplify and code-review.

## Check first
- The export loader draws stills on the main thread while the file is made: measure it.
- `useWait` with a failed or cancelled export: loader must go at once. A share that is cancelled counts as a failure (no sleeve).
- List wait: only the Personal/Creator template grid waits; the "Reels with music" row and CreatorFeed do not.
- "Also save a silent copy" keeps its old progress bar (not one of the four waits).
- Old WebView: conic-gradient has a linear fallback, unchecked.

## Verify
`npm run build && npx vite preview`; mockup: `git show origin/design/brand-kit:mockups/brand-kit/index.html`.

## Arrived after I stopped
- Lead: Reels and music are to be hidden soon after the brand kit (not this job). Carousel, story and swipe-video saves matter most for the loaders; saving old drafts that have a song must still work.
- Plan DA (session_01DKV8ri9s3pLrARBVP4KiEJ) sends findings straight to the B builder. None had reached me; give it the new builder's id.
- Lead said it could not read messages for a while (context limit). C (session_01DKV8rgwqy3camyNbrtdqgS) also stopped at its limit; its successor reads brand-c-handoff.md.
- Loader and route bar API: in cedca53e, unchanged since.
