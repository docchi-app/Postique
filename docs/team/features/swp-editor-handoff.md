# Start with your photos, slice S6 (editor): handoff, NOT finished
Branch `feat/swp-editor`. The builder stopped at the context limit: code is in, T11 and the checks by eye are not.
**Built**: `src/ui/useAgain.ts` (the three jobs), buttons and line in `Editor.tsx` (`swpButtons`, `swpLine`), CSS at the end of `editor-v2.css`,
`startOver()` in `history.ts`, `again.line` on the draft (the first arrangement's own line), `samePlaces` exported. App.tsx and Home.tsx untouched.
**How it works**
- Designs: one ring per pick, the design on screen first, then the engine's list. A changed pick makes a new ring. The next one is found by the design on screen, so Undo needs nothing.
- New draft (a hold, or words typed, moved or resized): the first post is saved as a COPY under a new id, then the open record goes on as the new design. App.tsx needs no change.
- The copy has new File objects on purpose: stored photos belong to one draft and go when it is deleted, so two drafts sharing a File would lose photos.
- Storage full: no new draft, nothing changes, toast "Your phone is out of space...". An empty slot is filled by Arrange again.
**Checked**: tsc, vite build, arrange 23, pages 7, line 6, again 6 (all pass), swp-draft.mjs all ok. Once in a browser, English, 7 photos: Arrange again (0.5 s), Another design.
**Not done**
1. T11 script (1 photo, second tap, 25 files, silent finder then Check again, hold after a replaced photo and after a spare tapped in).
2. The new-draft path was never run: copy saved, words with the same key carried over, no Undo, then delete either draft and reopen the other.
3. Check again, "Back to the first" with its line, grey buttons, Undo and Redo through the buttons, an answer dropped after an edit: never run.
4. Looks at 390 px, English and Hindi, half and full sheet: does the half sheet show photos AND buttons without scrolling?
5. qa/undo.mjs (needs a dev server on 5199) not run; `history.ts` was changed, so it must be. choose-faults.mjs not run.
6. Photos header "14 in, 6 not used" (`swp.photosCount`) and the two button icons of look A: not built.
**Known**
- A copy of an already exported post is stored as unfinished, not "Saved": the editor does not know the status. It may get a reminder.
- If the post is edited while the copy is being saved, no new draft opens but the copy stays in the list.
- Look A mockup: `git show origin/design/start-with-photos:mockups/start-with-photos/template.html`.
