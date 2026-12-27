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
