# Photo reader (5a) and choosing a design (5b): handoff. done; ranking misses its time target on a phone (estimate)
Branch `feat/photo-reader`. Nothing in the live app calls `arrange` or `read.ts`. But `place.ts` and `clear.ts`, which the live app uses, are faster now, so a merge does ship that change.
- `price.ts`: the faces of one slide, cropped by the app's own code. `arrange.ts`: `arrange(tpl, seq, shots)` starts from the person's own order; a move must take away a real fault and add none of any kind. `was`/`left` list the faults for 5b.
- Lead's decisions: only a person's own photos are arranged, never a design's samples; `group` is marked only in two-cities (her, them). The other design files are identical to main.
- `forCrop` (a guessed head for people seen from behind) is removed: on hold-my-hand and two-cities it was nearly the same, once feet were cut closer.

## Faults, all 14 designs, before -> after (cut / join / word)
| set | by eye | by the finder | slowest ms, cold |
|---|---|---|---|
| 1 | 8/12/2 -> 8/12/2 | same | 109 |
| 3 | 5/9/2 -> 3/5/2 | same | 232 |
| 8 | 0/5/0 -> 0/1/0 | same | 185 |
| 20 | 8/6/0 -> 6/1/0 | 4/5/0 -> 0/0/0 | 136 |
| dark | 0/2/2 -> 0/1/0 | same | 347 |
| group | 54/20/0 -> 51/11/0 | 3/7/0 -> 0/0/0 | 158 |
| wide | 16/19/3 -> 14/8/2 | 6/11/1 -> 1/1/0 | 158 |
| upright | 0/8/2 -> 0/0/0 | 8/8/3 -> 2/0/0 | 266 |
| screenshots | 2/8/1 -> 0/3/0 | 2/6/1 -> 0/1/0 | 216 |
| same moment | 4/8/2 -> 0/1/0 | 4/9/1 -> 0/1/0 | 143 |

Worse by eye, faces the finder missed: wide set, didi-ki-shaadi cut 3 -> 4, two-days-udaipur cut 2 -> 3.

## Speed: slowest 5.55 s -> 0.35 s, one page, nothing else running
The time was in `harmOf` (place.ts), asked by `clearJoins` for every trial move. Now: the telling points first with an earlier stop, a sparse first look that sets a limit, and `placeOnce`, which remembers answers. `MOST` stays 30: 20 left more faults, 45 gained nothing. Not timed on a phone or at 6x slowdown.
Same results: 140 cases (14 designs x 10 sets, two orders each): boxes, part places and orders identical. 2,800 random `findPlace` cases also identical, run before `placeOnce` and a last small tidy of the loop.

## Checked
tsc -b, vite build, arrange tests 7 of 7, check.mjs. Strips of all 14 with own samples, and with those samples as files, pixel-identical to main. judge.mjs: same verdicts and measures as main for every file; two runs in parallel timed out loading the page and matched when run again.

## Picture sheet
Branch design/photo-reader, `photo-order-sheet/` (5 pictures and the script). Upright: some are wide samples cut to upright. The two designs with the biggest gain are shown, so it is not an average.
Better: wide, upright, mixed. Mixed result: group photos (still many cut faces, and in two-days-udaipur the chai print turns into a blurred repeat). About the same: 3 photos in dabba.

## 5b, done
- A repeat on a card (a photo wholly on a sheet smaller than the slide) turns grey, not blurred: `onCards` in parts.ts. Live change on a merge: two-days-udaipur slide 5, with 1 to 4 photos. No design changes with its own samples (worked out from the photo rule, not compared pixel by pixel).
- arrange.ts: new faults `blur` (no move may blur a spot that was sharp) and `next` (a photo large beside itself). `next` is 1.5: at 2 a face stayed on a join in the group set, and counted apart from look-alikes it blocked face moves. No set above got worse; screenshots got better.
- Photo beside itself with one of the two large, 14 designs added up, photos without faces: 3 photos 36 -> 19, 4: 22 -> 8, 5: 15 -> 3, 6: 8 -> 1, from 8: 0.
- rank.ts: `forAny` (from photos), `rankOne`, `inOrder`, `rank`. Middle slides go, the last first, until no photo is large twice. A design is left out when that is not enough, or when it would use under half the photos. 1 photo: no design today holds it, so the list is empty.
- `about` in the JSON files. **None is `any`**: all 14 name a person, place, trade or day. December (not marked) is nearest, but says "Goa finally" and "Papa turned 60". `forAny` gives an empty list until there are such designs.
- Order: face faults, then repeats and poor photos in big spots, then look-alikes, photos used, colour against the paper. Fewer slides mean fewer chances of a fault, so with few photos short designs win.

## Review fixes and worker, done
- Review findings a to e fixed, 4 new tests. A dragged photo is judged at its own place and never moves. Old `findPlace` against new and `placeOnce`: 3,600 random cases, 0 differences.
- `choose.ts`: `chooseDesigns(photos, designs?, few?)` gives `list`, `next()`, `cancel()`. Ranking runs in `choose.worker.ts`; the page does it when the worker cannot start (one design at a time, so it can stutter). Two tiny canvases a photo stay on the page.
- `rankSteps`: all designs judged in the own order, then the best 8 arranged. The rest keep the own order, also when `next()` reaches them.
- Set 3 regression fixed: `priceSlide` copied a photo's `info` once for each spot, but `repeats()` knows a repeat by that object, so blurred repeats were judged as sharp. Back to 3/5/2, engine count and picture agree again; a test guards it.

## How many to arrange (`qa/design-engine/best.mjs`; ten sets above, 30 random draws of 3 to 20 photos)
Another first design than all arranged: best 4 in 1 set and 15 draws, 6: 1 and 9, 8: 1 and 3, 10: 0 and 1, 12: 0 and 0.
The first design never had a fault in either case; the gap is colour against the paper (0.01 to 0.24 of 1) or some photos left out (up to 31%).
8 costs hardly more than 4. 10 gives the same first design in all ten sets, for about 0.13 s more at full speed.

## Timing (`node qa/design-engine/choose.mjs`), 7 photos, faces in 7 of 7
The old "0 of 10 faces" was the script: it wrote the text before the finder had run. The finder worked.
The 6x slowdown reaches the page, not the workers. Page at 6x, workers at full speed, cold: opening 0.6 s, reading + faces 1.7 to 1.8 s, ranking 14: best 4 0.60 s, 8 0.61, 10 0.72, all 0.76. Longest the page stood still 182 ms (10 photos).
Phone, ESTIMATE (worker x4 to x6): ranking best 8 2.5 to 3.7 s, target 1 s MISSED (best 4 misses too). Reading: the finder is a worker too, about 1.2 s at full speed with its start, so 5 to 7 s; `readPhoto` stops waiting at 3 s, so a photo may be judged without faces.

## Against main, own samples
Strips of 14 designs in English, Hindi and with the faces photos: 42 of 42 pixel-identical. judge.mjs: same output for all 15 files (two-cities once timed out under load, same when run again).

## Left
1. Ranking speed: judging the own order of 14 designs alone takes half the time. Finder time on a real phone.
2. Code review of this part. Date, light and look-alike limits on real files. All ten sets were run again after the fix: every count is the one in the table above.
