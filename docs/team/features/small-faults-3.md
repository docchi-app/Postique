# Small faults, round 3 (lead 17, 30 Dec 2026)
Small repairs that change no look. Order = importance. Base: main. Branch: `fix/small-faults-3`.

**Rule: reproduce first.** For each: a check that FAILS on the current code, then the repair, then the check passes. Not reproduced in about 15 minutes: write down what you tried, change nothing, go on.

| # | Fault | Where to look | Right behaviour |
|---|---|---|---|
| 1 | "Another design" after a word change, then Undo: the same post is in Drafts twice (read in code, not seen) | `src/ui/Editor.tsx` (another design, its Undo), `src/drafts/queue.ts` | one post, one draft; nothing the person wrote is lost |
| 2 | A second quick tap on Undo, or a tap where Undo was, opens the card under it | `src/ui/undoToast.ts` ~27 | the place of the line swallows taps for 400 ms after Undo was pressed. Presses from the keyboard or a screen reader (`event.detail` 0) still work. After the line leaves by itself, taps go through at once |
| 3 | Tips with its portrait filled: placing a spare photo adds a tip slide that has no photo place, and the photo stays spare | `placeSpare` in `src/ui/seqEdit.ts` (~164); `growFor` (~137) already guards against it | no slide is added; the existing "no room" line is shown. Same guard for any design whose next slide has no photo place |
| 4 | A tap in the gap between two words of a widely spaced title selects nothing (Window seat, "LAST STOP") | word hit test, `docs/team/features/example-words-handoff.md` line 36 | the gap belongs to the title, like the gap between lines |
| 5 | The Save sheet's ✕ shows but does nothing while files are being written (website) | `src/ui/ExportSheet.tsx`; first check on today's main, the sheet changed on 30 Dec | ✕ does what Cancel does |
| 6 | Cancel in the short time while the app checks for the person's own song does not stop the video | `src/ui/ExportSheet.tsx`, `start` | Cancel always stops it |

**Not in this round:** anything that moves or restyles something on the screen, Reels, Hindi, Creator, and the designs (frozen). A saved draft must open exactly as it did.

## Checks
Put new checks into the qa script that already covers the place (`qa/small-editor.mjs`, `qa/save-now.mjs`, `qa/first-save.mjs`, `qa/drafts-back.mjs`): no new script if one fits. Run the parts you touched at `W=360` and `W=412`, `npm run build`, `npm run test:trending`, and `qa/drafts.mjs` on a built site with `PAGE=0` if 1 changed anything in `src/drafts`.
Long scripts (over 100 s) go in the background; cutting one off with a time limit looks like "browser has been closed".
