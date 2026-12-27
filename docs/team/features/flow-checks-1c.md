# Flow checks, group 1, finishing round (branch `qa/flow-1c`)

Branch starts at `qa/flow-1` with `feat/save-and-first` (2aa8d3b) merged in. Dev servers: branch 5460, `origin/main` 5461.
OLD = main does the same. NEW = only this branch.

## App changes
- **Failed share message** (NEW, app only). From the preview's "Share" the result has no Download button, but the message said "try Download".
  Now "Couldn't share — try again" (Hindi with it). On the website (branch and main) a failing share downloads the files, so the message never shows there.
  On main the result has a Download button, so main's message was right.
- **Try again after a failed save** (OLD, website). A save that stopped after some files downloaded them a second time (main's second Download tap does the same, read in the code).
  Now only the rest is downloaded. A download that throws is made up by the test; browsers rarely do it.

## Results
| script | result | old / new | reason |
|---|---|---|---|
| nativesave (app build), share after "Something broke" | new toast check and "Share is there" pass | NEW fault, fixed | see above |
| nativesave, "discard prompt after a failed share" | red | OLD | main's own copy fails it too (and its failed-save and cancelled-share discard checks) |
| save-now (360) | 70/70 | - | taps now go past the example-words reminder (`anyway`); new parts `oneslide`, `failsave` |
| cancel-slides, STUB=1 REPS=0 | 27/27 | - | |
| cancel-slides, STUB=1 whole (REPS=8) | 42 of 43; timing checks seen pass | not known | red: "video 500 ms: the save after a cancel gives the same files": the 6th picture differed by 16 bytes, and so did the video. Not reproduced in 4 more goes at 500 ms; main's copy (REPS=0, one go) 15/15. Intermittent, worth watching |
| first-save `names` | 4/4 | - | |
| creator-b0 | crashes: `versionOf`, reading 'id' of undefined (`src/drafts/codec.ts:41`) | OLD | same error on main |
| exporttime (3 runs each) | slides: main 1858 ms, branch 2201 ms (+18.5%); video: main 13179, branch 13597 (+3.2%) | - | branch is timed from "Save to phone" (includes the sheet opening), main from "Make"; cause of the slides gap not checked |
| exporttime, slide count | 6 files, script expects 5 | OLD | main gives 6 too; expectation left as it is |

`exporttime` takes `PORT` now (default 4178), counts real taps only, and uses the old taps when the sheet still has the choice screen.

## Not run here
- `nativesave` as a whole on this branch (only its failed-share case). A save that fails part way in the app: left to `qa/flow-1b`; no app code for it was changed.
