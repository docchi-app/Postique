# Save sheet leftovers (branch fix/sheet-small, from 03e38d4)

## Changed (one commit each)
1. `1d7c6d1` A failed video leaves the pictures already made, with Share/Download and the failure line; retry works.
2. `4bae8e0` The example-words reminder ignores taps for 400 ms. Keyboard, screen reader and script clicks (click count 0) are not held back. `qa/anyway.mjs` waits 450 ms. `smoke.sh` `save_anyway()` uses a script click, so it is unchanged (not run on an emulator).
3. `b4ed659` The silent copy's messages show at the top.
4. `b51d4ca` Cancel during the song check stops the video.
5. `6650beb` ✕ does what Cancel does while files are being written.
6. `07376ab` A thumbnail tap (tray and "All photos" grid) turns the strip to the photo's slide. Fixed-page carousels do not list slots per slide, so new `src/ui/photoSlides.ts` draws the strip small, off screen.

Each job's check failed before its fix and passes after. Jobs 3-6 were built by a helper; the lead-side builder read only its `ExportSheet.tsx` diff and `photoSlides.ts`, not the `Editor.tsx` diff or the new checks.

## Results (runs of jobs 3-6 and the finals: the helper's report)
| Check | Result |
|---|---|
| tsc, build, build:native | pass |
| save-now (W=360) | 112/112 |
| example-words (W=360) | 96/96 |
| small-editor groups except tips, x, panel, height, endwords (360, 412) | all pass |
| small-editor tips, x, panel, height (360, 412), template page off | all pass |
| small-editor endwords (360, 412), template page off | crashes: no card `d-two-days-udaipur`; same on 03e38d4 at 360 |
| nativesave, template page off | 75 ok, 4 fail (the known "discard prompt" lines) |

"Template page off" = `postique.dev.page='0'`, set by a wrapper outside the repo. With it on, small-editor stops at `tips` (also on 03e38d4), and nativesave times out on its first card (not tried on 03e38d4). Both scripts need updating for D-133.

## Where ✕ and Cancel still differ (left as is; read in code, not tested) - needs a decision
- App, preparing a share: no Cancel offered; ✕ does nothing.
- Making (and the loader's short hold): Cancel shows, ✕ is hidden.
- Silent copy: has its own Cancel; ✕ closes the sheet and the copy seems to carry on.
- "Needs internet" question: its Cancel dismisses the question; ✕ closes the sheet.

## Seen, not changed
- A second tap on the reminder's scrim (outside its sheet) still closes it; only the buttons are held back.
- Job 6: a sliver over a seam (under 1/4 of the photo's or slide's width) does not count as "on the slide". Check this judgement (Three lights slide 4 shows ~10% of photo 2; tapping it there goes to slide 3).

## Not tested
- A real phone, the Android app, the emulator smoke test.
- Job 5: a ✕ tap while "cancelling". Job 6 on fixed pages: Three lights only.
- save-now and example-words at W=412.
