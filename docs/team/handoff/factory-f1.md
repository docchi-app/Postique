# F1 hand-off (factory core + gate) · branch feat/factory-f1 (from feat/creator-r1-fix3 @ 50ad5c9)

Done
- JobDoc: `src/engine/doc/jobdoc.ts` + `src/templates/creator/jobs/{newin,offer,restock}.json` (name, formats, frames, pages, signature, look.size, nameKeys, phrases, sample food/other/hi with `{wa}`).
- Moved out of TS: compile.ts `ENGINE_NAME`, stubs.ts `NAMES`, jobs.ts `SIGNATURE` + per-job `make(...)` calls, strings-b3.ts `PHRASES` (now built from JobDocs), copy-b.ts / copy-b2.ts (deleted). Price list = `PRICES` spec in jobs.ts (legacy, unchanged behaviour).
- Gate: `CREATOR=1 URL_A=<base build> URL_B=<branch> node qa/same.mjs` (page: `qa/same-creator.{html,ts}`). Draws all 9 cr-* docs × K1/K2/K3 × counts × every job frame × elegant/bold × S/M/L (first frame) × still / Day-1 words / 0.4 s / 1.2 s, sha256 of raw pixels; reseeded RNG; repeats until two passes agree. `ONLY=<tpl id>` narrows. `PLANT=1` plants 1 px in B.
- Proof it can fail: PLANT=1 → 1 of 72 different, exit 1. Real data break (restock food `word` BACK→BACKK) → 36 of 144 different, exit 1; reverted.
- Results: 9 templates, 1170 draws, 0 different (base 50ad5c9 vs branch). creator-check 1344/1344 (28.6 s). tsc -b clean. vite build ok.

Not done / notes
- 3 pilots ported in ONE commit (not one each): gate run once for all, 0 diff.
- `CreatorFeed.tsx` `'cr-prices'` literal NOT touched (Price list stays legacy). AC-F3 grep still hits UI/product logic (todayPick, tools.tsx, share/caption.ts, Intake, CreatorFeed, draft.ts `cr-offer` reel rule, fitspecs MAKERS): not data tables, left for F2+ (lead decides).
- JobDoc has no `day1`/`unit` yet: no code reads them today.
- Sample keys a doc does not draw (e.g. restock `name`/`price`) are not covered by the pixel gate (only feed cards/checker read them).
- Base build for A: `git worktree add <dir> 50ad5c9`, copy `qa/same-creator.*` into it, symlink node_modules.
