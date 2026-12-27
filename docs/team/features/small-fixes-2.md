# Small faults, round 2 (27 Dec 2026)

Why: the owner wants what we have free of errors before new things (D-103), and agreed work that changes no design starts without asking (D-130). All of these are known and were on our lists. No design, colour or layout changes here: if a fix needs one, stop and tell the lead.
For each: reproduce it first in a check that is red on main, then fix it, then the same check is green. "Read" = seen in the code only. If it can't be reproduced, say so and change nothing.

## A. Editor and drafts (`fix/small-editor`)
- A1 Tips with its portrait filled: a tap on a spare photo adds a tip slide, which has no photo place, and the photo stays spare. Read. `placeSpare` in `src/ui/seqEdit.ts` (`growFor` has the guard already). Wanted: no slide is added; the photo stays under "Not in your post", and the person is told with words the app already has.
- A2 Another design after a word change, then Undo: the open post and its copy in Drafts are the same post twice. Read. Wanted: after Undo there is one post, and no words or photos are lost.
- A3 Swap waiting while the strip is on another slide: Back ends Swap but the photo stays picked, so a second Back is needed. Read. Wanted: one Back ends both.
- A4 Undo offered after deleting a draft is dead if the app goes to the background within 5 s. Wanted: it still works on return, or the offer is gone; never a button that does nothing.
- A5 `qa/editor-v2.mjs` stops at line 120 (taps a tool the design does not have), so the checks after it never run. Fix the check, run the rest, list what they find.
Files: `src/ui/Editor.tsx`, `src/ui/seqEdit.ts`, `src/ui/useAgain.ts`, `src/ui/history.ts`, `src/drafts/`, `qa/editor-v2.mjs`, one new `qa/small-editor.mjs`.

## B. Saving and opening (`fix/small-save`)
- B1 `src/ui/ExportSheet.tsx`: `release()` never closes its ImageBitmaps, and copies are not freed if one photo fails. Wanted: freed on finish, on Cancel and on failure.
- B2 Cancel: the silent copy ignores Cancel after the video; a photo that fails right after Cancel shows an error. Wanted: Cancel stops all of it, with no error after it.
- B3 The save sheet says "1 images". Wanted: "1 image".
- B4 Home opens and then jumps 142 px when the drafts arrive (they are read late). Wanted: no jump; Home must not be shown later than now (features/home-start-handoff.md for how it is measured).
Files: `src/ui/ExportSheet.tsx`, the export code it calls, `src/App.tsx` and the Home files (not the drafts store), one new `qa/small-save.mjs`. Saved files must stay the same byte for byte for the same draft, or pixel for pixel where bytes are not stable.

## Both
At 360 and 412. Nothing weakened or skipped. Existing checks stay green: `qa/first-photo.mjs`, `qa/first-save.mjs`, `qa/design-engine/swp-again.mjs` a, touch-mix at 360.
