# Six carousels: handoff (2 Jan 2027). NOT ready: one test needs a decision, job 5 not run

Branch `feat/six-carousels` (main + both finished branches). No design's look was changed.

## Changed
- B: All of it and One then many moved to `LIVE`: `live.json`, worker ids, first-seen (2027-01-02), known notify ids,
  Home rows (Personal, after `d-just-one-photo-b`), template page text, `template-page.md`.
  Notification names: "Photo wall" and "post" ("One then many" is over the 12-character limit). Home lines are mine:
  "Your whole trip, edge to edge", "One big photo, then several".
- C: no code change needed. New ones on Home and template page, old ones in `RETIRED`/`REPLACED`, first-seen = old day.
  "Start with photos" takes only designs, so the three `w5` were never in it; Out all day (about: trip) was not either.
- Home pictures for the six; the old four's removed. All six looked at, small size.
- `arrange.test.mjs`, counts only: designs 48→50, any-photo list 24→26, fits at 18/19/20 photos 3/1/1→5/3/3.

## To decide
`arrange.test` "rank: from photos, only designs marked for any photo" FAILS (`d-all-of-it`). It requires an any-photo
carousel to have no words. Both new ones have two lines ("all of it" / "that was all of it", "the good days" /
"and home again"). It passed before only because they were not offered. Not touched. Either the rule or the words change.

## Checks
- Pass: `npm run build` (tsc), `test:trending` 25/25, `check.mjs` (50 live), `notify-ids`, `notify-copy`, `qa/posters.mjs`,
  `retired.mjs` 62/62, `faces-same.mjs` 54 rows 0 differ.
- `node --test qa/design-engine/*.test.mjs`: 58/59 (above).
- `old.mjs` against main: 243 rows, 18 differ = the six new ids only. `--part` gives false differences here, because the
  parts split by position and this tree has more designs: run it whole.
- `seq-saved.mjs`: fails on main too (old Out all day "slots do not fit"; timeout at line 162). `d-out-all-day-b` fails
  the same four rows as the old one.
- `drafts.mjs`: 25 of 32, same failure names on main (editor sheet never appears).
- `home-tabs.mjs` ONLY=OFF,ON: ends in a timeout (line 260), no failing check line printed. APP section not run.

## Not run
- Job 5, all of it (context limit): built app at 390x844, template pages, use and save, "start with photos" with 20,
  old drafts made by main's build, contact sheet `six-carousels-home.jpg`.
- `joins.mjs`, `judge.mjs`, drafts-back, a real phone, Hindi.

## Weak spots
- `drafts.mjs` and the end of `seq-saved.mjs` do not run on main either (probably they expect a card to open the editor,
  not the template page): old drafts and the Long view Save sheet are less covered than they look.
- Old drafts: covered by `retired.mjs` (open and save) and identical drawing (`old.mjs`, `faces-same`), not by eye.
