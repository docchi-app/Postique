# Round 2: the joined small fixes, checked together (27 Dec 2026)

Branch `qa/round-2` = `fix/small-2` (442400ed) + the new part `endwords` in `qa/small-editor.mjs`. No change under `src/`.
`new` = fails only here; `old` = fails the same on the live version (`origin/main`).

| Check | Width | Result | Old or new |
|---|---|---|---|
| small-editor, all seven parts | 360, 412 | 180/180 each | |
| small-editor endwords (also in the row above) | 360, 412 | 109/109 each | |
| endwords with the Editor.tsx fix undone | 360 | 10 FAIL, all end-slide words (body slides pass) | proves the check |
| editor-v2 | W=360, W=412 | all ok, 0 FAIL | |
| small-save bitmaps, cancel, one, jump | 360, 412 | all pass | |
| first-photo pick, span, undo, full, pickrace | 360 + 412 | 46, 46, 24, 34, 46, all ok | |
| first-save, dev server, BASE = live | 360, 412 | 81/81 each (about 17 min each) | |
| swp-again (all) | own | all ok | |
| touch-mix | 360 | 74/74 | |
| undo (built + dev) | 390 | all ok | listed as known old; did not fail here |
| keyboard single, carousel (built) | 360, 412 | all pass | |
| keyboard creator (built) | 360 | 48/50; b2 "a tap on a photo / an empty spot lets go and closes the keyboard" fail | old (b2 alone: same 2 on live) |
| keyboard creator (built) | 412 | 49/50 in the full run; b2 alone 2 FAIL, the same two | old (same 2 on live) |
| swp-stuck | own | all ok | |
| first-save, built + preview (temp copy, see below) | 360, 412 | 63/63 each (no BASE) | |
| small-save silent, run alone | 360, 412 | 4/4 each | |
| opening, opening-start, opening-draft, opening-ends (built, run alone) | own | no FAIL | |
| opening-seek against `mockups/brand-kit/index.html` from `design/brand-kit` | 390 | 0 px differ at every time, errors none | |
| tsc -b --noEmit | | clean | |
| trending-ids --check, music-index --check, creator-check | | ok, ok, 1263/1263 | |

No new failure. No fix made under `src/`.

`first-save` cannot run as is against a built site: it reads the card list by importing `/src/ui/homeSplit.ts`, which only the dev server has.
The built run used a temporary copy (not committed) that took the same list from a file written from the dev server; every check unchanged.

## Not tested
- touch-mix at 412 (asked at 360 only); `qa/drafts*.mjs` (another session's); `npm run test:trending`'s worker tests (not run by pages.yml or touch-check.yml).
- A real phone and the Android app: all runs are headless Chromium.
