# Photo reader (5a) and choosing a design (5b): handoff. 5b steps 1 to 3 done, worker and timing not started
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

## Left
1. Worker. Ranking needs no page: it runs in Node in the tests, `el` is only used to tell photos apart. `read.ts` makes a canvas with `document`, so reading stays on the page or moves to OffscreenCanvas. `rankOne` for one design at a time is the place to stop or pause.
2. Timing at 6x. Expect ranking to miss 1 s for 60 designs: the slowest single design took 0.35 s here at full speed, before 5b.
3. Code review of 5a and 5b. Date, light and look-alike limits on real files. Nobody has looked at pictures of the 5b changes; judge.mjs not run.
Run: `node qa/design-engine/arrange-sets.mjs`, about 30 s; `node --test qa/design-engine/arrange.test.mjs`, 11 tests.
