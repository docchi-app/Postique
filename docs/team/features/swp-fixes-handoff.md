# swp-fixes: handoff (branch feat/swp-fixes, from feat/swp at e4455af)
Brief: the seven fixes for `swp-review.md` (branch da/swp-review), one commit each, in the order below.

## Done in code
1. **Export after a swap.** Real by reading: `markExported` used whatever draft was on screen when the share ended. Fixed in code with item 2 (same commit).
   NOT proved in a run: the script's `export` line stops at its button selector, on the old build too. Still owed: a check that fails before and passes after
   (hold `shareOrDownload` / the mock's share, tap B, let it end: A must be `saved`, B `draft`).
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
