# Faces in designs: handoff (2026-12-23)
**Built, first run only:** `src/engine/design/place.ts` (best place both ways and by zoom), `clear.ts` (what lies on a photo; moves a crossing print as last resort), hook in `crop.ts` `joinCrop` (`near`), `focus.ts` `wantsFaces` (designs look for faces in every photo; other templates keep the old rule), Editor. The drag (`pan`) is checked first, as before.
**Measure:** `node qa/design-engine/cuts.mjs` (`--known`: engine told all faces; `--off`: none known).

## Why faces were cut (before the fix)
7 joins cut: 6 because the engine did not know the face (wide photo never sent to the finder, or, for haldi-two, missed by it). 1 (sea-line 2/3) known, but too wide for the old sideways solver. Told every face, the OLD solver still cut 2 joins, 6 edges and 2 faces under prints. Prints do reach `joinCrop`.

| Cuts | join | edge | end | under |
|---|---|---|---|---|
| before | 7 | 15 | 0 | 3 |
| after | 1 | 9 | 0 | 0 |

## Left over (10)
- 8 are faces the app's finder missed, so the engine cannot know them. Includes the join at Udaipur 5/6 (haldi-two).
- didi 5: rakhi-two #1 wholly out of its print; two faces do not both fit. sea-line 7: rakhi-two #1, 17% cut at the edge; not looked into.

## Not done
- LOOK at the new strips: none has been viewed since the fix. Check sea-line 2/3, where the print may have moved.
- Heads: the script counts the face box, not hair. The lead's list has more joins (december 3/4, 6/7, udaipur 3/4) than the script; add a head count.
- Own samples unchanged (compare `show.mjs` output with 9cb8423 or feat/design-judge), `old.mjs`, `check.mjs`, `joins.mjs`, build, time per photo, `--known`, added and removed slides, the editor.
- After an add or remove `pullBack` returns new arrays each draw, so `clearJoins` recomputes every frame there: key its cache on slide and neighbours.
- `nearOf` sees neighbours where the design put them, not where they were moved.
- Strips and before/after sheet to design/design-faces-2 (redraw "before" from feat/design-judge).
- `judge.mjs` fails because `./show` finds show.mjs: import `./show.ts` in faults.ts (same for `./faults`).
