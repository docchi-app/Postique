# Big sets: rough round (steps 1 and 2)
State 30 Dec 2026, branch `feat/big-sets`. Nothing is finished or registered; nothing in `src/` changed. Stopped for the lead to look.

Pictures: `big-sets-pictures/rough-d-{all-of-it,one-then-many,what-was-around-it}.jpg` (strip on top, eight slides below).
Designs: `qa/design-engine/designs/{all-of-it,one-then-many,what-was-around-it}.json`.
`check.mjs` passes all three. `judge.mjs` passes none.

## Spots (first `pageSets`, 5 to 20 photos, stand-ins)
| Design | Spots (cover, middle, end) | `needs` | Spots used for 10 / 12 / 17-20 photos |
|---|---|---|---|
| d-all-of-it | 2, 3 1 4 3 1 3, 1 (as planned) | 1+2, 4+5 | 10 / 14 / 18 |
| d-one-then-many | 1, 3 1 4 1 5 1, 2 (as planned) | 1+2, 3+4, 5+6 | 12 / 12 / 18 |
| d-what-was-around-it | 1, **3 1 3 2 4 2**, 2 (**changed**) | **1+2, 3+4, 5+6** (planned: none) | 12 / 12 / 18 |

No set in the plan's counts put two one-photo slides together or dropped them first. At 5 to 9 photos sets are 7 to 10 spots.
Why the third changed: the big photo lands on whatever slide comes next, so the two must stay together. With equal pairs
(3 2) the only sets are 8, 13 and 18; unequal pairs give 7, 8, 9, 12, 13, 14, 18.

## Ranking
1. **d-one-then-many: holds up best.** Loud and quiet read as a decision, the big photos are very large, every slide differs,
   and the pairs keep the rhythm when slides go. Weak: the small frames on the five-photo slide (about 124 wide); slivers of
   the incoming photo at the left edge. Judge's nearest: `w5-long-view` (0.49, needs 0.50).
2. **d-all-of-it: holds up, needs work.** The fullest and most "my trip" of the three. Weak: the 40 px strip of the last
   slide's photo down the left of every slide can look like a leftover; "big on top, two below" comes twice.
   Judge's nearest: `w5-long-view-b` and `d-out-all-day-b` (0.28, by photo boxes alone), photo boxes also like `d-her-hands-b`.
   By eye it is not like Out all day (full-bleed panorama, large words); the boxes still have to move.
3. **d-what-was-around-it: weak; I would drop it.** It reads as a second d-one-then-many (flat ground, scattered frames,
   same type). A big photo split over two slides does not look big on either, faces land on the join, and the second slide
   of a pair looks like what was left over. Judge's nearest: `d-since-1987-b` (0.47), `w5-gutter` (0.51).
   Its one strong moment, two people's hands meeting on the join, depends on that sample.

## What the judge says, and whose fault it is
Caused by the idea:
- **Faces on a join, cut faces** (all three): photos cross every join. Worst in the third, which splits its biggest photo.
  The wide group samples in tall spots add to it; real face placing (step 5) is not tried yet.
- **Uneven gaps** (all-of-it, slides 2, 4, 5, 7): a thin-gap wall has no outer margin, so 6 px inside counts as equal to
  6 px round. It needs another geometry or the lead's view of that rule.
- **Pace** (what-was-around-it, five pairs of slides): splitting the big photo makes neighbours' largest about equal.

Fixable in the finishing step:
- Lookalike: the second and third share ground kind, type and word places (give one another face or ground);
  one-then-many is 0.01 short of `w5-long-view`; all-of-it needs its boxes moved.
- one-then-many: gaps on slide 6, pace on slides 7 and 8. all-of-it: pace on three pairs of slides.

## A fault in the plan's rule
"No two photos share both top and bottom, or both left and right" cannot hold for a three-photo slide filled edge to edge
with no spot under 120 wide: two of the three always share a pair of sides. all-of-it breaks it on three slides.

## To finish
Lead picks which go on. Then steps 3 to 8 of `big-sets.md`. Words are on 3 slides (first) and 2 (other two);
`hindi` repeats the Latin text. Samples are registry photos only.

## Second round, part 1 (stopped at the context limit; read this first)
Done: `d-what-was-around-it` removed (JSON and picture). `d-one-then-many` redrawn, **not finished**. `d-all-of-it` not touched.

### d-one-then-many now
- Every join is crossed by 90 px. Quiet slides start at x >= 102, so no photo meets another when page pairs are removed (checked by script).
- Photos that cross a join are `"frame": "thin"` (borderless like `full`, but the app can pull it back or move it off a face). Others are `full`.
- Five-photo slide: no photo under 120 wide. Loud slides 3, 5, 7 are 348 to 426 wide. End slide's largest is 276 tall against 414 on slide 7.
- `check.mjs` passes. Pictures not redrawn or looked at. Page sets not printed again (spot counts and `needs` unchanged). `joins.mjs` not run.
- `judge.mjs` still fails:
  - Lookalike: `w5-gutter` 0.45 (needs 0.50); 4 of 5 like `d-her-hands-b` and `d-all-of-it`. Move boxes; a ground or type change breaks the five-things tie.
  - Own samples: `selfie-shout` face on the join of slides 6 and 7.
  - Test faces cut: slide 4 `rakhi-two`, slide 6 `men-in-caps` and `rakhi-family` (spots too narrow for a wide group).
  - Test faces on a join: slides 4/5 `haldi-two`, slides 6/7 `thali-smile`.
### What helps
- Photo slots (samples, test faces) follow the reading order of the spots on a slide, **not** the order of `parts`. Test face = `FACES[slot]`.
- To fix test faces: give a wide-group slot a wide spot (`rakhi-family` 1.57, faces 1-82% of the width: spot at least 1.3 wide:tall).
- A crossing spot narrower (w:h) than its photo lets the app slide the face off the join; a spot wider than the photo cannot.
- The "Slide alone" rule needs every join crossed, so "the photo ends at the join" (round 2) cannot pass the judge.
