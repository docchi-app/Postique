# Slice 3a (drag the words): notes
Branch `feat/edit-place`. Spec: basic-editing-spec.md, "Slice 3a". Engine and screen are built; delete this file when 3a is done.
- Maths in `src/engine/placed.ts`: `wordAt` (hit), `snapBox` (snaps; `parts` limits it to one side, for 3b handles), `clampBox`, `placeAt`, `liesOnWords`.
- `Editor.tsx` `pressWord` gives LiveCanvas a `WordDrag`; the live place sits in the `WordBox` store and `liveInput`; the draft is set once, on release.
- `WordBox` takes children inside the ring: the handles of 3b go there (the ring has `pointer-events: none`).
- Words sheet open = words selected: settled frame, no hold-to-compare. Replay plays once, then settles.
- Sheet closed: a drag moves the words but the sheet stays closed, so no ring stays.
- Check: `npx vite --port 5199`, then `node qa/word-drag.mjs 360` and `412` (`MAIN=<main's dev server>` compares compare and swipe). Covers accept 4 (reopen, saved image), 6, 7, 9 to 12, photo under a word, second finger, overlap note, keyboard up.
- Open: white words on a pale photo (3b-1). Real phone (accept 13, 14) not tried.
