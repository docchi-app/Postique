# Photo reader (slice 5a): handoff. NOT finished: steps 1 and 2 done, 3 nearly, 4 not met, 5 and 6 not started
Branch `feat/photo-reader`. Nothing in the live app calls it. Small exports only in `clear.ts` (`frameOf`), `compile.ts` (`slideNow`, which `partsNow` now uses) and `parts.ts` (`isWhite`).
- `price.ts`: the faces of one slide, each photo cropped by the app's own `cropFor` + `findPlace`, prints moved by `clearJoins`.
- `arrange.ts`: `arrange(tpl, seq, shots)` starts from the own order; a move must take away a real fault and add none of any kind. `was`/`left` list the faults for 5b. Guards, never a reason to move: unsure face boxes, and how much of the photos is cut off.
- `forCrop` is NOT used by `arrange`, and still has to be removed or proved (step 5).
- Decided by the lead: `arrange` is only for the person's own photos; a design's own samples are never reordered.

## Done
1. Count. The picture's count also counted photos drawn blurred (grounds and repeats), which show no face; `noteCover` files a blurred copy under its original. `Rec.soft` (luma.ts, read by the test only) marks them. Unsure boxes also no longer make a sure face "far behind" (price.ts). Then no COUNT line in all 14 designs x 10 sets, before and after. Sea-line and two-cities (set 3) were false alarms.
2. Groups. Optional `group` on a photo, contact, strip or grid. It draws nothing: the design files are otherwise the same data (compared), but no before/after pictures were compared. Unmarked spots are one free group, and only they use the tray. Unit test added.
   Marked: two-cities (her, them), new-keys (dining, bedroom, porch), dabba (each day's dish), december-kept (each week), didi-ki-shaadi (haldi, mehndi, Mummy, phere), hold-my-hand (school, rock, water), just-one-photo (not ready, blinked, thumb, this one), sea-line (sunset, lights, chai), six-yards (loom, Rani), two-days-udaipur (Saturday, chai, Sunday), window-seat (early, lunch, sunset).
   Not marked: her-hands, one-long-sentence, since-1987. The marks beyond two-cities and new-keys are the builder's judgement: the lead should look, since each one leaves more faults in place.
   Rule 5 (no photo in two large spots) is no longer tested for designs with a marked large spot: a six-yards large spot may now have to repeat.

## Faults, all 14 designs, before -> after (cut / join / word), corrected count, groups on, MOST = 30
| set | by eye | by the finder | slowest ms |
|---|---|---|---|
| 1 | 8/12/2 -> 8/12/2 | same | 215 |
| 3 | 5/9/2 -> 5/7/2 | same | 869 |
| 8 | 0/5/0 -> 0/2/0 | same | 2857 |
| 20 | 8/6/0 -> 8/5/0 | 4/5/0 -> 2/4/0 | 909 |
| dark | 0/2/2 -> 0/2/2 | same | 1260 |
| group | 54/20/0 -> 54/12/0 | 3/7/0 -> 3/1/0 | 514 |
| wide | 16/19/3 -> 14/11/2 | 6/11/1 -> 2/4/0 | 276 |
| upright | 0/8/2 -> 0/3/1 | 8/8/3 -> 5/3/1 | 4063 |
| screenshots | 2/8/1 -> 2/5/1 | 2/6/1 -> 2/3/1 | 1800 |
| same moment | 4/8/2 -> 1/1/0 | 4/9/1 -> 1/2/0 | 2199 |

Times were taken with two other browsers and, at first, a build running. Groups cost faults: before them, upright ended 0/0/0, 20 at 6/1/0 and wide at 14/6/2 by eye.
3. Never worse: true by the finder everywhere. By eye two are worse, both two-days-udaipur, faces the finder missed: group cut 6 -> 7, wide cut 2 -> 3.

## Left for 5a
4. Time. Goal 0.5 s, not met. Slowest: two-days-udaipur, about 50 ms for each slide worked out in full (8 photos: 51 slides = 2.6 of 2.7 s; the quick look at all spots is 0.07 s). Most likely `clearJoins` moving a print (clear.ts); not profiled. `MOST` in arrange.ts caps those slides: at 12, still 1.0-1.9 s and set 8 lost its gain (5 joins left). So a cap alone does not do it: make one slide cheaper, or pass over slides whose photos did not change group of faults.
5. `forCrop`. 6. The labelled sheet: no Indian faces, no animals. Not started.
7. Passed: `npx tsc -b` (`tsc -p .` checks nothing here), vite build, arrange tests 8 of 8, check.mjs. NOT run on this version: judge.mjs, live pictures before/after, code review.
Run: `node qa/design-engine/arrange-sets.mjs <folder>`, about 30 s; `own()` and `sheet()` in arrange-sets.ts still compare own samples and can go.
## For 5b
Ranking designs by `left`, a worker, timing at 6x slowdown, wiring.
