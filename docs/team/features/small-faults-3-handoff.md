# Small faults, round 3: handoff

Branch `fix/small-faults-3`, from main at cc10f83.

| # | Reproduced | Cause, repair, check |
|---|---|---|
| 1 | Yes, but only when the editor is never left (reload, app ended). Leaving it was already right. | The copy was removed only when the editor unmounted. Each used copy is now noted in localStorage (`postique.twins`), and the next start runs the same `dropTwin` comparison (`useAgain.ts`). Check: `small-editor.mjs twice`, "after Undo and a restart". |
| 2 | Yes | The line faded at once, so the card under it took the second tap. A clear cover holds its place for 400 ms, not for keyboard presses (`undoToast.ts`). Check: `drafts-back.mjs`, part 10. |
| 3 | No | Main already guards it (3ed93fc), check `small-editor.mjs tips` passes. A sweep of `placeSpare` over every seq design and length (568 cases, script not committed) found none leaving the photo spare. Nothing changed. |
| 4 | Yes | The title is drawn letter by letter; its word space (20 units) is wider than the 6-unit margin. `wordAt` now also counts spaces between neighbours in a row, up to two letter heights, only where no words answer. Check: `small-editor.mjs gap`. |
| 5 | No | Main already repairs it (6650beb), `save-now.mjs xcancel` passes. Nothing changed. |
| 6 | No | Main already repairs it (b51d4ca), `save-now.mjs reelwait` passes. Nothing changed. |

## Checks run
- W=360 and W=412: `small-editor.mjs twice` 25/25, `gap` 2/2, `drafts-back.mjs` 29/30. W=360 only: `small-editor.mjs tips`, `save-now.mjs xcancel` and `reelwait`, all pass.
- `npm run build` and `npm run test:trending` pass. `qa/drafts.mjs` not run: nothing in `src/drafts` changed.
- The one failure, `drafts-back.mjs` "still one record, untouched" (the record's time changes on open and Back), happens on untouched main too (25/26 at W=360). Left as it is.

## Not checked
- A real phone or the Android app (ending the app was imitated by a page reload).
- Fault 1 with two tabs open: a second tab starting while the first is in the editor after Undo would remove the copy, so a later Redo there leaves only the new design (words and photos stay in it).
- Fault 4 by a real finger tap: the check calls `wordAt` in the page. Scripts other than Latin not tried.
- Fault 6: only the existing held-question check; no offline run with a person's own song.
