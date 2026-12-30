# Big sets, round 5: the new layouts (lead 17, 30 Dec 2026)
Branch goes on from `feat/big-sets-round4` (read its handoff). Both designs stay in `WAITING`: nothing goes on Home.

## Decided by the lead, after a trial
Photos crossed each join by 120 px or more, so a face often sat on the join and the engine then slid that photo over its neighbours. Now every photo crosses a join by only 48 px and is `"frame": "full"` (such a photo is never moved), without `lone`. Trial: no photo moves in any of 24 face turns, nothing overlaps, faces on a join 2 % (All of it) and 1 % (One then many) of cases.
The slides are in `big-sets-round5-trial.json`: take them over as they are (`slides` of each design), then only fine-tune.

## Jobs, in this order. Push after each
1. Take the slides over. `check.mjs`, `big-sets.mjs gaps`, `hidden.mjs d-all-of-it d-one-then-many`.
2. `judge.mjs`, one design per run. Clear what is left by changing the order of `samples`, or sizes a little: own samples with a cut face ("selfie-wave" on slide 5, "selfie-shout" on slide 6 of One then many), Pace on slides 6/7 of All of it, "Face on a join" / "Cut face" with test faces where a small change of size helps. One then many was too near `d-her-hands-b` (4 of 5 things alike): change one thing (type or ground), only if it still looks right. Never change a rule of the judge. Accepted lines: Lookalike against w5-long-view and other live designs by photo boxes; Uneven gaps (a wall has one gap everywhere).
   Keep: every gap in All of it 12; the two rows meet at the same height on both sides of each join; 18 spots; no spot narrower than 120; every join crossed.
3. Fewer photos: draw the first page set for 5, 10, 12, 17 and 18 photos of both with test faces and look. No touching photos, no photo with a face cut by the slide edge when its other half was left out, no slide that starts with an odd bare strip. Fix in the layout or in `needs`; no change in `src/engine`. What cannot be fixed that way: write it down.
4. `arrange.test`, `npm run test:trending`, `node qa/notify-ids.mjs`, `npm run build`, `joins.mjs` (main has 9 problems, all `till-the-lights`), `old.mjs` against a main checkout (no old design differs).
5. Pictures for the owner in `docs/team/features/big-sets-pictures/` (replace the stale ones): per design one JPG under 500 KB with samples on top, then 18 test photos, then 10. Look at each and say honestly what is weak.

Speed and the numbers of round 4 job 5 come later, in their own session.

## Handoff
`docs/team/features/big-sets-round5-handoff.md`, under 2,500 characters.
