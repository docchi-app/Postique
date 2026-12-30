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

## Second round: d-one-then-many is finished (not registered)
Pictures: big-sets-pictures/d-one-then-many.jpg, and -10.jpg (the set 10 photos gets, all 12 spots filled with samples).

**Template page line:** One big photo, then a slide of several, turn about: for a trip or a season of 10 to 18 photos, where a few shots lead and the rest still show.

- `check.mjs` passes. `judge.mjs` fails one line: 4 of 5 alike with `d-all-of-it` (photo boxes 0.49, needs 0.50). Judge again once that design's redraw is merged.
- Lookalike `w5-gutter` is exactly 0.50: moving a quiet-slide box can lose it.
- Page sets (first choice): 5 photos 7 spots; 10 and 12 photos 12 spots; 17, 18, 20 photos 18 spots. No two one-photo slides touch.
- `joins.mjs` not run (only this design's JSON changed).
- Weak: slides 2 and 4 are airy and their photos small; slide 4's bottom band is a thin 3:1 crop, and its 90 px on slide 5 reads as a loose swatch; boxes are less aligned than a hand layout.

