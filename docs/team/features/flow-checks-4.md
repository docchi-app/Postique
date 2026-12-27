# Checks for save at once, group 4: handoff (branch `qa/flow-4`, from `feat/save-and-first`)

## Job 1: the saved picture is the live one. PASS
`qa/save-same.mjs` (NEW=, OLD=; live = `origin/main` at 9a05957), W=360. Every file of every case: same names, same size,
0 decoded values differ, identical bytes. The same again for a draft the live code wrote and the new code opened.
No app fault found here. Words were the templates' own (none typed). Videos are not compared.

| Case | Template | Pictures | Size | First file, bytes (old = new) |
|---|---|---|---|---|
| single, mark on | split (3 photos) | 1 | 2160x3840 | 1834203 |
| single, mark off | split | 1 | 2160x3840 | 1830087 |
| one photo | cover | 1 | 2160x3840 | 2149251 |
| carousel | w3-threelights | 4 | 2160x2700 | 849122 |
| design carousel | d-dabba | 8 | 2160x2700 | 1428463 |
| design carousel, mark off | d-her-hands-b | 6 | 2160x2700 | 1071747 |
| design carousel, one photo | d-just-one-photo | 2 | 2160x2700 | 1508095 |

## Job 2
| Script (qa/) | Taps | Before (old taps, new code) | After | Old red (live code) | New red |
|---|---|---|---|---|---|
| word-drag | changed | TimeoutError at the old sheet | 80/86 | the same 6 ("photo picked again" and the two lines after it, at 360 and 412) | none |
| scroll-lock (`ONLY=editor`) | no change | 8/9 | 8/9 | 9/9 | 1, below |
| swp-gone | changed | not run | 11/11 | not run | none |
| swp-late (`export,exportSwap,exportDelete`) | changed: preview's Share | not run | 6/6 | not run | none |
| swp-review-swap (app build) | changed | not run | runs; prints only, no pass/fail | not run | not judged |
| word-size | none needed (no save taps) | not run | 18/18 | not run | none |
| design-engine/ground-editor | none needed (no save taps) | not run | 19/19 | not run | none |
| design-engine/joins | none needed (never opens the app) | not run | "9 problems" | "9 problems" | none |
| design-engine/editor | none needed (no save taps) | not run | not finished: 0 FAIL when the 900 s limit stopped it | not run | none seen |
| design-engine/words | none needed (no save taps) | not run | not finished: 0 FAIL lines at the 420 s limit | not run | none seen |
| design-engine singles | none needed (renderer, no save taps) | not run | | | |

## The one new red line
`qa/scroll-lock.mjs:208`, "Back to Home puts the page at 2814 again": new code lands at 2956 (+142 px), twice in two runs.
Steps: Home scrolled down, open a card, add 4 photos, open words / preview / Save, Back. Likely cause: commit ad4f086 on
the feature branch (Home keeps the drafts row's space while the list is read), so the offset grows by the new row and the
same cards stay in view. Not confirmed on screen. Neither the app nor the check was changed: the lead decides.

## swp-review-swap
Now presses "Save to phone" in the preview, then the other draft's reminder is tapped. It printed
`A is draft, B is draft, editor 1`. Not compared with the live code.

## Not tested
W=412 for job 1, swp-* and scroll-lock. The other parts of swp-late, scroll-lock's `ask` part (app build). Video files.
The app's gallery save against the live code (job 1 is the browser download).

## Lead's answer on scroll-lock.mjs:208 (27 Dec): OLD, depends on the machine's speed
Built sites, first draft made, then Back. At normal speed live and new both land at 2814 and the tapped card sits 142 px lower than before
(check green, 9/9 on both). With the CPU 3x or 6x slower live and new both land at 2956 and the card is exactly where it was (check red).
So the red line is the better result for the person. The check should ask "is the tapped card where it was?", and Home should do that at
every speed: on the open list, for later.

## Finished later by the lead (28 Dec, 2aa8d3b7)
- design-engine/words: all ok (six designs, English and Hindi). Needs `URL=http://localhost:<port>/` with the slash at the end.
- design-engine/editor: 498 ok, 3 FAIL, all ground-photo "undo" lines. Not from this branch: live (a96d06dc) shows the same 3, and the design alone on this branch is 11/11. It depends on the moment.
