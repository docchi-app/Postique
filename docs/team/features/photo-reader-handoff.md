# Photo order (slice 5a): handoff. Works; NOT signed off, see "Left"
Branch `feat/photo-reader`. Nothing in the live app calls it. Small exports only in `clear.ts` (`frameOf`), `compile.ts` (`slideNow`, which `partsNow` now uses) and `parts.ts` (`isWhite`).
- `price.ts`: the faces of one slide, each photo cropped by the app's own `cropFor` + `findPlace`, prints moved by `clearJoins`.
- `arrange.ts`: `arrange(tpl, seq, shots)` starts from the own order; a move must take away a real fault and add none of any kind. `was`/`left` list the faults for 5b. Guards, never a reason to move: unsure face boxes, and how much of the photos is cut off.
- `forCrop` is NOT used by `arrange`: not shown to be as good or better. Used per spot it also made one photo look like two to `repeats`, so it was drawn large twice.

## Faults, all 14 designs, before -> after (cut / join / word), faces counted by eye
1: 16/21/4 -> 16/21/4 · 3: 8/13/2 -> 6/11/2 · 8: 0/5/0 -> 0/1/0 · 20: 8/6/0 -> 6/2/0 · dark: 1/3/2 -> 1/3/0
group: 58/22/0 -> 58/14/0 · wide: 16/19/3 -> 14/6/2 · upright: 0/8/2 -> 0/0/0 · screenshots: 3/8/1 -> 2/4/0 · same moment: 4/8/2 -> 0/1/0
Total: cut 114 -> 103, joins 113 -> 63, words 16 -> 8. No column of any set is worse.
What is left: one photo has no other order; group cuts are faces the finder does not see (by the faces it does see: 4/8/0 -> 1/1/0).

## Own samples: spots changed (spot<-photo)
december-kept 6 spots (3 cover faults) · just-one-photo 6 (1 cut, 4 look-alikes) · her-hands 2<->3, since-1987 3<->4 (soft or dark in a largest spot)
new-keys 5<->7 (look-alikes) · two-cities 7<->8 (1 cut, 1 join) · window-seat 1<->5 (cover) · one-long-sentence 2<->3 (join). The other six are unchanged.
Looked at: hold-my-hand same; new-keys has no large repeat, but the house is under "Dining" and the bedroom under "Porch"; two-cities WORSE as a story: 7<->8 puts a daughter photo in the parents' row.

## Left for 5a
1. Rule 4 per design is NOT met everywhere. Worse in one column: sea-line and two-cities (set 3, join 0 -> 1, by the finder too); didi-ki-shaadi (wide, cut), two-days-udaipur (group and wide, cut), since-1987 (group, cut and join): faces the finder missed.
2. The engine's count and the picture's differ in some designs, nearly all in sets with fewer photos than spots (`COUNT` lines of arrange-sets). Not explained; guess: the picture count includes repeats drawn as blurred grounds. Fix this first, it is likely behind sea-line and two-cities.
3. Time for 20 photos: slowest design 0.9 s here with three browsers running. Sets of 8 and 11 photos: up to 6.7 s, too slow for a phone.
4. The labelled sheet (group, wide, upright, 3 photos on two designs each) is not made. The face test photos show Indian faces, so it needs other photos.
5. Rule 6: decide on `forCrop`, or delete it.
## Checks
`node --test qa/design-engine/arrange.test.mjs` 7 pass · tsc, vite build, check.mjs pass · judge.mjs needs a design file: see the last report · `node qa/design-engine/arrange-sets.mjs <folder>` 43 s. `own()` in arrange-sets.ts lists the changes above.
## For 5b
Ranking designs by `left`, a worker, timing at 6x slowdown, wiring.
