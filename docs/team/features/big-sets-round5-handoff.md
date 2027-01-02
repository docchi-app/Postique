# Big sets, round 5: handoff (30 Dec 2026, branch `feat/big-sets-round5`)
Jobs 1 to 5 done. Both designs are still in `WAITING`.

## Changed
- Trial slides taken over. No photo moves in any face turn; least room beside a crossing photo is 12.
- One then many: sample order (all sample faces whole), hand lettering (clears the `d-her-hands-b` lookalike), bigger end words.
- All of it: `needs` keeps matching pages together (overlaps on the end slide before); two samples swapped (a blurry crop).
- `big-sets.mjs` new: `spots`, `sets`, `picture`.

## Checks
- `check.mjs` ok; `arrange.test` 25/25; `test:trending` 25/25; notify ids ok; build ok; `joins.mjs` 9 problems (main's count, none in these two); `old.mjs` against main 0 differ. All ran before the last All of it sample swap, after which only `judge.mjs` ran.
- Judge, All of it: accepted lines, plus test faces: `friend-road` on join 1/2 (cover), cut faces `rakhi-two` (slide 4), `men-in-caps` (6), `rakhi-family` (7, two lines).
- Judge, One then many: accepted lines, plus `diya-smile` on join 6/7, `rakhi-family` cut (slide 6).

## Weak
- All of it: group photos lose faces in narrow spots; small size changes did not help. A lone face in a wide short spot is tight (forehead, chin). A wall of 18 reads busy.
- All of it fewer photos: pages only drop in blocks. 5-7 photos use 1 slide between cover and end, 8-11 use 2 (10 and 11 leave photos out: 10 test photos give 4 slides, before 5), with a small bare notch. 1-4: cannot hold.
- One then many: lots of bare green, small cells on slide 6; three similar friend selfies in samples, two on slide 4; 5 and 10 photos repeat two photos on the end slide.
- A repeat can show blurred beside the end words (engine behaviour).
