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
