# Slice 3a-1 (engine): notes for the screen builder
Branch `feat/edit-place`. Spec: basic-editing-spec.md, "Slice 3a". The engine is written; delete this file when 3a is done.

- Use `wordBoxes(input)` (home boxes), `placedBox(box, placeOf(d, key))` (where the words are now), `placeAt`, `withPlace` from `src/engine/placed.ts`, and `draftInput` for the picture. `wordBoxes` ignores `edit`, so it is cheap during a drag.
- `wordBoxes` also returns locked fields: check `isPlaceLocked` before a drag. `renderFrame` ignores a place for a locked field.
- A field with no words on the settled frame has no box.
- `textBoxes(input)` with `edit` gives the moved boxes (tap, safe zones).
- Moved words are drawn last, by `src/engine/moved.ts`, which holds the calls back until the template is done.
- recap.year: only the big year moves; "THANK YOU, 2026" stays (rule in `find`: the same words inside a longer fixed line stay).
- strips.date was judged by eye: line and photos stay as they are, so it is not locked.
- Open, for the lead: words a template puts on a plain background keep their colour when dragged onto a photo (white on a pale sky is hard to read).
- `readEdit` drops what it does not know; `s`, `w` and `al` are kept for slice 3b, but only `s` is drawn.
- Check: `node qa/place-lab.mjs` (moves, rules, outputs; about 20 s each; `same` and `sheet` are explained at its top).
