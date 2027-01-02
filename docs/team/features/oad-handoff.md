# Out all day, slide 4 photo: handoff (branch feat/oad-b, from feat/faces-a)

## Done
- `d-out-all-day-b` (`designs/out-all-day-b.json`): a copy with one change, slide 4's photo x 318 w 84 → x 230 w 130. It ends at the slide's edge. Hidden in `RETIRED`.
- Registered: `designs/index.ts`, `homeSplit.ts` (Home row, notice name), `worker/ids.json`, `worker/first-seen.json` (2026-12-30), `qa/notify-known-ids.json`, `qa/design-engine/live.json` (`check.mjs --add`).
- `arrange.test.mjs`: the design count 47 → 48 (it is exact and moves with every new design).
- `out-all-day.json` and wave5 are not touched. Pictures: `faces-pictures/d-out-all-day-b-*.jpg` (old above new).

## Switch commit (after the owner's yes)
1. `templates/retired.ts`: in `RETIRED` (keep one line) change `'d-out-all-day-b'` to `'d-out-all-day'`; add to `REPLACED`, at the end: `'d-out-all-day-b': 'd-out-all-day'`.
2. `ui/templateAbout.ts`: rename the key `'d-out-all-day'` to `'d-out-all-day-b'`.
3. `docs/team/features/template-page.md`: rename the same row.
4. `worker/first-seen.json`: set the new id to 2026-12-25 (the old id's day) if it should not get the new-template boost.

Lines 1-3 tried locally, not committed: build, `test:trending`, `notify-ids.mjs`, `arrange.test.mjs` pass. Home and the template page were not looked at.

## Numbers, old → new (`hidden.mjs --step 2`, %)
| Length | hidden | cut | no whole face | on a join |
|---|---|---|---|---|
| default | 45 → 40 | 24 → 23 | 28 → 18 | 25 → 22 |
| `--long 8` | 38 → 34 | 16 → 14 | 19 → 13 | 22 → 18 |

Slide 4's photo alone, default: hidden 22/27 → 15/27. The last spot in the report is the ground photo behind the post (cut on purpose); it moved 24/27 → 25/27.

## Proofs
- Passed: `npm run build`, `test:trending`, `notify-ids.mjs`, `check.mjs` (no complaint; `judge.mjs` not run), `arrange.test.mjs` 25/25.
- `joins.mjs` exits 1 with 9 problems, all `till-the-lights`; main gives the same 9. Both Out all day files are clean.
- `old.mjs` against main: every id main has draws the same. Only new ids differ: this one and the three `w5-*-b` of feat/faces-a.
- Pictures looked at (samples, faces 0, faces 18, long words, `--slides 8`, `--few 3`): words clear of the photo (about 9 px with long words), no background strip at the edge, added slides fine.
- NOT run: the editor (move, add, remove, save, reopen), saved file against preview, `drafts.mjs`, all53, old drafts.

## Home "start with photos" (found, not changed)
- It offers this design for NO number of photos, 3 to 20: `engine/design/rank.ts:16` (`forAny`, the default list at `choose.ts:178`) keeps only designs with `about: 'any'` or `plain` words. This one says `"about": "trip"` and has no `plain` words. The copy is the same.
- Apart from that filter the design can hold 3 to 8 photos, old and copy alike (`engine/design/pages.ts:42-44`: from 9 up its 4 spots, each at most twice, have room for too few).
