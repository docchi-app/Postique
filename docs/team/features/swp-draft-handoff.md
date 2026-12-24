# Draft for "Start with your photos" (slice S3): for S5 and S6
Spec: `start-with-photos-logic.md` (M8, T10 without the buttons). Branch `feat/swp-draft`. No visible change.

**On the draft** (Editor.tsx `Draft`). Only posts with a `pick` have any of this; every other post passes through untouched.
- `pick: File[]` saved: the photos in picking order. New ones go to the end, removed ones leave it. `pick` present = show the two buttons.
- `held: number[]` saved: slots the person placed. `line: { row, n }` and `again: { k, shown }` are not saved; Undo and Redo bring them back.
- `again.shown`: the orders shown since the design opened, the first one first. Keep it there, not in a ref, or Undo and k disagree.

**The two functions** (`src/ui/fromPhotos.ts`)
- `openChoice(photos, choice, { line, again })` → a new draft. `photos` exactly as given to `chooseDesigns` (nulls too).
- `replaceChoice(d, photos, choice, { line, again })` → the open draft with that choice, for one `set(() => ...)` = one Undo step.
  Another design: its own words, colour, type; filter, strength, watermark and pick stay; no holds.
  The design on screen (Arrange again, Check again): only photos move; held slots keep photo and frame, whatever `order` says.
- `photosOf(d)`: the draft's photos in picking order, spares included. Ask the engine with these, then pass the same list on.

**Kept by itself** (`settle` in draftEdits.ts, around every `set` in the editor): pick follows the photos; a hold on an empty slot goes;
`line` and `again` go when photos, frames, holds or slides change, unless the change brings its own.
So give `line` and `again` as new objects each time. Words and looks leave them.

**To know**
- S5: `openNew` sets `savedDraft` to the fresh draft, so a post with photos is NOT saved until the first edit. S5 must start the save itself.
- S6: if a photo or draft changed while the engine worked, drop the answer: compare the draft it was asked for with `sameEdits`.
- S6, words typed or a photo held: use `openChoice` for the new draft; saving the first one before is not built here.
- S6, after a design change call `clearSlotState()`; Undo does so already.
- A top / centre / bottom frame choice is not a hold (the spec names only drag and zoom). It is lost when Arrange again moves that photo.
- "Put back" after a drag keeps the hold; Undo takes it away. A photo put in an empty slot by tapping that slot is held; photos that fill
  empty slots from a pick of several are not.
- The history starts over at any other change of template, as before.

**Test**: `node qa/design-engine/swp-draft.mjs` (own server, about 30 s). It does not cover by hand: a replaced photo, a spare tapped in.
