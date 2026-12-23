# Faces in designs: handoff (2026-12-23)
**Built; the drag is safe (below); weaker faces are in (fourth session, below); the owner's pictures are another session's:** `src/engine/design/place.ts` (best place both ways and by zoom), `clear.ts` (what lies on a photo; moves a crossing print as last resort), hook in `crop.ts` `joinCrop` (`near`), `focus.ts` `wantsFaces` (designs look for faces in every photo; other templates keep the old rule), Editor. The drag (`pan`) is checked first, as before.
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

## The person's drag wins (third session, done)
- Before: `clearJoins` ignored `pan`, so a print could move under a placed photo (new neighbour, late faces, reopened draft).
- Now `Pan.at` keeps how far each print had moved when the photo was dragged (key: design/slide/part). `clear.ts` replays that and never moves a held print by itself. It is saved with the draft (`readPan` checks it). "Put back" returns to automatic.
- Still moves it: `pullBack`, when it would cover a new neighbour's words, as for any photo.
- Also fixed: a design photo drawn below zoom 1 was read back at zoom 1 after reopening.
- `node qa/design-engine/drag.mjs` (`--forget` must fail): 71 photos dragged, 892 checks (slides added, removed, draft text read back, faces forgotten), 49 pulled back, 0 moved. `page.mjs` opens the test page; new scripts can use it.
- Against 612148a: 24 strips byte-equal, `old.mjs` 102 rows 0 differ, 10 cuts as before, `check.mjs`, tsc, build fine.
- Not run: `editor.mjs` (the real editor with touch), `qa/photo-pan.mjs`. The app has no "copy slide"; adding repeats a layout.

## Weaker faces (fourth session, done)
- `info.maybe` (`maybeFaces` in crop.ts): boxes scored 0.6 or more that `mainFaces` dropped, at least 0.4 of the main face's height. Saved with the draft. Part of `Cfg`, so a late answer eases in. Only `solveNear` and `clear.ts` act on it.
- Sure faces are placed first. Then the weaker boxes (weight 0.4) choose only among places where no sure face is cut more. With a sure face in the photo they shift it by a tenth of the print at most, and not at all unless that at least halves their harm (without this, Her hands' last photo slid far down for a blurred head).
- A print is moved for them only after the sure faces have chosen, never covering more, never with another photo on it.
- `cuts.mjs`: 9 cuts, 0 on a join (10 and 1 with `--sure`, which leaves the weaker boxes out). haldi-two at Udaipur 5/6 is clear.
- `cuts.mjs --false 5`: made-up boxes in every photo, 675 faces looked at, 0 cut more. It failed before the print rule above.
- 4x4 parts: NOT added. No join is left cut, and it costs about 140 ms a photo and 5 more false faces.
- `faces.json` has the weaker boxes with scores (`show.mjs --find`); the sure boxes came out the same.

## Open from the fourth session
- `editor.mjs`: 51 ok when read (last design still running), 4 FAIL: December and Didi "drag on a blurred photo", Her hands and Six yards "drag a photo". Cause NOT known. The script taps fixed points (0.3, 0.3 and 0.17, 0.3) made for the example designs, so there may be no photo there: run it on 45bf446 to compare, and look at its `-tap` and `-drag` shots.
- `qa/photo-pan.mjs`: needs a part name and the built app on port 4173 (see its head). No result yet.
- Speed: `node qa/design-engine/speed-editor.mjs /tmp/base` (new, never run to the end; run it alone). No numbers yet.

## Not done
- Step 4: Pixabay photos, strips on design/design-faces-2 (no such branch yet), `cuts.mjs` on that set. Choose photos by search words and the site's tags; do not sort people by judging their faces.
- `nearOf` sees neighbours where the design put them, not where they were moved.
- `judge.mjs` fails because `./show` finds show.mjs: import `./show.ts` in faults.ts (same for `./faults`).

## Speed
`old.mjs <base> --part 1/3` (2/3, 3/3) side by side. Base: `git worktree add --detach <dir> 45bf446`, link node_modules.
