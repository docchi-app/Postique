# Review of the smooth Home (fix/smooth-home, ba0a5851, against main 7fe126e1)
Verdict: **FIX FIRST**. The speed gain is real; two faults freeze cards. Scripts: `qa/smooth-review/`.

## Must fix
1. Two fingers on one card, lifted one by one (also a pinch): `isScrolling()` stays true until the next touch, so every card on screen stops and none takes over. See: `touches.mjs "two fingers"`, `touches.mjs pinch`.
   Cause: `src/ui/scrolling.ts` `onTouch`: the first lift removes both fingers' listeners from the shared target and returns, as a finger is still down; the last lift is not heard.
2. A photo that never loads keeps its card on the still picture: not taken over 9 to 14 s after opening; the `online` event freed it. One missing photo is enough. See: `photos.mjs never`. `LiveCanvas.tsx` `offer()`: `samplesLoaded(...) < ids.length` has no time limit. By the code, main plays with the stand-in (not run on main).
3. `qa/opening-ends.mjs` case "turned" (phone turned during the opening): red on the branch in 2 of 2 runs, green on main in 1 of 1. Cause not found.

## To look into
- App hidden while cards wait in line: 2 of 8 cards were not taken over 8 s after return (one run; the repeat was not read; not run on main).
- `qa/opening-start.mjs`: 5 red on the branch, 4 on main (one run each). "launch frame never says gone" showed only on the branch.
- By reading, not proven: `take()` in LiveCanvas leaves the line when `inView()` is false; a card just touching the screen edge may not be offered again. `edge.mjs` (6 cards) did not show it.

## Numbers (4x CPU, two runs each)
| | main | branch |
|---|---|---|
| Opening, long tasks ms | 4925, 4966 | 1171, 1167 |
| Home first way down, long tasks ms | 8386, 9201 | 366, 231 |
| same, frames over 100 ms | 23, 39 | 1, 0 |
| w5-album swipes, frames over 50 ms | 31, 32 | 5, 5 (all over 100, longest 333) |
| cards first painted while Home moves (one run) | 38 | 0 of 43 |
| canvas MB held after Home down and up / heap MB | 159 / 10 | 162 / 9 |

## Pixels at rest (reduced motion, clock 3x; Personal side, 47 cards)
Every rest picture identical to main: 42 of 47 at 390x844, 40 of 47 at 360x800. I looked at the five of 390 only: birthday and threelights differ faintly in the photo; her-hands-b, six-yards, udaipur-b show the same picture a little sideways, maybe caught at the end of a glide (not proven).
Picture against first canvas (360): mean difference at most 4.74 of 255, at most 1% of pixels far off. Numbers only.

## Existing checks on the branch
Green: trending 25, design-engine 59, posters, template-back 41, slow-photos, swp-open 16, swp-gone 11, swp-review-swap, drafts-back 30, save-now 121 (main 121), opening-draft (3 runs), opening.
- template-page: 57 of 58, then 29 of 29 at 412 alone. The red was the changed line (on 2: 1,2,3), with another suite running.
- drafts: 186 ok, 0 FAIL; which one is missing was not found (main's run not finished).
- home-tabs OFF,ON: 67 ok, 0 FAIL, but the script itself exits with an error; not looked into. feed-rest: 32.7% differ at 3 s (expected: cards play later), 0.06% at 7 s.
- The changed template-page line is honest: it matches the spec and is stricter than a cap. It costs up to two more slide bitmaps.

## Not checked
Frames during the 0.2 s fade; the contact sheets and the opening film by eye; Creator side; card-to-editor movement (page off); Hindi and back (script timed out); sheetKeep cap and repaint; empty slides in glides beyond one 26 s run (6 cards, none seen); fast swipes and Use/Back mid-swipe on the template page; 1 and 20 slide designs; canvases painted while template slides move; qa/back.mjs; home-tabs APP. No leak or change to drafts and exports seen in the diff, but that reading was not complete.
