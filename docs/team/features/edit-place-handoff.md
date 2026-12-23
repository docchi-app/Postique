# Slice 3a (drag the words): notes
Branch `feat/edit-place`. Spec: basic-editing-spec.md, "Slice 3a". Engine and screen are built; delete this file when 3a is done.
- Maths in `src/engine/placed.ts`: `wordAt` (hit), `snapBox` (snaps; `parts` limits it to one side, for 3b handles), `clampBox`, `placeAt`, `liesOnWords`.
- `Editor.tsx` `pressWord` gives LiveCanvas a `WordDrag`; the live place sits in the `WordBox` store and `liveInput`; the draft is set once, on release.
- `WordBox` takes children inside the ring: the handles of 3b go there (the ring has `pointer-events: none`).
- Words sheet open = words selected: settled frame, no hold-to-compare. Replay plays once, then settles.
- Sheet closed: a drag moves the words but the sheet stays closed, so no ring stays.
- Check: `npx vite --port 5199`, then `node qa/word-drag.mjs 360` and `412`. Not covered there: photo under a word, overlap note, keyboard up, accept 6.
- Open: white words on a pale photo (3b-1). Real phone (accept 13, 14) not tried.

# Slice 3b-1a (size, side wrap, line up: the engine), branch `feat/edit-size`
Done: points 1 to 3. NOT done: 4 (shadow behind moved words that lost contrast), the contact sheet, Accept 9 for sized or wrapped words.
- `placed.ts` `withWraps` puts line breaks into the text before drawing (`RenderInput.wrapped`, engine only). `lines.ts` `isWrapped` tells the painters not to break, cap or cut those words. Needs `s` with `w`; `pulled` always sets both.
- For the screen: `hasSides`, `sizeNow`, `sizeRange` (ask once per gesture), `resized`, `widthRange` (once per gesture), `pulled`, `hasRows`, `linedUp`, `placedPieces`.
- `wordBoxes(input)` now depends on `input.edit` for wrapped fields: pass the input with the same edit that `placedBox` is asked about. Any memo of the boxes in Editor.tsx must list the edit, also during a size or side drag.
- No side handles: `PLACE_LOCKED`, fields without Enter (enter.ts), and `SIDE_LOCKED` = magrid.headline (draws two rows at most).
- Sized words wider than the area wrap by themselves, except in fields without side handles: those run out of the picture when more is typed (26 cases in the lab, counted and not failed). Lead to decide.
- A mark alone ("&", an emoji) stays on the line of the word beside it.
- A template that shifts other words when one field gets more lines: unlocked words are put back; locked words, rules and shapes still shift with it (as with Enter).
- Check: `node qa/place-lab.mjs sizes` (Accept 3b 2 to 5).
## Plan for point 4
- `moved.ts` `withMoves` holds the moved strings in `s.later`; `Move.key` names the field (absent: words only kept in place, never a shadow). Decide per field at STILL_TIME on a small canvas: frame without the later strings, against the strings alone on a clear canvas (gives letter colour and mask, whatever the style). Low contrast on a good share of the letter pixels: shadow, dark for light letters, light for dark ones.
- Draw only the shadow first (letters off canvas, `shadowOffsetX` back), then the words, so letters do not darken each other. Blur in canvas pixels, scaled with the letter size.
- Cache by words, look, places and photos (crop, pan and filter too). A drag changes the place every frame, so it needs a mark from the screen (say `edit.live`, set in `pressWord`'s `move`) to keep the last decision until release.

# Slice 3b-1c (the screen), branch `feat/edit-size-ui`: built, NOT verified
Built: `WordBox.tsx` (handles, store with `edit`), `WordTools.tsx` (sheet row), `LiveCanvas.tsx` (`pinchDown`), `Editor.tsx` (`changeWords`, `grabWords`, `pinchWords`, `sizeTo`).
`node qa/word-size.mjs 360|412 hands|sheet|mixed`: open failures, cause not known (app or test):
- sheet: after Remove + undo and after Put all back the picture is not the one from before (360: up to 25,640 values, rows 145 to 338; 412: varies per run). May be a replay still playing; not proven.
- hands: 360 small date drag up; 412 left handle (the right edge or the height). The photo pinch check never ran: its click on the picked photo's tile finds nothing.
- `mixed` (Accept 3b 7) was never run; its selectors for colours are guesses.
Left: the above, `qa/undo.mjs`, `qa/photo-pan.mjs sheet`, word-drag 360 again and 412, shots by eye of the last CSS (tools row, knobs), of wrapped words and of Hindi words, simplify and review.
