# Photo reader (slice 5a): handoff. NOT finished: the face goal is not met
Branch `feat/photo-reader`. Nothing in the live app calls the new code; no existing engine file was changed.
- `src/engine/design/read.ts`: faces, shape, light, colour, sharpness, 8×8 look-alikes, EXIF date. Date, light and look-alike limits are not tested on real files.
- `src/engine/design/arrange.ts`: `spotsOf`, `arrange` (order, unused), `forCrop` (upright without a face: a guessed head; wide without a face: its middle).
- `node --test qa/design-engine/arrange.test.mjs`: 4 pass, all 14 designs. `node qa/design-engine/arrange-sets.mjs <folder>`: 31 s, ten sets and before-after.jpg.

## Faults, all 14 designs added up, before -> after (cut face / on a join / word's room on a face)
1: 16/21/4 -> 16/21/4 · 3: 8/13/2 -> 8/11/4 · 8: 0/5/0 -> 0/7/0 · 20: 8/6/0 -> 5/14/3 · dark: 1/3/2 -> 1/5/1
group: 58/22/0 -> 53/21/5 · wide: 16/19/3 -> 15/23/3 · upright: 0/8/2 -> 1/8/4 · screenshots: 3/8/1 -> 4/10/1 · same moment: 4/8/2 -> 4/8/2
Total: cut 114 -> 107, joins 113 -> 128, words 16 -> 27. Worse on joins and words.
The word count uses the word's whole room, stricter than judge.mjs, which counts letters. Few photos are repeated round the spots, before and after.

## Left for 5a
1. Likely reason (not proven): `cost()` in arrange.ts knows nothing of faces. Add the harm of each photo in each spot: `nearOf` + `frameOf` (clear.ts, not exported) + `findPlace`. Then try other orders until no fault is left, or say the design does not fit.
2. Nobody has looked at before-after.jpg (branch design/photo-reader): check hold-my-hand 3, 5, two-cities 5 and new-keys by eye. It has no pictures of the ten sets.
3. Not run: vite build, check.mjs, judge.mjs, code review. old.mjs is not needed.
## For 5b
Ranking designs, a worker, timing at 6× slowdown, wiring. `forCrop`'s guess lives only in memory: a draft must store it, or a reopened draft crops differently.
