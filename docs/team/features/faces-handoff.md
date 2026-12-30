# Faces in the older photo carousels: handoff (branch feat/faces-a)

## Done
- `w5-inset-b`, `w5-over-b`, `w5-long-view-b`: one `make(safe)` per file, layout numbers only, hidden by `RETIRED`.
- Over and Long view use the spec's numbers. Prints on photos starts from them, then gets rhythm back (two prints high over joins, sizes 92 to 144, square and portrait). Numbers are in `wave5/inset.ts`.
- Checks: `qa/design-engine/faces-same.mjs <main checkout>` (old ids draw the same), `faces-strip.mjs` (whole strips). Pictures: `faces-pictures/` (strips old above new; phone covers).

## Numbers (`hidden.mjs --step 2`, default length): hidden / cut / no whole face / on a join, %
| Design | old | new | spec target |
|---|---|---|---|
| Prints on photos | 36/31/23/7 | 18/13/6/7 | 16/11/5/7 (+2 allowed) |
| Photo on photo | 24/19/8/10 | 19/15/4/10 | same as new |
| Long view | 25/13/12/14 | 21/10/8/12 | same as new |

Prints on photos: no spot has more hidden faces than in the old design.

## Switch commit (after the owner's yes)
1. `templates/retired.ts`: in `RETIRED` (keep one line) change `'w5-over-b', 'w5-long-view-b', 'w5-inset-b'` to `'w5-over', 'w5-long-view', 'w5-inset'`; add to `REPLACED`: `'w5-over-b': 'w5-over', 'w5-long-view-b': 'w5-long-view', 'w5-inset-b': 'w5-inset'`.
2. `ui/templateAbout.ts`: rename the keys `'w5-over'`, `'w5-long-view'`, `'w5-inset'` to the `-b` ids (the build refuses a description for a hidden id).
3. `docs/team/features/template-page.md`: rename the same three rows.
4. Decide: `worker/first-seen.json` has 2026-12-30 for the new ids; set 2026-12-23 (the old ids' day) if the copies should not get the new-template boost.

## 8 slides (`--long 8 --step 2`): hidden / cut / no whole face / on a join, %
Prints on photos 33/29/21/8 → 18/14/5/8 · Photo on photo 25/20/8/10 → 19/14/3/10 · Long view 23/12/10/14 → 19/9/6/12.
Per-spot lists: rerun `hidden.mjs`; not stored.

## Proofs
- Passed: 1 (`faces-same.mjs` 54 rows, 0 differ; `old.mjs` 234 rows, the only 9 that differ are the new ids, which main does not have); 2; 6; `npm run build` (with tsc), `test:trending`, `notify-ids.mjs`.
- Partly, proof 3: long words seen on Prints on photos only (nothing touches a print, small gap under the middle caption slides).
- NOT run: proof 3 for no words, 3 and 4 photos, longest post, and long words on the other two (`faces-strip.mjs <dir> <id> --words none|long --few 3 --slides 8`); proof 4 (editor move/add/remove, save and reopen, preview = saved file); all53 at 360 and 412, `drafts.mjs`, `same.mjs` for the new ids, `arrange.test.mjs`.
- Pictures: the strips were checked by eye for a sample of sets, at reduced size; the three phone covers were not opened.

## Seen, not changed
- `ui/Editor.tsx`, `creator/Intake.tsx`, `engine/placed.ts`, `notify/seen.ts`, `live.json`, `arrange.test.mjs` needed no edit: they name none of the three old ids.
- `qa/seq-saved.mjs` still tests the old `w5-over` and `w5-long-view`; they stay in the app after the switch.
