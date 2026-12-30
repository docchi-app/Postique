# A photo brought back with Undo is kept on the device

## The fault
Open a kept draft, remove a photo as the very first change, wait, tap Undo. The photo was back on screen but not on the
device. After a reload the draft showed one photo less and an empty spot.
The same happened to a photo added and removed again within a moment, then brought back.

## The cause
A write drops the files of photos the draft no longer shows. The save queue (`src/drafts/queue.ts`) then has to forget
that those were copied. It only did so for photos its own job had seen, and in these two cases it had never seen the
removed one. So Undo did not copy it again, and the draft listed a photo with no file.

## The fix (`src/drafts`)
- "Copied" is now noted per photo id (`codec.ts`), and each write says which ids it dropped (`db.ts`, `putDraft`).
- The record goes in together with any of its files that the database does not have, in one step. This also covers a
  second tab, or a draft removed and then written again.
- A picture is stored only on the exact state it was made from (`setSnap`). Before, a newer picture could stay on older
  words when two tabs were open. Every normal save makes the picture and the record from the same state.

Nothing on screen changes, and the stored form is the same: saved drafts open as before.
A draft that already lost a photo this way stays as it is. The file is gone and cannot be brought back.

## The check: `qa/photo-undo.mjs`
It reads the files in the database, not only the screen: remove first then Undo and reload; Undo before the write; Undo
twice; several photos; Redo; add then remove at once; Undo during the write; files lost behind the page; the picture.
Run it on a built site AND on the dev server:
- Built site: 43 of 43 (old code 32 of 43). The dev server writes a draft when it opens, which hides the reported case.
- Dev server: 53 of 53 (old code 44 of 53). Three parts need the dev server.

## Not checked
- A real phone, Safari, and the Android app. All runs were in Chromium.
- Two real tabs side by side: the check deletes the draft from the database behind the open page instead.
- "Another design" copies and spare photos have no new check of their own. They go through the same write.
- If a picked photo was deleted from the gallery and its copy is also gone, the write now fails and says "Not saved".
  Before, it saved a draft with that photo missing. Not tried.
