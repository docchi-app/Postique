# Flow checks 1b: the three unexplained reds (results)

Branch `qa/flow-1b` (from `qa/flow-1`). src/ untouched. Compared with `origin/main` at a96d06d, using main's own copy of each script.

| script | result | old or new | reason |
|---|---|---|---|
| nativesave, halfway-failure part (timeout on `.sheet .row`) | green | new, fault in the CHECK | one photo now makes 2 files (empty pages are left out), so "the 3rd write fails" never happened. The part picks 8 photos (7 files) |
| nativesave, 4 "discard prompt" lines (failed save, refused permission, cancelled share, failed share) | FAIL | OLD | same 4 on main: the editor keeps the draft by itself, so leaving does not ask. Not changed |
| nativesave, all other parts | green | - | - |
| app-saves `d-december-kept` | 7 FAIL, 83 ok | OLD | same 7 lines with the same numbers on main. They are saved file against the design's own strip; screen against saved file is ok on both |
| app-saves, the other designs | running | ? | ? |
| font-late `still` | 4/4 green | not reproduced (main 1/1 green, same file hash) | neither app nor tap order: the check needs the save tapped within 8 s of page load; here it is tapped at 3.6-4.0 s. A loaded machine could miss that |

## A gallery write that fails (what a person sees)
"Couldn't save — try Share" as a toast and as a line on the sheet, with "Share" and "Try again". Files already written are removed, and "Try again"
saves each file once. Checked in the browser with the fake Android bridge, not on a phone.

## For the lead: wording fault, not fixed (new on this branch)
A failed share says "Couldn't share — try Download", but the sheet then has no Download button. Steps: Preview > "Share" > the share call fails.
Also after a save that worked, then "Share" fails. `src/ui/ExportSheet.tsx`: the Download button shows only while `mode === 'save' && pending.length > 0`.
Read in the code; nativesave shows the toast text. main's sheet has not been compared.
