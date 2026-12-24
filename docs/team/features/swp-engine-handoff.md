# Start with your photos, slice S1 (engine): handoff
Branch `feat/swp-engine`. M1 to M5 and T1 to T5 of `start-with-photos-logic.md`. Nothing in the live app calls it yet.
## What a caller gets
- `chooseDesigns(photos)` as before. Each `Choice` now also has `was`, `left` (faults: `{ kind, slots }`, slot numbers), `doubt` ([cut, join, word]) and `moved`. `order` and `unused` are numbers into the photos given; `unused` is in picking order.
- The photos stand in the picking order **slide by slide**. `was` always goes by that order, also when a move put it right.
- `few` = no photo can be used. **1 photo and no single post that holds it: `few` is false and `first` is null.** That is "No design at all" in section 6.
- A design needs slots ≤ 2 × photos. With 5 photos or fewer december is out (13 of the 14 hold 5).
## Faults, all 14 designs, picking order -> arranged (cut / join / word)
| set (photos) | by eye | by the finder |
|---|---|---|
| 1 (1) | 8/12/2 -> 8/12/2 | same |
| 3 (3) | 6/8/1 -> 3/6/1 | same |
| 8 (8) | 3/7/2 -> 0/6/0 | 3/7/2 -> 0/5/0 |
| 20 (20) | 10/6/2 -> 8/5/0 | 5/3/2 -> 0/0/0 |
| dark (6) | 3/5/3 -> 0/2/2 | same |
| group (5) | 53/18/2 -> 52/12/3 | 1/8/2 -> 0/1/1 |
| wide (13) | 21/10/1 -> 20/6/0 | 6/5/1 -> 2/1/0 |
| upright (11) | 1/9/1 -> 0/6/0 | 10/9/2 -> 2/6/0 |
| screenshots (5) | 2/8/2 -> 1/5/2 | 2/7/2 -> 1/4/2 |
| same moment (8) | 6/10/2 -> 0/4/0 | 6/8/2 -> 0/2/0 |
- No set has more faults in all. By eye one kind rose: group, words on a face 2 -> 3.
- Single designs worse by eye, faces the finder missed: just-one-photo (20) join 0 -> 2; didi-ki-shaadi (group) cut 10 -> 11; sea-line (group) cut 5 -> 6, word 2 -> 3; two-days-udaipur (wide) cut 2 -> 3. None is worse by the finder.
- The old table began from another order, so its "before" cannot be compared. More joins are left than then (upright 0 -> 6, 8: 1 -> 6). Not looked into: it may be the 30-slide limit, or that no better order exists.
- Slowest design with three pages side by side: 693 ms (upright). With one page: 355 (upright) and 409 (dark), only these two sets timed.
## For S4 (`again.ts`)
- `arrange(tpl, seq, shots, { begin, held })`: `begin[slot]` = a photo number for every slot; `held` = slot numbers. A held photo stays and is shown nowhere else. Photos not in `begin` are the tray. `was`, `moved` go by `begin`.
- `viewOf(tpl, seq)`: slots by view place. `pickOrder(view, m)`: the start order by slot. `faultRows(left)` (rank.ts): the three rows of step 11, for "not worse than the first".
- `bare(ranked)` (rank.ts) is what goes over the worker line. A dragged photo (`img.pan`) stays even without `held`. The `group` rule of two-cities goes by `begin` (L2 is not done).
## For S5, and for feat/photo-singles
- `rank.ts` reads `design.single`. `compileDesign` **and `asPlain`** in compile.ts build `design` anew, so both must carry `single` over, or neutral singles are taken for carousels. rank.ts has a small cast for the type; it can go after the merge.
- Two photos: a single with no fault opens at once. If none, the singles are arranged and the best without a **face** fault opens; only then a carousel. Step 10 alone would have opened a carousel for one soft photo or two alike, against section 2.
- On a single post a soft photo counts only in the largest spot, not also as "cover": every spot is on slide 0.
- Tests use stand-in singles cut from live designs. The older tests that expect 14 designs, 9 neutral, need new numbers when singles go live.
## Checked
tsc -b, vite build, arrange tests 21 of 21, check.mjs, choose-faults 11 of 11 (it now expects 13 designs for 5 photos, and `few` only without photos), plain.mjs 336 of 336, old.mjs against main 126 rows, 0 differ. Not checked: a real phone, real single posts.
