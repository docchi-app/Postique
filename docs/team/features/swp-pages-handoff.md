# Handoff: pages chosen to suit the photos (feat/swp-pages, slice S1b)
Spec: `start-with-photos-logic.md` section 11. **Built, with feat/swp-engine merged in.** Nothing in the live app calls it yet.

## How it works
- `pages.ts`: `pageSets(tpl, m)` gives the allowed sets of middle slides, likeliest first. `pickPages` judges the first 3 (`LOOK`), stops at one without a fault, else arranges the best 2 in full (`FULL`).
- `rank.ts`: `rankOne` calls `pickPages`; `seqFor` is the likeliest set; `rankSteps` keeps judged sets between its steps. A design's pages can change between judging and arranging; the result carries its own `seq`. choose.ts and choose.worker.ts are untouched.
- A single post is `tpl.seq.max === 1`. There is no `design.single`.
- `needs` on a middle slide (1 = the first after the cover): this page makes no sense without those. New here: two-days-udaipur 2 to 5 need 1. Without page 1 the cover's second print meets the next slide, the whole cover moves left and its words are cut off.

## Neutral designs that fit (before -> now)
3 photos: 4 -> 5 (window-seat is new). 4: 7 -> 8 (two-cities is new). 5: 8 -> 8.
Out at 3: two-days-udaipur (see above), just-one-photo (7 spots, the limit is 6), two-cities (4 large spots). december needs 6 photos.

## Time to the first design (best.mjs, 40 sets of photos, ms, before -> now)
Sum 4599 -> 2816, median 38 -> 28, slowest 1321 -> 398. **Single sets can still be more than 20 % slower**: "3" 22 -> 157, draw 4 83 -> 224, draw 18 74 -> 237. Times vary from run to run.
Judging 16 sets instead of 3: no fewer faults in the first design, more photos left out, more time.

## Faces across a join (question from S1)
Not the 30-slide limit. Whole designs, by the finder, with a limit of 30, 60 and 400: 5 joins (8 photos) and 6 (upright) each time. The limit stays 30. With the pages `seqFor` gives, both sets have 0.

## Tests
- P4 also runs through the worker, with 4 and 9 photos. P2 compares only the sets that are looked at.
- Real single posts are used for 1 and 2 photos. In 240 invented pairs no carousel beat all of them, so "a carousel for 2 photos" is tested with stand-ins only.
- `best.mjs` crashed when fewer than k designs fit; fixed.

## Pictures, looked at (branch design/swp-pages, `qa/shots/swp-pages/`; above the old pages, below the new)
- Good: her-hands and one-long-sentence (the words read right with 3 and 4), window-seat 4, two-cities 4, hold-my-hand.
- Weak: sea-line 3 (a tiny print on a near-empty slide), window-seat 3 (a dark strip beside the photo, one face fault left), two-days-udaipur 4 and just-one-photo 4 (as before, faults left), one-long-sentence 3 (one slide of words only).
- English only, one set of photos for each number. Not looked at: Hindi pictures, a real phone.
- `old.mjs` needs the other tree as an argument; without it, it compares nothing and still says 0 differ.

## feat/swp-fit: needs marks for few photos
- sea-line pages 1 and 2 need each other; window-seat 3 needs 4, and 5 needs 4 (so 3 photos get "no idea why"; drop that second mark to let the engine use "almost" when a face would be cut); one-long-sentence 2 needs 1 and 3 (3 photos: a photo on every slide).
- Full designs unchanged (old.mjs against feat/swp: 126 rows, 0 differ). Tests, tsc, build, check.mjs, choose-faults pass (choose-faults was run before the last window-seat mark).
- Pictures: branch design/swp-fit, `qa/shots/swp-fit/{3,4}-photos.jpg` (`fit-shots.mjs`); no Indian faces.
- Still weak: window-seat 3 (chin cut in the wide strip, much black), hold-my-hand (tiny prints), just-one-photo 4 and two-days-udaipur 4 (repeats).
