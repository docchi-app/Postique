# Turning words (owner, 25 Dec: "No add text for now, just turning text")

**For the person.** Pick words. Three ways to turn them: the round-arrow handle at the top left, two fingers, or the "Turn" slider in Words. They stop by themselves at straight, upright and (more lightly) slanted at 45°. "Straight" undoes the turn only. Turned words never leave the picture: near an edge they are pushed in.

**In a draft.** `Placed.r`: whole degrees, clockwise, -179 to 180; missing means straight. `x`, `y` are where the words' own anchor (left, middle or right end of the first row) lies on the picture after turning, so typing more words does not shift the rest. Old drafts have no `r` and take the old code path. An app from before this reads the draft and shows the words straight.

**In the engine.** `placedBox` gives the straight box; it is drawn turned round its middle (`boundsOf` = the straight box round it, `unturn` = a finger's spot seen from it). `moved.ts` draws with one matrix, so shadows, labels and motion turn along. On a carousel strip the move is shifted per slide (`slideMove`).

**Two fingers.** Turning starts after 8°, sizing after 6 px; once one has begun the other needs more (15° / 24 px), so a pinch does not tilt words by accident.

**Tests.** `qa/word-turn.mjs 360|412 hands|twist|sheet` (screen). `qa/place-lab.mjs turns` (every field at 6 angles), `same same-moved` with `OLD=` (words that were never turned: not one pixel different), `TURN=-28 … outputs carousels` (saved image, video, Home card and reopened draft match the preview).
