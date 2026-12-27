# Flow checks, group 1: the save that starts by itself (handoff)

Branch `qa/flow-1` (from `feat/save-and-first`). Only taps changed; src/ untouched. Dev server at 360 unless noted.
No red line was run against `origin/main`, so none is marked old or new.

| script | before | after | old red | new red / unexplained |
|---|---|---|---|---|
| slowcancel | taps the old sheet | all green | - | - |
| cancel-slides (STUB=1, REPS=8) | taps the old sheet | 30 ok, 0 FAIL, then my helper timed out; helper fixed, NOT re-run | ? | 11 cancel-then-save checks not reached. `REPS=0` runs just those |
| first-save (`preview`, `words`) | taps the old sheet | no FAIL | - | - |
| first-save (`names`) | no sheet taps | NOT finished (stopped by me, very slow) | ? | ? |
| first-user-a | `.kind-sub` count | exit 0 | - | - |
| font-wait | taps the old sheet | exit 0 | - | - |
| font-late `creator`, `draft` | taps the old sheet | green | - | - |
| font-late `still` | taps the old sheet | 1 FAIL | ? | "it was asked for while the stylesheet was still out". May be my tap order: run on main first |
| late-faces | taps the old sheet | exit 0 | - | - |
| nativesave (`build:native`, preview 4175) | taps the old sheet, old toast words | part 1 passes; part 2 times out waiting for `.sheet .row` | ? | not explained: is it the script (too few files for `saveFailOnce: 3`, timing) or the app? Parts 2 onward NOT verified |
| design-engine/app-saves | taps the old sheet | still running at handoff | ? | FAIL lines on `d-december-kept` slides 1-3 (screen against file), not checked old or new |
| creator-b0 (no sheet taps) | unchanged | NOT finished | ? | ? |
| exporttime | taps the old sheet | NOT changed, NOT run | | needs main and branch builds; main has the old sheet, the branch the new one |

## Checks replaced by the same question about the new sheet
- cancel-slides: "back at the start" is the one-button sheet (slides) or the result with the slides (video). Each cancel check now runs for both makes.
- nativesave: "buttons give way to the bar" = no Done / main button while saving. Share parts use the preview's "Share" (Save has already saved, so a
  discard prompt could not appear there). "Saved to gallery" is "Saved to your gallery".
- first-user-a: the slide count comes from the result pictures and must equal 7 minus the pages left out (was skipped when no count was shown).
- app-saves: the "says save or make" check reads the preview button.
- first-save: keeps the old taps for a `BASE=` build that still has the old sheet.

## Android (not run: no emulator)
- `smoke.sh`: the example-words reminder stops the tap before `[postique] screen save`; it now presses "Save anyway" over the DevTools socket
  (`cdp.mjs`, port 9222). Syntax checked only. The self-starting save does not affect it: no photos are added.
- `save.sh`, `transcode.sh`: they use `__pqTest` hooks and no sheet taps; unchanged.

## Possible app fault (read in the code, not reproduced)
From the preview's "Share" the result has only a Share button (`src/ui/ExportSheet.tsx`, `mode === 'save' && pending.length > 0`), but a failed share
says "Couldn't share — try Download". There is no Download button there.

## Not done
- save-now.mjs gaps (a) one-slide carousel wording and (b) save fails then "Try again": not added.
