# Handoff: small faults round 2, part A (branch `fix/small-editor`)

State: the check `qa/small-editor.mjs` is written. **No app code is changed.** `npm ci` done. Spec: `small-fixes-2.md` part A.
Run: `npx vite --port <free>`, then `W=360 URL=http://localhost:<port>/ node qa/small-editor.mjs [tips|twice|swap|undo]`.

## Red / green so far (360, unchanged code)
- A1 `tips`: 3/6. Red, reproduces: a tap on the spare photo goes 5 to 6 slides, nothing is said, grid hint says "Tap a spare to place it".
- A2 `twice`: reproduces. After Undo + leave: two identical worded drafts, 2 Home cards. The Redo case and the Another-design-after-Undo case are green (guards).
  The last block (reopened "Saved ✓" draft) crashed: `.editor.v2 .a-sheet` never showed after the `.dc-open` tap. Probably the check (status put by hand / Home not ready); fix the check.
- A3 `swap`, A4 `undo`: written, never run. Nothing run at 412.

## Fix plan (worked out, not applied)
- A1 `seqEdit.ts` `placeSpare`: keep `addSlide(...)` in a variable; `next.raw.length === d.raw.length ? null : next` (Editor already toasts `s.spareNoRoom` on null).
  Editor.tsx ~3285 hint: `placeSpare(d, 0, wordSet(d)) ? t2.place : s.spareNoRoom`.
- A2 `useAgain.ts`. Do NOT delete the copy at the moment of Undo: `first-photo.mjs undo` counts drafts in the editor after Undo and expects the copy still there.
  Delete it when the editor is left while the open post equals the copied one. `keepCopy` also returns `open?.id`, `open?.status`; push `{at, ...}` to a ref list after `kept`;
  in the unmount cleanup, for entries with `unchanged(c.at, now.current)`: `if (await saver.flush())`, `db.getDraft(openId)` exists with `tplId === c.at.tpl.id`,
  then (if copy status was 'saved', `db.putDraft({...rec, status:'saved'})`) and `c.undo()`.
  Left over: the app killed while still in the editor after Undo keeps both.
- A3 `Editor.tsx` ~1172: `swapAt` ref = `slide` set in `onSwap` when it starts waiting. In `useBack(swapping, ...)`: also `setSel(null)` if `slide !== swapAt.current`,
  or `seqOn && sel !== back && !pgs[slide]?.some((p) => p.slots.includes(sel!))` (a thumbnail can pick a photo that is off screen).
- A4 `undoToast.ts`: `undoToast` returns `() => { if (b.isConnected) hideUndoToast(); }`. `drafts/store.ts`: keep it from `deleteWithUndo`, call it in `commitDeletes` after the `!ids.length` return.
- A5 `qa/editor-v2.mjs`: not looked at.

## Then
Check at 360 and 412; `qa/first-photo.mjs` full, undo, pickrace; `qa/design-engine/swp-again.mjs a` (and `c`, it covers the copy); touch-mix W=360; tsc; `npm run build`.

## For the lead
- Seen on the way (not in the spec): on a spare thumbnail (72 px) the ✕ touch area (44 px) covers the upper right quarter **including the centre**, so a tap in the middle drops the photo. Needs a layout decision; not changed.
- A1 wording: "No empty spot: remove a photo or add a slide first." is the existing string, but on Tips adding a slide does not help.
