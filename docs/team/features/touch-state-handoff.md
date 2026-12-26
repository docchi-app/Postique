# Touch state (builder A3): handoff
Branch `fix/touch-state`. Spec: touch-text-fixes.md (A1 to A3). **Built and gated on this branch.** The joined branch `fix/touch-text-join` (lead) has all but `5dff2e7` (check only) and changes LiveCanvas and touch-mix further: results below are NOT for the joined code. Delete this file when A is done.

## Built (LiveCanvas, WordBox, WordTools; Editor.tsx NOT changed)
- `useAbandon` (WordBox.tsx): a new first finger anywhere, window blur, app hidden and unmount end what is open (picture, word handles, sliders).
- LiveCanvas `finish()`: cancels every open gesture, refs cleared first; also on a lost capture. Safe captures; `end` in `finally`; a second finger no longer takes over a busy first one; a swipe belongs to one finger.
- An abandoned swipe puts the camera back on its slide. Before, the next swipe started part-way and added both drags.

## Proven
- Swipe after a lost end: it started 0.33 slide off; a slow 60 px swipe (under a quarter slide) then turned the slide, sheet open or closed. Fixed. Check: "lost swipe then a short swipe", red on main (1->2).
- Red on main (55f102a), 360, `PARTS=owner,cap,ends`: 38/61. Owner's steps with every lift heard PASS on main (single post and carousel); they fail only with the first lift lost (turn stays dead for rounds 2 to 4). Also red: turn/word/pinch/size with a lost end, app hidden or blur; lost swipe; `cap` shows as page errors "NotFoundError: gone" (its own 4 lines are ok).
- Branch, final code: 360 default set 5/5 runs 73/73 (361 to 365 s); 412 once 73/73 (390 s). `mix` STEPS=300: 4/4 seeds at 360 (480 s) and at 412 (512 s).

## Findings in the check (both fixed, no assertion dropped)
- The saved draft survived from one job to the next: words left large at the frame's edge cannot go further, so "a finished gesture changed nothing". Now storage is cleared per job.
- A turn was measured from the part-turned preview a lost drag leaves until the next finger. That finger puts it back (A3), so 0 -> 5 failed one 300 step run, and the put-back alone could count as a turn. Now measured from the finger down.

## Older checks (dev or built app, this branch)
25 of 35 parts pass: word-turn, word-size, word-drag, word-slides undo/ten/locked, back, undo, photo-pan layout/misc. 10 fail with the same FAIL lines on main: word-slides hands at 360 and 412; photo-pan sheet, strip, outputs, follow, join, hold, perf, limits. `tsc -b` and `npm run build` pass.

## Not proven
The cause on the owner's phone. A real phone, a real app switch, the Android app, Hindi turns. `drag.move` throwing (no input found; covered by `finally`, no test).
One width takes 6 to 6.5 min here (owner,cap,ends,draft about 200 s, mix 100 about 170 s): at or just over the 6 min aim.
