# Small faults part B: handoff
Branch `fix/small-save`. Check: `qa/small-save.mjs` (dev server; part `silent` needs ffmpeg).
- B1, B2 done in `src/ui/ExportSheet.tsx`, silent copy included. No file is written before its Cancel check (the video is in memory).
  Left as is: Cancel pressed during the app's gallery save itself still saves (a failure then says nothing).
- B3: not reproduced. The sheet says "1 image" already (commit 3fcbb175).
- B4 (Home jumped 142 px after a reload): shipped later in round 2, what was wanted is B4 in small-fixes-2.md; `node qa/small-save.mjs jump` passes.
  Tried: in `src/main.tsx`, when `!openingOn()`, wait for `readDraftsEarly()` (cap 300 ms) together with the font wait. Jump 0 px,
  one read in a build, a hung database still shows Home. But "Home shown" with 5 drafts at 4x CPU, W=360, median of 7 reloads:
  476→512, 456→529, 438→492 ms (limit: 50 ms later). The other cases were within it. The drafts row itself is on screen sooner (762→492).
