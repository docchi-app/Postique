# Small faults, round 3: review

Verdict: **fix first** (item 1 only). Items 2 and 4 can merge as they are. Reviewed: 604dad7 against main, dev server, Chromium.

## Faults, all in `src/ui/useAgain.ts` (the check at app start)
1. **MUST. A tap on the copy just after the start opens a post without the person's photos.** After Undo and a reload, both cards show, then the copy goes: 0.3 to 0.4 s later at full speed, 4.8 s at 6x CPU slowdown. A scripted click on the second card the moment it showed opened the editor with "Sample" photos, and that post was then stored with 0 photos, unedited. At 6x slowdown no editor had opened after 8 s. Cause: `editors` counts only editors on screen, not a draft being read (`opening` in App). The original stays whole; what is typed into the empty one goes into the wrong post.
2. **SHOULD. A second tab deletes a copy the first still counts on.** Tab 1: words, Another design, Undo, editor left up. Tab 2: open the site. Tab 1: Redo, or Another design. Only the new design is left: the first design is gone from Drafts, without a word. Main keeps both. The cause: `editors` is per tab, and tab 1 makes no second copy because it believes the first is there. Needs two tabs, so rare; the typed words and 5 photos were still in the new design.
3. **NIT. A damaged list breaks Another design.** `postique.twins` = `null`: the design does not change, and the press leaves an extra copy. By reading, `{}` too. `[null]` does no harm to the button but is never cleared, and stops the check for notes behind it. `Array.isArray` and a check of each entry would do.

Idea for 1 and 2: do the removal before Home first reads the drafts (as `drafts/last.ts` is finished in `db.ts`), and only when no other tab has an editor up (a Web Lock held by the editor).

## Tried, held
- Before the start: words changed in the original, a photo of it missing, the original deleted: the copy stays, its note goes, nothing comes back. Copy marked Saved: one post, marked Saved. 25 dead notes in front: cleared.
- Undo cover: 358 x 54 px, gone in every run; a swipe begun on it scrolls as far as without it (225 px); keyboard Undo has none. Undo tapped while the line slides in puts it about 5 px low: harmless.
- `wordAt`, 130 designs, 287 pictures with example words: only 9 word fields answer in new places (Window seat, Nothing planned, one Cover badge), none inside another field's box.
- New checks, main / branch: gap fails / passes; double Undo fails / passes; "after Undo and a restart" fails / passes. The other new lines pass on main too: they are guards. No old check was weakened.

## Read only, or not checked
- Storage full: read; the note is not written, so both posts stay.
- Start time: read; no notes, no work. With notes it reads the original's photos. Not measured.
- `wordAt` with moved or turned words, stickers, a person's own text: read only.
- Not checked: a real phone, the Android app, other scripts than Latin.
