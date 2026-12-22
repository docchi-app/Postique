# F4 hand-off (Product Reel + Festival) · branch feat/factory-f4 (from feat/creator-r1-fix3 @ bd88484)

Done
- Jobs `cr-reel` and `cr-fest`: `jobs/{reel,fest}.json` + `docs/{reel-reel916,reel-status916,fest-feed45,fest-status916}.json`, registered in `docs/all.ts` and `jobdoc.ts`. Both ids are now in `JobId` / `JOB_IDS` (contract.ts, one line each).
- Fallout, only my lines: `strings-a.ts` (job names, best, sub, today titles, en+hi), `share/caption.ts` (reel / fest lines, no invented facts), `todayPick.ts` (`TodayJob` type widened; `CYCLE`/`ALL` NOT changed, so Today never picks them).
- Product Reel: ONE product or SEVERAL, max 5 photos/products. Switch = `show.several` (default off = One).
  One: the shared `name` / `price` are on every photo. Several: each item shows its own name / price (blank = none).
  Engine: NEW `engine/doc/productwords.ts` (rule: a doc with the same key as a shared and an item field, e.g. `name`), used in both compile paths. Old docs have no such key.
  `compile.ts` `compileReel`: a reel whose plan cuts (no `beat.noCuts`) shows ONE item at a time = `beat.photo % n` (item 0 on the end card, on the still, with no clock). Offer Reel (`noCuts`) untouched.
  `validate.ts`: body may have an item `photo` layer instead of an `items` layer (one line).
- Plugins (NEW, ≤40 lines each, `plugins/all.ts` +2 lines): `festival.ts` (`festMotif` = the greeting's festival motif, `festOrder` = "{festival} orders open till {date}", drawn ONLY when `date` is typed, nothing computed), `reelWords.ts` (`benefitPills` = w1..w3 pills, dropped when they do not fit).
- Festival: greeting is a Quick-lines pick (14 greetings, written into `jobs/fest.json` from `festivals.ts`; keep the two in step). Names/greetings only, no date or window anywhere.
- Changes declared (not wired, F5): Reel/Status Product Reel: photo `per:item` at 0.8 s, 3 local text, `frame` must+down+own (drop) 3.2 s, `end` must+down 4.8 s. Festival Status: text + end. NOTE: the no-music grid is 0.8 s a cut (24 frames), not 0.6 s, so `at` = 0.8.
- Motion parts declared: pop (price), type (benefit words / greeting), draw (motif), wipe (hero). `type`/`draw` poses are F5.
- Tool: `qa/f4-sheet.{html,ts,mjs}` renders the new docs with SYNTHETIC photos to `f4-out/` (local, never committed). `ONLY='["reel-r-k1"]' node qa/f4-sheet.mjs`.

Gates (A = worktree of bd88484, B = this branch)
- `CREATOR=1 same.mjs`: 9 old templates, 1170 draws, 0 different, 0 missing (B has 4 new).
- plain `same.mjs`: carousels/grids/puzzles 229 identical, 0 different; stories 126 identical.
- `qa/doc-validate.mjs` 53/53 (incl. the 4 new docs). `tsc -b` clean and `vite build` ok, BOTH with contract-ids.json re-pinned locally (see below).
- `creator-check`: jobs 2400/2400, docs 992/992 (4 new docs: 68 combos each, 0 fails). Runtime 58 s + 72 s: over the 60 s line, inside the 120 s allowance.
- Looked at renders (k1/k2/k3, Hindi, one and several products, 3-up festival, Day-1 empty): Day-1 draws only the kit's own name and WhatsApp line (no digits, price, date or count).

For the lead (needed before this is usable)
1. `contract-ids.json`: I did NOT commit it. Without it `tsc -b` fails (PINNED_JOBS). After F3+F4 are merged run `node qa/r1f2-codec.mjs --write`.
2. Panel edits (F4 edits no panel). Items panel, job `cr-reel`: a segmented control "One product | Several products" writing `show.several` (boolean). One: photo rows only, the product's words live in Words (`name`, `price`, `w1..w3`). Several: each row also gets its own name + price, and Words hides shared `name`/`price`. Caption under it: "One product, several photos" / "Up to 5 products, one each". Max 5 rows (doc `items.max`).
3. Words panel, `cr-fest`: `date` ("Orders open till") has no date chips yet; the plain input works. Chips "today", "this Sunday" (datecopy) need a words.tsx edit.
4. Feed: `CHIP_JOB`/`CHIP_ORDER` have no chip for the 2 jobs; they show under "all". Today never picks them.
5. Merge note: F3 will widen the same `TodayJob` / `strings-a` / `caption` / `JobId` lines; expect trivial conflicts.

Not done / notes
- No pixel proof of `own`/`type`/`draw`/`pop` (F5). The still is the settle pose.
- AC-N3 `qa/day1-true.mjs` does not exist; Day-1 was checked by render only.
- Photos in the sheets are synthetic: the D-069 UGLY-photo set review is F6.
- AC-N8 perf not run (creator-perf not extended to the new docs).
