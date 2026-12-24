# swp-fixes: handoff (branch feat/swp-fixes, from feat/swp at e4455af)
Brief: the seven fixes for `swp-review.md` (branch da/swp-review), one commit each, in the order below.

## Done in code
1. **Export after a swap.** Real by reading: `markExported` used whatever draft was on screen when the share ended. Fixed in code with item 2 (same commit).
   Proved: `qa/swp-late.mjs`, case `export`, fails before and passes after.
2. **M1.** App.tsx: `Post`, `edit`, `later`, `editStored`, `endPost`. Every Editor edits through `edit(shownPost, fn)`. On screen: plain setDraft. Left or leaving:
   the change waits, then goes into the stored draft. `reading` / `writing` keep a draft from being read and written at once. A post left before its first edit
   becomes a draft if there is room. "Don't save" and Discard: nothing is written.
   `qa/swp-review-swap.mjs`, line `late`: before B 0 to 3, A 0; after B 0, A 3.
3. **M2.** App.tsx: the opening screen is not shown while `cap` is up. Line `full`: button "covered by the opening screen" before, "free" after.
   Back still answers the question with "do not save", then "Discard your changes?" (as on main). Not run: answering it with Delete, then the tapped draft opening.
Also: `keep()` forgets the id of a draft it deleted (changed and changed back), so a post that stays gets a new draft at its next edit. Not run.

## Not run for M1, worth a check
Tap A again while its photos still open; plain Back to Home while photos open (now kept in the draft, new behaviour); Replace; a song; Discard while photos open.

## Left
4. **S2.** fromPhotos.ts `replaceChoice` (the line that keeps filter, strength, watermark): carry `reel`. useAgain.ts `other`, the `openChoice` route for typed words or
   holds: `made` has no `reel` either, nor filter, strength, watermark (check whether that is meant). Length: `lengthFits` in ui/reels/reel.ts, fall back to `short`
   as `useSong` does. Then history.ts `restore` should give Undo back exactly. Test: `qa/swp-review-song.mjs` on da/swp-review.
5. **S1.** StartPhotos.tsx: `again: { k: 0, shown: [first.order], line }`. Test: `qa/swp-review-flow.mjs` on da/swp-review.
6. **S4.** Not looked into. undo.mjs:202 `input[type=file][multiple]` also matches Home's picker (`data-start-photos`): add `:not([data-start-photos])` everywhere in that file.
   Then look at `offerUndo` and the effect that clears `undo` when `!sameEdits(d, undo.base)` (Editor.tsx, about line 655) and at `hist.gather`.
7. **S3.** The `note` word in the look-again design json: move it up or left, clear of "Made with Postique"; check Hindi and Hinglish.

## Checks
Run: `tsc -b` and the app build pass; the swap script as above. Nothing else on the brief's list has been run yet.
App build: `PQ_COMMIT_TIME=1 npm run build:native`, serve with `npx vite preview --outDir <copy of dist> --port <free port>`.
qa/swp-*.mjs from the brief are not at the top of qa/ on this branch: find them first.

## Items 1-3: settled in the third session
Evidence: `qa/swp-late.mjs` (new cases, prints every draft before and after). At e4455af the late photos, song, Replace and the "Saved" mark all went to the tapped draft.
- Back was never broken: one browser back only closes the open tool sheet, on 60bab9f too. The script's `back` now presses until Home. `drafts-back.mjs` 26 of 26 on both.
- The 3 cases that "never started" start now that a failed case closes its page. "Still editable after Back" was the script reading the wrong field.
- Real bug found and fixed: a photo that landed while the share sheet was up made the changed post "Saved". Now only what was shared counts (`markExported(p, was)`).
- Kept, each with a case that fails without it: `onlyIfThere` (deleteRace, exportDelete), `saver.waiting` (typing), `openedAgain` (againFixed), `sameEdits` on a late edit (brokenFixed),
  room made by "Saved" drafts (fullSavedFixed), no second photo-less draft (songAgain), the tapped draft deleted at the question + `stay()` in finally (capDeleteTapped).
- Taken out, nothing failed without them: hand-over in `keep` and `nothingToKeep`, `writing` set to a new id, `dropped: true` in `endPost`, waiting for any closed post.
Run it in groups side by side: `node qa/swp-late.mjs <url> back,reopen`; two pages each.

## Extra item from the lead (after items 1-3): another session has it, branch feat/swp-gone
N2 in `git show origin/da/swp-review-2:docs/team/features/swp-review-2.md`. A photo deleted from the gallery while its post is open makes every export fail ("Something went wrong. Try again.").
Fix: photo.ts about line 104 falls back to the draft's stored copy; with no copy either, the message names the real problem (reuse an existing one if it fits). Add a check that fails before and passes after.
