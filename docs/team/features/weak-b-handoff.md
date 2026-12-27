# Handoff: 4-photo versions (branch design/weak-b)
Stopped at the context limit. Nothing is live.

## Done
- `d-two-days-udaipur-b`, `d-just-one-photo-b`, both added to `src/templates/designs/index.ts` for testing.
- fit-shots: both offered at 3, 4, 5 and 8 photos (people) and 3, 4, 5 (day set has only 5 photos), nothing left out, no twins, no faults logged.
- check.mjs ok, tsc ok, npm run build ok.
- show.mjs pictures looked at before the last small nudges (slide 3 of Just one photo, slide 6 of Udaipur); not looked at again after them.

## Left
1. Just one photo -b FAILS the judge (`--old-rules`): cut faces on its own samples on slides 1, 3, 4 and 6 (group selfies in near-square spots; widen those spots or swap samples), and lookalike 0.50 with `d-since-1987-b`.
2. `pages.test.mjs` P5 fails (6 pass, 1 fails): it pins the exact number of designs for 3, 4 and 5 photos, and these two add to it. Not changed.
3. Studio rules (judge without `--old-rules`): both fail Margins, Slide alone, Pace, Turns and others. Udaipur -b passes with `--old-rules`. The live versions were not judged for comparison.
4. Owner pictures `qa/shots/weak-b/<id>.jpg` NOT made: live at 5 above, new at 4 below, labels "Now, 5 photos" / "New, 4 photos", 1600 px or wider, both photo sets. `qa/design-engine/fit-shots.ts` `sheet()` draws the rows.
