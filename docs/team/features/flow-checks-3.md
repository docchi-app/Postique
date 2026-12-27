# Old checks on the new save flow, group 3 (branch `qa/flow-3`, from `feat/save-and-first` 0321a9d)
Only `qa/` scripts and this file changed; no `src/` change. "Old" = also red on `origin/main` (9a05957), or fails before any save tap.
"Before" = the unchanged script against the branch build.

| script | before | after | old red lines | new red lines |
|---|---|---|---|---|
| back | 3 FAIL, then stops | all pass | none | none |
| drafts-back | 4 FAIL | 26/26 | 2 on main ("add + remove a slide"), green on the branch | none |
| drafts-export (`all`) | stops at the old download button (ac7) | 25/25 (AC7, AC6) | none | none |
| drafts-net | 17/19, never reaches a field | 18/19, every step runs | "AC9 static": licence links in `Settings.tsx` | none |
| hide-old-drafts (16 cases) | not run | 68 ok, 10 FAIL | 10 cases stop in the main-build phase, before any save tap: current main no longer offers them (`sb`: no "3 slides" layout) | none |
| hide-old-notify | not changed | 20/20 | none | none |
| hits, hits-detect, hits-mine | not changed | pass | none | none |
| home-tabs | not changed | 94/94 (URL = built site) | none | none |
| olddraft | stops at the old download button | 7/7 | none | none |
| r1f2-codec | not changed | crashes (`reading 'key'`) | same crash on main | none |
| audit-ui (a-d) | not run | same probe lines as main | "tool type" times out at all 4 sizes | none |

## What changed besides the taps (no check removed or loosened)
- back: the first export is by Share (saves nothing), so "edited and not saved: back asks" still means that. Each file is held back 3 s
  there, or the export ends before the second Back.
- drafts-back: Share where the old flow saved nothing; Save plus its download where it saved.
- drafts-export: the expected file count is the number of items in the result (was: the number on the Make button).
- drafts-net: opens "Album pages" (the first card has no text field). It and hide-old-drafts still tap Make when the build being
  compared is from before this flow; drop that once main has it.
- audit-ui: Share with the mocked share list dismissed, so nothing counts as saved and the soft-ask step still runs. The export
  shot is now the result sheet (the choice screen is gone).

## Seen, not fixed (visible change)
- In the app build (mocked phone, 390 wide) the "Saved to your gallery" toast lies over "Make a video too" and part of Done on the
  result sheet, against the `qa.md` rule that a toast never covers a sheet button. No check catches it. Not compared with main.

## Not tested
- hide-old-drafts: the carousel save taps never ran (all those cases stop earlier). It needs a `MAIN_URL` build old enough to offer them.
- drafts-export with `MAIN_URL` (control on main): main still has the old sheet, so run it after the merge. `THROTTLED_EXPORT` not run.
- Screen widths other than each script's own or 360.
