# Leftover bugs, builder A: handoff (24 Dec)
Branch `fix/left-a`, from main at 034bb09. Built: A4, A2, A1. No pull request, no CI run.

## What changed
- **A4** `src/drafts/last.ts` (new), `db.ts`, `queue.ts`, `App.tsx`. When the page may go away, every draft not yet in the database is written to localStorage in the same tick (`pq.last.<id>`, no picture, only when its photos are stored).
  The next time the database opens, before anyone reads a draft, it goes over an older record, or in as a new draft that was never stored. A draft gets its id when making it starts, so a reload right after the first key press is covered.
  - `updated` on a record is now the time of the edit, not of the write, so two tabs can be compared.
  - Also found on main: delete, then reload at once, and the draft was back. Removals are now noted (`pq.gone`) and finished on the next visit.
  - A deletion now also commits on `pagehide` and on the app's `pause`, so Undo ends there.
- **A2** `LiveCanvas.tsx` (`opensAtRest`), `Editor.tsx` (`fromPhotos`), `App.tsx`: only a carousel just made with "Start with your photos" opens on its settled frame. Replay, Preview and Another design still play.
- **A1** `Editor.tsx` `swpToast`: at half sheet the toast sits above the slide chips. Full sheet as before.

## Checks (built site, Chromium)
| Check | Branch | Main |
|---|---|---|
| `qa/drafts-last.mjs` (A4), alone | 38 of 38 | fails: words lost at 0, 30, 300 ms; deleted draft back |
| `qa/swp-open.mjs` (A2, A1), 360x640 English and 390x844 Hindi | all pass | fails: first frames differ; toast over the chips |
| `qa/drafts-back.mjs`, alone | 26 of 26 | 26 ok |
| `qa/drafts-ui.mjs` | exit 0, on the A4 commit only | not run |
| `qa/same.mjs` | exit 0 | (compared with it) |
| `tsc -b`, `vite build`, `test:trending` | pass | |

Under load (several suites at once) drafts-last had timeouts and drafts-back single failures; both passed alone, as in the table.

## Not finished or not checked
- **`qa/drafts.mjs` and `qa/drafts-perf.mjs` never finished**: stopped at 280 s and 170 s with other suites running, no result. Run each alone, with more time, before the merge.
- Typing speed was not measured. What is known: typing writes nothing to localStorage (checked).
- A1 side effect, seen in the pictures: for 4 s the toast covers the line above the chips and the bottom of the card, words included, at both sizes. The DA's note says to use the sheet's own status line in that case. Not done: lead's call.
- Pictures looked at: only the toast, 360x640 English and 390x844 Hindi. Not 360 Hindi or 390 English, and not the full sheet.
- Home cards, other templates and reopened drafts: unchanged by the code path (`opensAtRest` is off), not checked by a run of their own.
- Not covered: words typed while a photo of the draft is still being copied; a killed tab or app; a real phone; Safari.

## Verify
`npm run build && npx vite preview --port 4173`, then `node qa/drafts-last.mjs` and `node qa/swp-open.mjs`, one at a time.
