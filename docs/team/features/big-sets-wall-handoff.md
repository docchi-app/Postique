# Big sets: `d-all-of-it`, the wall (30 Dec 2026, branch `feat/big-sets-wall`)
Not registered. Only its JSON, this file and two pictures changed (`big-sets-pictures/wall-d-all-of-it*.jpg`).

**Template page line:** All of it: your whole trip as one wall of photos, edge to edge; good for 10 to 18 photos.

## How it is built
- Two courses of photos, 8 px apart (12 at a slide edge). Every one of the 7 joins is crossed by at least 90 px on each side.
- Slides 1, 3, 4, 6, 8 leave the same corner of the next slide free (120 wide, lower course) and the next photo fills it,
  so leaving out slides does not leave holes. Cost: joins 3/4, 4/5 and 6/7, 7/8 are crossed at the same height.
- Spots 2, 3 1 4 2 2 3, 1 (was 3 1 4 3 1 3; the totals per linked pair are the same). `needs` unchanged.

## Page sets (first `pageSets`; slides numbered from 0)
5: 0 3 7 = 7 · 10: 0 1 2 6 7 = 10 · 12: 0 1 2 3 6 7 = 14 · 17, 18, 20: all = 18. None has two one-photo slides side by side.
At 20 the set shows 18 spots (2 photos over, as before).

## Checks
- `check.mjs` passes. `joins.mjs` not run: it covers registered designs and none changed.
- All 64 ways of choosing middle slides: no hole along the foot or head, no overlap. Some choices make the app pull a
  crossing photo back (seen where one slide of a linked pair is left out); photos can then touch (gap 0). Not checked set by set.

## `judge.mjs` still fails
- Lookalike: `w5-long-view-b` at 0.29 by photo boxes (needs 0.50). Flipping the courses did not move it.
- Test faces: `men-in-caps` cut 59% and on a join, in the tall crossing photo of slides 5/6.
- Uneven gaps on slides 2, 4, 7: expected for a wall (left failing, as `big-sets-round2.md` says).

## Weak, from the picture at 390 wide
- The cover bridge and slide 2's left edge are near-black silhouettes (`friends-citylights`): choose a lighter sample.
- Cover title sits on a large plain block; it reads calmer than a wall.
- Slide 2 starts with a narrow dark strip; slide 6 and slide 8 start with a 130 px piece of the photo before.
- The two train frames on slide 4 are small and dark. The 12 px cream at a slide's edge shows when a slide is seen alone.
- The 10-photo picture was made but not looked at. The Hindi and plain-photo renders were not looked at.
