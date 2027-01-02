# Big sets, round 4: handoff (30 Dec 2026, branch `feat/big-sets-round4`)
Stopped at the context limit. Done: jobs 0, 1, 2 (one-then-many only). Not done: all-of-it's part of 2, jobs 3 to 6.

## Changed
- Main merged. Both designs are in `WAITING`; worker files, `live.json`, `arrange.test` and `retired.ts` equal main. `hidden.ts` finds waiting designs.
- `one-then-many`: big photos are 294 wide at x 108 (slide 5 is 294x204), so photos cross a join by 42 to 48 px; cover 408 wide, `full` (never moves); slide 2 and 6 cells narrowed.
- New `qa/design-engine/big-sets.mjs`: `gaps` (room beside each join-crossing photo over 24 face turns), `turn <id> <n> <folder>`.

## Checks
- After job 1: notify ids "ids ok"; `check.mjs` all ok, "47 live designs, 2 waiting"; `arrange.test` 25/25; `test:trending` 25/25; build passes.
- After job 2, one-then-many: `check.mjs` ok; `judge.mjs` ok, one warning (lookalike `d-one-long-sentence-c`, 0.53); `gaps`: none under 12. `arrange.test` 25/25, notify ids and build ran before the slide 5 height change.
- Not run: `joins.mjs`, `old.mjs`; `judge.mjs` on all-of-it since last round.

## all-of-it: same fault, worse, NOT fixed
With test faces its thin photos move and lie over neighbours: up to 118 px (turn 13, slide 2 over slide 1), 76, 52; one reaches the title. It is a wall with 8 px gaps, so any move collides.
- Tried `full` on every crossing photo, reverted: no moves, but faces on joins rise from at most 4 of 24 per join to 6, three "Uneven gaps" lines, and pages left out would then not be pulled back.
- Untested idea: give each crosser the `set` of a `full` photo listed before it on its slide: `clear.ts` then never moves it, `pull.ts` still does.
- Or the lead decides a wall is not worth it.

## Weak
- one-then-many: faces stay on a join in 1 or 2 of 24 turns (was 0), measured before the last size changes. More bare paper between groups, smaller big photos, slide 5 most.
- Only the default slides were measured, not the sets for 10 or 12 photos.
- Pictures in `big-sets-pictures/` are stale for one-then-many and show all-of-it from one turn only: do not show the owner.
