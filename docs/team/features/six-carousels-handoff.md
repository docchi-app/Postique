# Six carousels: handoff (2 Jan 2027). Ready to go live, one thing to look at (first weak spot)

Branch `feat/six-carousels` (main + both finished branches). No design's layout, colours, sizes or samples changed.

## Changed
- All of it and One then many moved to `LIVE`: `live.json`, worker ids, first-seen (2027-01-02), known notify ids,
  Home rows (Personal, after `d-just-one-photo-b`), template page text, `template-page.md`.
  Notification names: "Photo wall" and "post". Home lines: "Your whole trip, edge to edge", "One big photo, then several".
- Both: `"about": "any"` removed, `plain` added to title and end (`text` unchanged). `big-sets.md` corrected.
- The four replacements: new ones on Home and template page, old ones in `RETIRED`/`REPLACED`, first-seen = old day.
- Home pictures for the six; the old four's removed. Sheets: `six-carousels-home.jpg`, `six-carousels-plain.jpg`.
- `arrange.test.mjs`, counts only: designs 48→50, any-photo list 24→26, fits at 18/19/20 photos 3/1/1→5/3/3.

## Checks
- Pass: `npm run build`, `node --test qa/design-engine/*.test.mjs` 59/59, `check.mjs` (50 live), `qa/posters.mjs`.
- `old.mjs` against main, whole run: 243 rows, 18 differ = the six new ids only.
- `judge.mjs` on both, old and plain words, en and hinglish: no word cut, shrunk or on a face. It fails on photo rules
  ("Cut face", "Face on a join", test faces), the same kinds for old and plain words; layouts not touched.
- From builder 18, before the word change, not rerun: `test:trending` 25/25, `notify-ids`, `notify-copy`,
  `retired.mjs` 62/62, `faces-same.mjs` 0 differ.
- `home-tabs.mjs` ONLY=OFF,ON: timeout at line 260, and main does exactly the same. APP section not run.

## Walkthrough, built app at 390x844
- Six Home cards and template pages: no cut text, apart from the weak spot below. Original words show from Home.
- All of it, One then many, Long view: used, 12 photos added, saved (7, 7, 9 files), draft reopens pixel-identical.
- "Start with photos", 20 photos: both offered, 18 of 20 shown (2 spare), plain words; drafts reopen identical.
  10 photos: the whole cycle of 26 designs has neither.
- Four old carousels: not among the six's Home cards (`retired.mjs` covers "offered nowhere"). A draft of each made by
  main's build opens in the new build and looks the same side by side (main's shots also show dashed guide boxes).

## Not run
- `joins.mjs`, drafts-back, a real phone, Hindi in the app.

## Weak spots
- All of it's Home card: the "3–10 slides" chip covers the top half of the cover words "all of it". Layout, so not changed.
- The template text says "Good for 10 to 20 photos"; "Start with photos" offers the two only from 18.
- Saved with 12 of 18 spots filled, the unfilled ones came out blurred (not compared with main).
- The header showed "Not saved" after many quick "Another design" taps, on main too; an on-disk test profile kept no draft.
- `drafts.mjs` and the end of `seq-saved.mjs` do not run on main either (25 of 32; Out all day "slots do not fit",
  the `-b` fails the same four rows).
