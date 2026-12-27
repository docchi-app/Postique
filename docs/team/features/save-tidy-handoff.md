# Save tidy: handoff (branch `fix/save-tidy`, from `feat/save-and-first` ffee0254)

## Changed
1. Reminder: a lone fourth word is written out; "and N more" is only for 2 or more. The rule is `written()` in `src/engine/examples.ts`
   (in `ExampleWords.tsx` it could not be loaded by the unit test). One new test in `qa/example-words.test.mjs`.
2. A failed share is a line in the Save sheet (`role="alert"`), same words; a toast only when the sheet has gone. The line and Share are
   scrolled into view once the loader is gone (also for a slow failed save). "Download" is not renamed "Try again" by a failed share.
3. Checks: `nativesave.mjs`: the failed-share toast expectation now reads the sheet's line, plus "no toast"; new checks at 360x640 and
   412x915 (preview share, slow share, after a good save, after a failed save, second press); the fake bridge got `shareDelay`.
   The new in-view check allows under 1 px (the sheet scrolls in whole pixels: Share ends 0.42 px past 640).
   `example-words.mjs`: `closeSave` waits for "Done" before tapping ✕. No expectation changed.

## Results
| check | result |
|---|---|
| nativesave, whole | 75 ok, 4 FAIL: the four "discard prompt" lines |
| origin/main (69b137a), its own nativesave | 28 ok, the same 4 FAIL |
| save-now, W=360 / W=412 | 70/70 and 70/70 (the flaky "switch" line was green) |
| example-words, W=360 / W=412 | 86/86 and 86/86 |
| example-words.test.mjs; `tsc -b --noEmit` | 12/12; ok |

`example-words.mjs` before the helper fix: `gate` and `never` timed out at both widths, and the same two on ffee0254 without my changes
(run at 360). So the checks after the timeout in those parts had not run on the joined branch.

## Seen, not changed
- While files are being written the Save sheet's ✕ is shown but does nothing (Cancel works). The website is new in this: main sets the
  busy state for a save only in the app.
- Silent copy (`silentCopy()`): its three toasts are at the usual bottom place, so by reading the code they can lie over the sheet's
  buttons. The failed-save way does not fit as it is: the line's button would read "Try again" and save the pictures, and "done" is not a
  failure. It needs its own line (about 8 lines), or the top placement `someSaved` already uses (one argument per call). Not run.

## Not tested
A phone or emulator (share was failed by the fake Android bridge; the website's share never answers 'failed'), Hindi for the new line,
a screen reader, the silent copy. No app-saves run (no change to drawing or saved files).
