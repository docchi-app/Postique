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
| keyboard single, carousel, creator | 412 single, carousel; 360 all three | see below | |
| keyboard 360 creator b2: "a tap on a photo / an empty spot lets go and closes the keyboard" | 360 | 2 FAIL | old |
| tsc -b --noEmit | | clean | |
| trending-ids --check, music-index --check, creator-check | | ok, ok, 1263/1263 | |
