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

## Builder A2 (24 Dec): this part replaces "Not finished or not checked" above where they differ
- **A3** (D-119) done, 9f9cf45: at exactly 4 photos, 6 designs; Two days in Udaipur and Just one photo are not offered. `pages.ts`, logic doc, tests.
- **A1** redone, 8e5ef7f: the message after Another design (and its two failure messages) is on the sheet header's status line; the header's All photos, ↔ and ? step aside for 4 s, as for Undo. None of the three has a button. Start-with-photos posts all have pages, so their "full" sheet is no higher: status line there too. The toast branch for a tall sheet is kept but not reached by them.

| Check (branch unless said) | Result |
|---|---|
| Picks, branch against main, 1 to 12 photos, 12 made-up sets each, `rank` and `rankSteps` | identical except at 4; at 4 equal to main minus the two designs, same first pick in all 12 |
| New test in `arrange.test.mjs` on main | fails (8 designs, not 6) |
| `again.test` 6, `arrange.test` 25, `pages.test` 7 | pass |
| `qa/drafts.mjs`, alone | 185 of 185 |
| `qa/swp-open.mjs` | pass; also with ALL=1 (both sizes in both languages) |
| `qa/drafts-last.mjs` | 38 of 38 |
| `tsc -b`, build, trending ids, test:trending, choose, swp-again | exit 0 |
| Typing, key to drawn card, CPU 4x, 32 keys, 2 runs each | median 104 and 101 ms; main 106 and 101 ms |

- Pictures looked at: the message 360x640 and 390x844, English and Hindi; the chevron-up state once at 360x640.
- **`qa/drafts-perf.mjs` as committed fails**: it waits for `input[data-key]`, which is not found (all 16 runs error). Not fixed here (outside the brief).
- Not checked: desktop message by a run; the two failure messages on screen; a real phone; Safari.
- Temporary copy of `drafts-perf.mjs` with `[data-key]` as the selector, `RUNS=1`, branch then main: both fail the same four p95 <= 50 ms checks. Branch / main, ms: light frame 140/120, event 168/144 (autosave-off baseline 168/160); heavy frame 171/149, event 224/176 (baseline 232/168). One run each: the branch numbers are higher, the autosave-off baseline too; a real slowdown is neither shown nor ruled out. The separate typing check above shows none.
