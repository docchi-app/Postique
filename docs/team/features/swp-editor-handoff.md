# Start with your photos, slice S6 (editor): handoff, built and tested
Branch `feat/swp-editor`. App.tsx, Home.tsx and StartPhotos.tsx untouched.
**Built**: `src/ui/useAgain.ts` (the three jobs), buttons and line in `Editor.tsx` (`swpButtons`, `swpLine`), CSS at the end of `editor-v2.css`,
`startOver()` in `history.ts`, `again.line` on the draft (the first arrangement's own line).
**How it works**
- Designs: one ring per pick, the design on screen first, then the engine's list. A changed pick makes a new ring. Undo needs nothing extra.
- New draft (a hold, or words typed, moved or resized): the first post is saved as a COPY under a new id, then the open record goes on as the new design.
- The copy has new File objects on purpose: stored photos belong to one draft and go when it is deleted. Two drafts must never share a File.
- The copy takes over the status of the open record (found by its photo ids), so a copy of an exported post stays "Saved".
- Edited, or left, while the copy is written: exactly that copy is deleted (by the id made for it) and the open post goes on with the edit. Opening the new draft anyway would lose the edit.
- Storage full: no new draft, nothing changes, toast "Your phone is out of space...". An empty slot is filled by Arrange again.
**Tests**: `node qa/design-engine/swp-again.mjs [a,b,c]` (own server, under a minute; `SHOTS=folder` for pictures; c runs in the real app).
All ok, as are swp-draft, choose-faults, arrange, pages, line, again, tsc, vite build. qa/undo.mjs: all ok; the three failures known on main did not show up.
undo.mjs ran before the last change (buttons hidden while a photo is chosen), which only touches posts with a `pick`.
**Differs from the spec or look A**
- Half sheet: with a photo chosen the two buttons are hidden, its own actions take their place (together they were 28 px too tall). They are back when it is let go.
- No icons on the buttons: the app has no fitting ones. In the full sheet the buttons come after the grid, so one scrolls to them.
- Full sheet title: "Photos · 9/9" with "9 in, 5 not used" under it, which says "9" twice.
**Not tested**
- A real phone. "Your first one is saved" when the app is killed between copy and new draft (expected: two equal drafts).
- 1 photo with a real design: none is live on this branch, the test makes that state by hand. Stop, and cutting 25 files to 20, belong to Home (feat/swp-home); only the line for it was tested.
- The grey "No other order fits as well" and "No other design fits" were never seen on screen.
