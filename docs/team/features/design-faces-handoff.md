# Faces in designs: handoff (2026-12-23)
**Built; steps 1 and 2 done, 3 half done, 4 and 6 not started, 5 studied only:** `src/engine/design/place.ts` (best place both ways and by zoom), `clear.ts` (what lies on a photo; moves a crossing print as last resort), hook in `crop.ts` `joinCrop` (`near`), `focus.ts` `wantsFaces` (designs look for faces in every photo; other templates keep the old rule), Editor. The drag (`pan`) is checked first, as before.
**Measure:** `node qa/design-engine/cuts.mjs` (`--known`: engine told all faces; `--off`: none known).

## Why faces were cut (before the fix)
7 joins cut: 6 because the engine did not know the face (wide photo never sent to the finder, or, for haldi-two, missed by it). 1 (sea-line 2/3) known, but too wide for the old sideways solver. Told every face, the OLD solver still cut 2 joins, 6 edges and 2 faces under prints. Prints do reach `joinCrop`.

| Cuts | join | edge | end | under |
|---|---|---|---|---|
| before | 7 | 15 | 0 | 3 |
| after | 1 | 9 | 0 | 0 |

(Told every face, the old solver cut 7 edges, not 6.)

## Checked (second session)
- All six looked at with the faces set, before against after. By eye, with hair and ears, one head is cut by a join: Udaipur 5/6 (haldi-two).
- Sea-line 2/3: the print had moved to 6 px from the next one. `clear.ts` `crowd` now charges for closing a gap; 12 px there. It also changed December 6/7 and Udaipur 1/2 (both looked at, fine; in Udaipur 1/2 the woman's hair ends about 3 px from the join).
- Own samples (en, hindi, plain): 18 strips pixel-equal to 45bf446, compared as JPEGs at 1x. `old.mjs` 102 rows, 0 differ. `check.mjs`, tsc, build fine. `joins.mjs`: 10 problems, the same 10 on 45bf446.
- `pullBack` keeps its answers, so `clearJoins` finds its own by array (slide order, photos, faces). NOT measured.

## Left over (10 cuts, `cuts.mjs`)
- 8 are faces the engine is not told of. didi 5 (rakhi-two #1 out of the print) and sea-line 7 (17% at the back of the head): the two faces do not both fit in either print, by eye.
- Seen, not counted: December 2/3, the haldi man's ear side is close to the strip lying on top.

## The finder: what helps (`finder.mjs`, 24 photos, 43 faces)
| Variant | found | false at 0.6+ | time a photo |
|---|---|---|---|
| now | 38 | 8 | 210 ms |
| threshold 0.25 | 41 | 8 | 203 ms |
| + 4x4 parts | 43 | 13 | 352 ms |
| + turned 35 degrees | 42 | 12 | 375 ms |

(Time in the worker, four variants at once on 4 cores, not a phone. "Found" is any score.)
- The finder ALREADY sees haldi-two (0.66), a man in men-in-caps (0.63) and holi-turban (0.74). `mainFaces` in crop.ts drops them: under MIN_SCORE 0.7, or no face at MIN_BEST 0.8.
- 4x4 parts lift truck-three to 0.88, rakhi-family to 0.57 and 0.68, men-in-caps to 0.72. A lower threshold alone brings dozens of false faces (0.25 to 0.5).
- Suggested, not built: keep the weaker faces (0.6 or more, size like the main ones) in a new `info.maybe` that only designs read (`solveNear`, `clearJoins`), at a lower weight in `harmOf`. Do not lower MIN_SCORE or add the 4x4 pass for everyone: `info.faces` also steers every old template. holi-turban's false faces score up to 0.66, so check that photo.

## Not done
- Step 3: frame time while dragging; that opening a design does not wait (by reading: `refineFaces` runs when idle in a worker, not tested).
- Step 4: the editor: add, remove, copy, own drag (by reading: `img.pan` returns first in `joinCrop`. But `clearJoins` does not look at `pan`, so a print may still move under a photo the person placed: check this first).
- Step 5: build the above; a safe default where the finder is unsure.
- Step 6: Pixabay photos, strips on design/design-faces-2 (the branch does not exist yet), `cuts.mjs` on that set.
- `nearOf` sees neighbours where the design put them, not where they were moved.
- `judge.mjs` fails because `./show` finds show.mjs: import `./show.ts` in faults.ts (same for `./faults`).

## Speed
`old.mjs <base> --part 1/3` (2/3, 3/3) side by side. Base: `git worktree add --detach <dir> 45bf446`, link node_modules.
