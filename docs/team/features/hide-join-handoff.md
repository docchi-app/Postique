# feat/hide-join: handoff (token limit). NOT ready for review yet
Holds feat/retire-carousels + feat/hide-reels. Conflicts solved: `NAMED` = every card ever (names of old drafts), `SPLIT` = offered (not RETIRED, no Reel).
Also built: Scrapbook stays with its 1-slide look (8 retired, `RETIRED_LOOKS` = sb-3; its chip, words and the one-chip Layout tab go; a draft opened on sb-3 keeps them).
notify-ids and notify-copy read RETIRED; tried with another card hidden: both fail, as they should.

## Results (branch / origin/main)
- Pass: tsc, build, build:native, test:trending 25/25, trending-ids --check, notify-ids, notify-copy, retired 22/22 (before the switch commit; no sb-3 check in it yet).
- scroll-lock: branch 42 pass, 1 fail (CREDITS). Main stopped by a 100 s limit: 32 pass, 2 fail (CREDITS, EDITOR). ASK passes on the branch: it was a hidden card, now Birthday.
- creator-share, dev server, both stopped by a 100 s limit: 23 ok, 1 FAIL (B1 no jump) on both. "D2 thumbnail is the Status variant": NOT reached or not looked up, still open.
- drafts-export: red on both, 1 ok then a timeout. drafts-back: branch 25 of 26, "add + remove a slide, Back: Home, no dialog" fails; main not known.
- seq-editor: gets in (the test takes w0-dump out of the built RETIRED list, storage stays off); 14 ok, 0 FAIL, then stopped by a 100 s limit. Main: 7 ok, then crashes on two file inputs.

## Left
1. Run to the end: drafts (both), drafts-back on main, creator-check, seq-editor, creator-share D2 (both), scroll-lock on main, retired again.
2. qa/retired.mjs: add an old sb-3 draft (keeps 3 slides and its chip) and a new scrapbook (1 slide, no Layout tab). Nobody has looked at this in the editor.
3. Tests now stale: wave1-editor and wave0-editor counts (now 37 | 12), Scrapbook chips, "not listed" names, Flash-cut card; wave1-hifi OLD map; creator-share intake names (Photo dump reel needs `postique.dev.reels`).
4. Switches set, NOT run: home-tabs, music-editor, drafts-music, music-common, music-add, music-home, creator-a, same. Not set: beat-marks, notify-ui:620, harness.ts homeIds (skips the 5 Reels), and other scripts that open a Reel card (reels-ui, reels-shots, music-half, music-save, music-exports, swp-late, slowcancel, enter-ui, editor-perf, back, audit-ui).
5. Share-in screen at 360 and 390: not looked at, no sharein-join-390.jpg.
6. Home at 390 looked at (home-join-390.jpg): order fine, no holes inside the grid, no empty section. Creator ends with Product carousel alone (12 cards, left column 300 px longer). Most Creator art is blank in the picture, probably cards not drawn until scrolled to: check. 360: measured only (37 | 12 cards, no sideways overflow).
7. Merge origin/feat/hide-reels again before review (H8 was not there yet).
