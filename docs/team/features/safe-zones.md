# Safe zones (keep text clear of app UI)
Status: live · Tier: T2 · Merged: 8d1367b (overlay) + b378169 (minimal re-layout, commit 2c46bb8) · Sheets: https://claude.ai/artifact/55q4aEirdCrawCu5PSDsn3
## What
Overlay presets Story 13%/13%, Status 10%/12%, Reels 12%/22% + right strip (overlay only). SAFE_TOP=86, SAFE_BOTTOM=554.
Minimal re-layout: 22 templates nudged; chrome, flashcut, glitch, ticket unchanged. Photo shrink: classic −19%, scatter −20%,
drop −13%, filmstrip −10%, mosaic/sidebyside −9%, magrid −7.5%, bento −6%.
Regression test `qa/safezones.mjs`: 3,078 runs, 0 editable-text hits (2 known long-text cases); carousels/grids/puzzles 72/72 pixel-identical.
## Incidents
First pass used 20% bands (Meta ads guidance) and redesigned too much; owner: "might look ugly, research first".
Research: organic Story guidance ≈250 px of 1920 top/bottom (13%). Redo started from main with minimal nudges.
## Later
Option offered, not taken: on Classic grid / Scatter move only handle/caption instead of shrinking photos.
