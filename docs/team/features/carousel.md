# Carousels: strip view, seamless templates, tap +, swipe video
Status: live · Tier: T2 · Merged: 0005df0 · Mockups: https://claude.ai/artifact/CBECcanG4Bs9ZeTCUbwe6Z
## What
Strip view: Whole strip / One slide toggle (phones default One slide), drag with spring snap, chips 1..N, hold = compare, mode glide ~0.5 s without intro replay.
Seamless: Shoreline (3–5 slides via layout `pages`), Frames (photo/paper/blur), Grid run (3 arrangements), Cut-outs (2–3 slides). Text never on seams.
Tap +: samples until first photo, then grey + boxes (`placeholder.ts`, preview only); tap any photo to replace; header "2 of 5 photos";
empty spots export as soft blur of nearest user photo; Save sheet warns "N spots are still empty".
Swipe video: 1080×1920, 4:5 carousel in a generic feed mock, intro then pan 0.6 s / hold 1.2 s; "Make N files".
Key code: `engine/strip.ts`, `layout.ts` (`pages`), `templates/{shoreline,frames,gridrun,cutouts,seam}.ts`, `export.ts`.
