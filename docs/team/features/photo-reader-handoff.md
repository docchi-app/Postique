# Photo reader (5a) and choosing a design (5b): handoff. done; first post about 3 to 4 s on a phone when warmed up (estimate)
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
- `rankSteps`: all designs judged in the own order, then the best 10 arranged. The rest keep the own order, also when `next()` reaches them.
- Set 3 regression fixed: `priceSlide` copied a photo's `info` once for each spot, but `repeats()` knows a repeat by that object, so blurred repeats were judged as sharp. Back to 3/5/2, engine count and picture agree again; a test guards it.

## How many to arrange (`qa/design-engine/best.mjs`; ten sets above, 30 random draws of 3 to 20 photos)
Another first design than all arranged: best 4 in 1 set and 15 draws, 6: 1 and 9, 8: 1 and 3, 10: 0 and 1, 12: 0 and 0.
The first design never had a fault in either case; the gap is colour against the paper (0.01 to 0.24 of 1) or some photos left out (up to 31%).
8 costs hardly more than 4. 10 gives the same first design in all ten sets, for about 0.13 s more at full speed.

## Time to the first post
**Where it went** (`node qa/design-engine/choose-parts.mjs`, 7 photos, full speed, one after the other, ms)
| part | ms |
|---|---|
| finder: start, runtime, model, first run | 710 to 750 |
| finder, a photo (14 looks each) | about 155, so 1,090 for 7 |
| opening 7 photos | 130 to 150 |
| the page's own part of reading, 7 photos | 50 to 70 |
| ranking worker, start and modules (dev server; a built one was not timed) | 175 to 200 |
| compiling 14 designs | 7 |
| pricing in the own order, 14 designs | 750 to 920 (2 to 270 a design) |
| arranging, 14 designs | 390 to 420 (0 to 160 a design); for this set none of the best 8 needed it |

**Now, picker closed -> first post** (`choose.mjs`, workers at full speed, ms). Phone: ESTIMATE, the first column x4 to x6.
| | page 1x | page 6x | phone, estimate |
|---|---|---|---|
| not prepared | 2,460 | 2,710 | 10 to 15 s without the 3 s limit; with it, photos judged without faces |
| 1 s in the picker | 1,250 | 1,520 | 5 to 7.5 s |
| 4 s in the picker | 650 | 1,550 to 1,910 | 2.6 to 3.9 s |

Before (page 6x, cold): opening 0.6 s + reading 1.7 to 1.8 + ranking 0.61 = about 2.9 s. All ranked is about 0.5 to 1 s after the first post.
- `prepare()` (choose.ts): for the tap that opens the picker. Under 0.1 ms in the tap; safe twice; starts the ranking worker and the finder(s), run once on a blank. Both go after 2 minutes without a photo. Not on Data Saver or a slow line, and not where the browser has its own finder. **The screen must call it**, and pass `readAhead` to `loadFiles(files, side, n, opened)`.
- Two finders after `prepare()` with 4 cores and 4 GB or more: same finder, same faces, more memory (not measured). If the second fails, the first is asked. The live app never starts a second one.
- `first` and `next()` give the first design as soon as it is known; `list` starts with it. Rule (`rankSteps`): designs in the order of photos shown, then colour; the first one with no fault, once designs passed over that show more photos have been arranged. With only dark or blurred photos, those on the cover or large do not count.
- Against all arranged: another first design in 1 of 10 sets (upright) and 19 of 30 draws. More faults: 0 and 0. Fewer photos shown: 0 and 0. The gap is only colour against the paper (up to about 0.3 of 1).
- Time until the first design at full speed, by set: 0 to 280 ms, but dark 720 and upright 940; draws 5 to 370. On a phone upright could take 4 to 6 s for this part alone (ESTIMATE).
- BEST is 10. Nobody waits for it unless no design is free of faults.

**Faces at the 3 s limit** (run with a finder made slow): before, photos were judged as having no faces, nothing said so, and a late answer moved the crop on screen. Now: an answer that comes before the first post is given counts, and the ranking begins again (tested: 1 restart, 7 of 7 faces). When it is given, open answers are dropped as a save does (`refine = 'late'`), and `took.late` says how many photos were judged without faces (900 ms late a photo: 1 of 7; 5,000: 7 of 7). Nothing moved afterwards. The screen does not say it yet.

## Against main, own samples
Strips of 14 designs in English, Hindi and with the faces photos: 42 of 42 pixel-identical. judge.mjs: same output for all 15 files (two-cities once timed out under load, same when run again).

Again after the first-post work: old.mjs 126 rows (42 of them the 14 designs), 0 differ. The ten sets equal the table above. check.mjs, tsc -b, vite build, arrange tests 16 of 16. judge.mjs and the faces-photo strips were not run again; no drawing code changed.

## After the second review (test: `node qa/design-engine/choose-faults.mjs`, 11 cases, about 45 s)
- Silent worker: no word for 10 s of running page -> one fresh worker, then `first`, `list`, `next()` are refused; the screen shows "try again". A run belongs to its worker and starts another if that one is gone.
- `lost`: photos left out (numbers into those given; null allowed). `few`: under 2 usable, `first` null, `list` empty. Both known once `first` is answered.
- `took.late` counts every photo judged without faces, whatever the reason.
- **What the screen does with a photo without faces** (`took.late` above 0): show the post, say quietly that some faces were not checked, and offer "check again" = `chooseDesigns` with the same photos. The finder is asked again on a copy; the photo changes only when the new `first` is given. Store the draft after that: `onFaces` does not report it. `next()` does not ask again. A save does not either, and a reopened draft asks once, as in the live app now.
- focus.ts (live file): a warm start that fails before any photo no longer switches the finder off. Without `prepare()` nothing changes.
- Not checked: a real phone; the 6x test delays the worker's messages, it does not slow the worker.

## Left
1. A real phone: nothing here is timed on one. The finder is the biggest cost left. Giving it plain pixels instead of a bitmap found the same faces in 24 of 24 photos and saved 0 to 15% here; it may matter more or less on a phone.
2. Code review of this part. Wiring. Date, light and look-alike limits on real files.
