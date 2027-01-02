# Big sets, round 4: a proper waiting place, two faults, then the numbers (lead 17, 30 Dec 2026)
Branch starts from `feat/big-sets-final`. Replaces what round 3 said about "registered hidden". `big-sets-final-handoff.md` says what is done.

## Decided by the lead
The two designs go into `WAITING` in `src/templates/designs/index.ts`, not `LIVE` + `RETIRED`. They were never on Home, so `RETIRED` is wrong for them and `notify-ids` rightly complains.

## Jobs, in this order
0. `git merge origin/main` (no conflict expected).
1. Take both out of `LIVE` and `RETIRED`, put them in `WAITING`. Undo what the last round added for them in `worker/ids.json`, `worker/first-seen.json`, `live.json` and the count in `arrange.test`: against main these files must show no difference. Then `node qa/notify-ids.mjs`, `check.mjs`, `arrange.test`, `npm run test:trending` and the build pass. `hidden.mjs` / `hidden.ts` must find a design in `WAITING` too (as `fit-shots.ts` does with `compileLive(WAITING)`).
2. **Fault, one-then-many, slides 7/8.** With the test faces (`show.mjs`, the `-faces` picture) the big photo of slide 7 is moved right, clear of a face on the join: it then touches the first photo of slide 8 and stands right against the words "and home again". Leave enough room beside it (or move the photo and the words of slide 8), so that also after the largest move there are at least 12 clear. Look at every other photo that crosses a join in both designs for the same fault, and measure it. No change in `src/engine`.
3. **A3.** The first page set for 5, 10 and 12 photos: photos that touch (gap 0) when slides are left out. Repair it in the layout numbers if that works; else write down where it stays.
4. `check.mjs`, `judge.mjs` on both (accepted lines: see round 3), `joins.mjs` no worse than main (main has 9 problems, all `till-the-lights`). `old.mjs` against a main checkout: no old design differs.
5. `qa/design-engine/big-sets.mjs`: steps 5, 6 and 7 of `big-sets.md`, with the two taken from `WAITING` and added to the offered ones by hand. Keep the script small and its run under about a minute per part. Speed is measured alone, nothing else running.
6. Pictures, step 8: per design one sheet with samples on top, then 18 test photos, then 10. In `docs/team/features/big-sets-pictures/`, JPG, under 500 KB each. Look at each one yourself and say honestly what is weak.

Short of room: push after every job, and stop after job 4 with a handoff rather than starting 5 half-way.

## Handoff
`docs/team/features/big-sets-round4-handoff.md`, under 3,000 characters: what changed, what each check printed, the numbers, what is weak.
