# Review of "Start with your photos" (feat/swp at 65ccda1 against main at 4d6842f)
**Verdict: not ready.** Two must-fix proved; four should-fix, one of them (S4) without a cause. The review stopped at the context limit; see "Not tested".
Everything ran in desktop Chromium at 390x844. "Reproduced" = seen in a run. "Suspected" = read in the code only.

## Must-fix
**M1. Photos that are still opening land in the draft that was tapped. Reproduced; main does it too.**
Post A open, pick 3 photos, tap the reminder for post B while they open (each held up 5 s, as a stand-in for a slow phone).
B goes from 0 to 3 stored photos; A gets none of them. So A loses its new photos and B is changed without being asked.
Not new (main, through Home: the same 0 to 3), but the swap is the route this branch adds. "Replace" goes the same way (Editor.tsx `replaceOne`): suspected.
Where: App.tsx `set={(fn) => setDraft((d) => (d ? fn(d) : d))}`, called late by Editor.tsx `addMany` after `loadFiles`.
Smallest fix: `set` does nothing once its Editor is gone (compare the `shown` number it was made with). To save A's photos as well, the swap must wait for the loading.
Test: `node qa/swp-review-swap.mjs <app build url>`, line "late".

**M2. Storage full + reminder tap: the app hangs on the opening screen. Reproduced; new on this branch.**
10 unfinished drafts, open a template, type a word: the "pick a draft to delete" question comes up. Tap a reminder for another draft.
The opening screen covers the question, and the save waits for that question. After 7 s nothing had moved, and the code has no time limit.
Back then answers the covered question with "do not save", and "Discard your changes?" appears. On main the question stays free to answer.
Where: App.tsx `restore` (`if (!quiet || replaces) setRestoring`), `keep` (`await creating.current`); `.restore` is z-index 70, `.note-wrap` 60.
Smallest fix: `swapDraft` returns early, leaving the question up, while `cap` is showing. Test: same script, line "full".

## Should-fix
**S1. The line is lost at "Back to the first". Reproduced** with 2, 3 + 1 broken, 7 (Hindi) and 25 photos.
Press Arrange again until "Back to the first": the line is gone, also "1 photo could not be opened." and "Only the first 20 photos are used.", which are still true (logic file, section 5).
Where: StartPhotos.tsx:67 gives `again: { k: 0, shown }` without `line`; useAgain.ts `arrange` shows `mem.line` for the first.
Smallest fix: `again: { k: 0, shown: [first.order], line }`. Test: `node qa/swp-review-flow.mjs <url> <folder>`.

**S2. "Another design" drops the song, and Undo does not bring it back. Reproduced in the app's own functions, not by hand on screen.**
A post with a song: after `replaceChoice` the song is null; after history `restore` it is still null.
Where: fromPhotos.ts `replaceChoice` keeps filter, strength and watermark but not `reel`; history.ts takes today's music on Undo. The new-draft route (`openChoice`) has no `reel` either.
Smallest fix: carry `reel` over in `replaceChoice`. Test: `node qa/swp-review-song.mjs <dev server url>`.

**S3. 1 photo, "Look again": the line "and again, and again" runs into "Made with Postique". Seen in the picture** (bottom right of the card).
Smallest fix: move that line up, or left, in look-again.json.

**S4. The Undo offer after "Added slides" did not come within 40 s when a word is typed while 12 photos load. Seen in 2 of 2 runs of undo.mjs; main passed the step in its one run. Cause not found.**
Where: undo.mjs:199-206. A builder should run it alone first: it is either a real change in the editor or something in the test. In the first run, with two other scripts going, three
picture checks failed too ("undo all", "redo all", "quick undo"); alone they passed, so those were load.
undo.mjs itself needs `:not([data-start-photos])` on its file input selector.

## Suspected, not proved
- **Export finishing after a swap marks the wrong draft.** ExportSheet `saved()` calls `onSaved` when the share ends, also after it is closed; App `markExported` uses the draft on screen by then.
  B would be marked saved and lose its reminders; A would stay unfinished. My script did not get the export started. Likely must-fix if true: tie `onSaved` to the draft it was opened for.
- Back during the save of a swap, with a draft that was changed and changed back: `keep` deletes that record, but the post stays on screen (App.tsx `keep`, then `restore` stops on the token).
- App killed between copy and new draft: two equal drafts (the builder's note says the same).

## What held
- 1, 2, 3 + 1 broken, 7 and 25 photos open; only broken ones: Home with "These photos could not be opened. Try others." The first line shown was right in each.
- From picking to the post, plus the wait for the screen: 5 to 9 s with three browsers running at once. Not a phone time.
- The arranged orders run out and come round (2 photos after 1 press, 25 after 19).

## Old tests
| Test | feat/swp | main |
|---|---|---|
| notify-ui TAP | 24 of 24 | not run |
| creator-a | all passed | all passed |
| home-start | ran, numbers not compared | - |
| undo | stops at its start: two file inputs now match its selector (Home's picker is always in the page). With the selector corrected in a scratch copy: stops at undo.mjs:206, see S4 | passes that step; stopped by my 170 s limit, no failure up to there |
| old.mjs | 141 rows, 15 differ: all 15 are the 5 new single designs, which main does not have. No older carousel changed | compared |

## Not tested
Tap while arranging, app in the background, double tap, save failure other than the full list, two drafts sharing a photo (read only: the copy makes new files), typed words and holds carried over,
"Another design" on screen after a full round (my script stuck on a hidden second button), the two grey states, any real phone.
Pictures looked at: 1, 2, 7 (Hindi) and 25 photos in the editor. Home and the arranging screen were not looked at.
