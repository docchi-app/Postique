# Faces in the older photo carousels: handoff (branch feat/faces-a)

## Done
- `w5-inset-b`, `w5-over-b`, `w5-long-view-b`: one `make(safe)` per file, layout numbers only, hidden by `RETIRED`.
- Over and Long view use the spec's numbers. Prints on photos starts from them, then gets rhythm back (two prints high over joins, sizes 92 to 144, square and portrait). Numbers are in `wave5/inset.ts`.
- Checks: `qa/design-engine/faces-same.mjs <main checkout>` (old ids draw the same), `faces-strip.mjs` (whole strips). Pictures: `faces-pictures/` (strips old above new; phone covers).

## Numbers (`hidden.mjs --step 2`, default length): hidden / cut / no whole face / on a join, %
| Design | old | new | spec target |
|---|---|---|---|
| Prints on photos | 36/31/23/7 | 17/12/6/7 | 16/11/5/7 (+2 allowed) |
| Photo on photo | 24/19/8/10 | 19/15/4/10 | same as new |
| Long view | 25/13/12/14 | 21/10/8/12 | same as new |

Prints on photos: cover print at 30,204 116x140 (17 px clear of the edge); d's last print 200,284 108x112 and b's second print 184,310 122x112 now stand 12 px or more from the print over the next join.

## Switch commit (after the owner's yes)
1. `templates/retired.ts`: in `RETIRED` (keep one line) change `'w5-over-b', 'w5-long-view-b', 'w5-inset-b'` to `'w5-over', 'w5-long-view', 'w5-inset'`; add to `REPLACED`: `'w5-over-b': 'w5-over', 'w5-long-view-b': 'w5-long-view', 'w5-inset-b': 'w5-inset'`.
2. `ui/templateAbout.ts`: rename the keys `'w5-over'`, `'w5-long-view'`, `'w5-inset'` to the `-b` ids (the build refuses a description for a hidden id).
3. `docs/team/features/template-page.md`: rename the same three rows.
4. Decide: `worker/first-seen.json` has 2026-12-30 for the new ids; set 2026-12-23 (the old ids' day) if the copies should not get the new-template boost.

Switch tried locally (lines 1-4, not committed): build and `test:trending` pass; Home shows each of the three once with name and small description (the old ids are gone). Prints on photos template page opened and reads right; the other two pages and old drafts were not checked. No line was missing.

The 8-slide line below for Prints on photos was measured before these last moves.

## 8 slides (`--long 8 --step 2`): hidden / cut / no whole face / on a join, %
Prints on photos 33/29/21/8 → 18/14/5/8 · Photo on photo 25/20/8/10 → 19/14/3/10 · Long view 23/12/10/14 → 19/9/6/12.
Per-spot lists: rerun `hidden.mjs`; not stored.

## Proofs
- Passed (earlier): 1 (`faces-same.mjs` 54 rows, 0 differ; `old.mjs`), 2, 6, `npm run build`, `test:trending`, `notify-ids.mjs`.
- Passed: proof 3 (long words and no words; 3 and 4 photos; `--slides 8`; all three, looked at by eye): nothing touches a print. Long view and Prints on photos cut nothing that the old design keeps.
- Proof 3, note for Photo on photo: long captions on the smaller prints' white foot are cut earlier ("The evening we..." against "The evening we walked..."). Cut in the old design too, but less.
- NOT run: proof 4 (editor move/add/remove/word/save/reopen, preview = saved file), all53 at 360 and 412, `drafts.mjs`, `arrange.test.mjs`; `faces-same.mjs` and `npm run build` not rerun after the last inset.ts move (old numbers untouched).
- `qa/same.mjs` compares two builds, so it cannot compare preview with saved file for ids that main lacks.
- Editor script, unfinished: on `vite preview`, wait ~2 s between the card and `.tp-use`; in the preview screen use the chips inside the sheet with "Save to phone", not the editor's; `canvas.preview-canvas` lookup there still failed.
- Phone covers of all three opened and fine.

## Seen, not changed
- `ui/Editor.tsx`, `creator/Intake.tsx`, `engine/placed.ts`, `notify/seen.ts`, `live.json`, `arrange.test.mjs` needed no edit: they name none of the three old ids.
- `qa/seq-saved.mjs` still tests the old `w5-over` and `w5-long-view`; they stay in the app after the switch.
