# Small faults part B: handoff (builder stopped near its context limit)
Branch `fix/small-save`. Check: `qa/small-save.mjs`.
- B1, B2 done in `src/ui/ExportSheet.tsx`.
- B2 silent copy: NOT changed. `silentCopy` does not look at Cancel between `exportVideo` and `downloadAll` (seen in the code).
  The test browser saves the Reel without sound, so the "silent copy" button never shows. Its catch also still toasts a failure that follows Cancel.
- B3: not reproduced. The sheet says "1 image" already (commit 3fcbb175).
- B4: NOT built. `node qa/small-save.mjs jump` is red: 142 px at 360 and 412, after a reload.
  Cause: a cold start has the opening, which waits for the drafts (`src/brand/opening.ts`, `readDraftsEarly`). A reload or Back has no
  opening (`index.html`, `op-skip`), so React draws Home before the list is read.
  Idea, untried: in `src/main.tsx`, when there is no opening, call `readDraftsEarly()` once, next to the font wait, and render after both
  (with a time cap). Call it once only: a second call reads twice. Measure "Home shown" first; it must not get later.
