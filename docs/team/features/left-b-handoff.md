# Leftovers 1, builder B: handoff (branch fix/left-b)

## Done (each with a check that fails on main and passes here; dev server on port 5199)
| Item | What changed | Check | Branch / main |
|---|---|---|---|
| B3 | Words: each box's label points at its box (`htmlFor`); "tap to add" stops the label's own press | `qa/words-switch.mjs` (360 en) | 12/12 / 5/12 |
| A5 | Share sheet: one tapped choice for all targets; a button that gives the other kind says "Photo instead" or "Video" | `qa/share-choice.mjs` | 21/21 / 18/21 |
| B1 | At 340 px and under: less gap and padding in the sheet header; the small "N in, N not used" line wraps | `qa/sheet-title.mjs` | all pass / 320 en carousel cut 41 of 52 px |
| B2 | "Preview" over the player's number, Hindi "प्रीव्यू" | `qa/song-preview.mjs` (320, 360, 390) | 18/18 / 6/18 |

`npx tsc -b` and `npm run build` pass.

## Not done
- **B5 (the cut hint): not started**, stopped at the context limit. Cause and fix are in `leftovers-1-da.md`; B5 touches only `src/creator/panels/items.tsx`.
- **None of the older suites is finished**: word-creator, creator-a, creator-editor-layout, music-song, music-copy, the editor suites, test:trending, qa/same.mjs.
- `qa/creator-share.mjs` ran once beside other scripts and **crashed** at line 351 (waiting for `.shi-me b`, in the Share-into-Postique part). Not re-run alone, not compared with main.

## Not checked
- No real phone. Pictures looked at: header at 320 (en, hi) and 360 hi; song sheet at 320. **Share sheet tiles with the new label: no picture looked at** (320 Hindi is the one to see). Words panel: none.
- B1: in English the small line takes three lines at 320 (whole, but tall). The sheet-title "start with photos" case covers 320 only.
- B2: own songs and songs shorter than the preview not run. The number did not count down in the headless run.
- A5: the "cannot move" format and two-WhatsApp rows have no check of their own.

## Second builder (replaces "Not done" above)
- B5 hint: done, 5a9e360. The half sheet was hiding every hint, so it was never seen and still counted as shown. `qa/cut-hint.mjs` 390 en/hi, 360 en: 5/5 (main 3/5); `qa/r5-hide.mjs` passes. One CSS rule in `editor-v2.css` besides `items.tsx`. Side effect: at 390x844 the "Cut the top" row is now wholly under the half fold (was half cut).
- `qa/creator-share.mjs` alone on fresh servers: 95/96 on branch and main (same 0.1 px "no jump" FAIL). The line-351 crash reproduces by touching `src/creator/kitStore.ts` under a running dev server (the test then gets a second kit store). Run it on a fresh server.
- Pass: test:trending 25/25, word-creator, music-copy 24/24, editor-taps, same.mjs, creator-a, sheet-title at 320 26/26.
- Old, same on main: music-song 22/24 (Dhol Bounce label); editor-v2 one FAIL then stops at `.v2-tool` nth(4); editor-audit stops at the same place. What comes after the stop in those two is not run.
- Looked at: share tiles 320/360 en/hi (whole, label wraps to two lines), Words 320 en/hi, header 320.
- Header at 320 en, "start with photos": title + 2 small lines. Not changed: one small line needs about 30 px more; no small CSS change gives that without dropping the title or changing the words.
- Not run: editor-perf, a real phone.
