# Carousel fixes: handoff 1 (branch feat/carousel-fixes)
Sheet: `fixes-1.jpg`, pairs before / after, both with the corrected plain photos. Rows: just-one-photo (plain, 7 photos), new-keys (own, plain, 5 photos), two-cities (plain, 5 photos), hold-my-hand, one-long-sentence (plain).

## Shared causes
1. **The test photos, not the designs.** The plain recipe cut a wide photo out of the middle of a tall sample, so heads were gone before a design saw them. `show.ts` and `draw.mjs` now keep the top. `OLD=1` gives the old recipe in draw.mjs, `sources.mjs` shows the photos.
2. **Engine: a pulled-back neighbour.** After slides are removed, a neighbour's crossing photo is drawn pulled back, but face placing still took it as covering this slide and pushed heads out. Fixed in `nearOf` (clear.ts); three call sites, two of them in compile.ts.

## Done
| design | result |
|---|---|
| hold-my-hand | no design change: the lost heads were cause 1 |
| two-cities | end keeps both heads at 3 slides (cause 2). Still needs 5 photos: frozen |
| new-keys | `fy` 0.6 on the six room photos: table and floor, not ceiling |
| just-one-photo | slide 4 photo 18 taller. Slide 2 stays: a taller one cuts a face in its own sample. An upright group photo still shows mainly one face there; neighbours halved on slides 1 and 4 are cut in the test photo itself |

## Saved drafts that change
- new-keys: room photos with no found face, not placed by hand, move down. A person in one whose face is not found could lose the head.
- just-one-photo: slide 4 photo is a little larger.
- Any d-* design with slides added or removed, where a neighbour is pulled back: a face photo can move to keep the face whole.

## Checks
check, tsc, build, joins, drag pass; saved --quick passed before just-one-photo slide 2 was put back (not run again). judge: just-one-photo ok; new-keys and two-cities fail for lookalike, two-cities by the same lines as on main; compared line by line, no new faults. one-long-sentence and hold-my-hand were not judged (files unchanged).

## Left
- one-long-sentence: at 6 photos "ours." still lies on the photo of the slide before. That photo is `full`, which is never pulled back; try `frame: thin` on slide 2 (look at every count). Plain crops on slides 1 and 2: the woman is mostly outside the test photo.
- Not started: window-seat, w5-over, w5-white-room, w5-magazine, w3-threelights, w1-festive, w1-beforeafter. Only looked at. The w5 plain photos came from the old recipe: draw again first. The w5, w3 and w1 ones are code (src/templates/wave5, wave3, wave1), not JSON.
- The other d-* designs were not looked at after cause 2; only joins and drag ran over them.

How: `mkdir -p /tmp/audit/strips /tmp/audit/big; node docs/team/research/carousel-audit/draw.mjs id,id`, at most two at once. For "before", a worktree of main with its own `npm ci`: sharing node_modules made the page time out.
