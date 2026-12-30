# Big sets round 6: handoff (builder, 30 Dec)
Branch feat/big-sets-round6. Both designs stay in `WAITING`. Plan: big-sets-round6.md.

## Changed
- Both: the review's "Layout changes", as written.
- One then many: samples reordered so the three group selfies sit on slides 2, 4 and 6 (same 18 photos); closing words 28 to 34.
- All of it: samples unchanged.
- Pictures: `qa/design-engine/proofs/big6/` (samples / 18 test photos / 10).

## Numbers (before to after)
| | All of it | One then many |
|---|---|---|
| hidden.mjs step 1: faces under 85 % seen, all spots | 71 to 59 | 41 to 38 |
| worst spot, of 42 | 9 to 8 | 7 to 6 |
| hidden / cut | 9/4 to 8/3 % | 5/3 to 5/3 % |
| judge.mjs lookalike (needs 0.50) | 0.32 to 0.34 | 0.46 to 0.44 |

gaps: none under 12, no photo moves. check.mjs ok. joins.mjs: 9 problems, all till-the-lights.

## Still not good
- judge.mjs FAILS both, before and after. All of it now also fails "Pace" (slides 1-2, 2-3, 3-4: largest photo changes 1.5 times) and a second "Face on a join" (slides 7-8, where the top-right photo now crosses); one "Cut face" fewer.
- All of it, 10 photos: a bare notch is left under the photo that crosses into slide 3 (smaller than before). Needs a change to page matching or to the rows of slides 6-8.
- Test close-ups still lose hair or forehead in the wide, low spots.
- With 10 test photos, One then many shows two photos twice (the choice of pages, not touched here).

## Offered from 18 photos (round 7)
- Both say `from: 18`: "start with photos" and "Another design" do not offer them for fewer photos. Both still stay in `WAITING`.
- Why: at 17 the full post (18 spots) has one spot too many, so All of it often took a 15-spot set and left out 2 photos that fit (6 of 9 draws), and One then many showed one twice.
- From 18 (9 draws of the 24 test photos): 18 leaves none out, 19 and 20 leave 1 and 2 out (the post holds 18), none is shown twice.
