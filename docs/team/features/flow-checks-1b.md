# Flow checks 1b: the three unexplained reds (results)

Branch `qa/flow-1b` (from `qa/flow-1`). src/ changed only for job 1b (src/ui/ExportSheet.tsx). Compared with `origin/main` at a96d06d, using main's own copy of each script.

| script | result | old or new | reason |
|---|---|---|---|
| nativesave, halfway-failure part (timeout on `.sheet .row`) | green | new, fault in the CHECK | one photo now makes 2 files (empty pages are left out), so "the 3rd write fails" never happened. The part picks 8 photos (7 files) |
| nativesave, 4 "discard prompt" lines (failed save, refused permission, cancelled share, failed share) | FAIL | OLD | same 4 on main: the editor keeps the draft by itself, so leaving does not ask. Not changed |
| nativesave, all other parts | green | - | - |
| app-saves `d-december-kept` | 7 FAIL, 83 ok | OLD | same 7 lines with the same numbers on main. They are saved file against the design's own strip; screen against saved file is ok on both |
| app-saves, full run (42 designs) | 1183 ok, 24 FAIL | all OLD | 7 are d-december-kept (above). The other 17 rerun on both branches: the same 17 lines, strip numbers identical |
| font-late `still` | 4/4 green | not reproduced (main 1/1 green, same file hash) | neither app nor tap order: the check needs the save tapped within 8 s of page load; here it is tapped at 3.6-4.0 s. A loaded machine could miss that |

## Not covered by app-saves, on this branch and on main (old, not looked into)
These stop before their checks, so their saved files are NOT verified:
- `first save: locator.click` timeout: d-her-hands, d-one-long-sentence, d-one-long-sentence-b, d-since-1987, d-two-cities, d-two-cities-b
- `open: locator.click` timeout: d-sold-by-noon. d-right-here: "replace: no photo could be picked on slide 1" (stops at the replace step)
The rest of the 17: saved file against the design's own strip, d-hold-my-hand 4, d-new-keys 4, d-window-seat 1.

## A gallery write that fails (what a person sees)
"Couldn't save — try Share" as a line on the sheet (a toast too before job 1b), with "Share" and "Try again". Files already written are removed, and "Try again"
saves each file once. Checked in the browser with the fake Android bridge, not on a phone.

## Job 1b: no toast over the result sheet's buttons (done)
Before: the toast lay over Share / "Make a video too" (good save), Share / Try again (failed), Share / Download / video (cancelled), at 360 and 390.
- Good save: no toast; the title says it (`aria-live="polite"`). Failed save: no toast; the sheet's line says it (`role="alert"`).
- Both toasts stay for a sheet that has gone before the save ends (only the app itself can remove it then). Not covered by a check.
- Cancelled save: its words are nowhere on the sheet, so the toast stays, moved to the top.
- Added: a failed save scrolls "Try again" and its line into view (at 640 tall the button was below the fold).
- nativesave: new overlap checks at 360 and 390; checks that read a toast now read the title or the sheet's line. All green but the 4 old lines.
- `tsc -b --noEmit` ok. save-now: its taps now go past the example-words reminder (it could not finish before, with or without the src change);
  then 47 ok, 1 FAIL, "switch: the preview is still before the tap". FLAKY: that part alone failed 1 of 2 runs. It is before any sheet opens.
  Not compared with main.

## For the lead: wording fault, not fixed (new on this branch)
The "Couldn't share" toast also still lies over the sheet's buttons (not part of job 1b).
A failed share says "Couldn't share — try Download", but the sheet then has no Download button. Steps: Preview > "Share" > the share call fails.
Also after a save that worked, then "Share" fails. `src/ui/ExportSheet.tsx`: the Download button shows only while `mode === 'save' && pending.length > 0`.
Read in the code; nativesave shows the toast text. main's sheet has not been compared.
