# S3 handoff (builder S3, branch feat/r1f2-s3)
Done (pushed): S3.5 (Words bar gaps + qa/r1f2-words-overlap.mjs, 16/16), S3.4 (View pills; src/creator/panels/format.ts switches the variant), S3.1 Items panel (panels/items.tsx; tool id `items`, labelled Items),
S3.2 Words options (panels/words.tsx: type/size/case/align, item switcher, show toggles, phrase chips; strings-b3.ts), S3.3 Look moved to panels/look.tsx (unchanged content).
Verified: tsc + build; X1 sweep (qa/b1/x1.mjs) 180 states 0 findings; words overlap 16/16.
Left:
- S3.6: lint "!" badge off the loud element; preview chips ("Framed to look sharper", "Add price", "Taking orders?") as HTML overlays ≥12 px opening the field; safe-zone hint not truncated.
- S3.3 colour: Look has no paper/ink in the contract (S0 `Look` = style,size,frame,swatch). Needs a contract change (lead) before a Paper/Ink row.
- S3.2 "Item 1 ▾" is a tab row (Item 1·2·3) filtering the list; the Items/Words panels read `tpl.doc` (S1) when present (`panels/model.ts docOf`), else seq. Per-frame allowed = [1] until a doc exists, so the control hides; re-check once S1 lands.
- Items: Reorder (‹ ›), Remove + Undo built but only visible on seq templates (today only New in 4:5). Long-press reorder not done (Reorder button instead).
- same.mjs Personal editor re-base for the View row: run `node qa/creator-integrate.mjs --base ecd7db9 --out qa-out/s3 --only same` (needs `npm run build` first); the diffs are the format row only.
- UI-polish shots EN/HI both detents: qa/r1f2-panels-shots.mjs, qa/r1f2-view-shots.mjs (not yet pushed to design/r1f2-shots).
