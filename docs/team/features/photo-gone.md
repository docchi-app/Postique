# A photo that can't be read no longer stops saving

## The two faults
1. Remove a photo, delete the original from the gallery, tap Undo: every later save failed. "Not saved", new words were lost,
   and leaving said the browser does not allow drafts, which was not the reason.
2. A shared photo, no room for a draft, a second tap: two drafts got the same photo id. Deleting one took the other's photo.

## The fix for 1 (`src/drafts/queue.ts`)
- After a failed write the files themselves are read. Only one that can't be read, with no copy on the device, is left out.
  The words and the other photos are saved. A full disk or a blocked database behaves as before.
- The stored draft opens with an empty spot. The open post still shows the photo.
- The person is told once per photo: "The photo “…” can’t be read any more. Add it again, then save."
- The next write tries the file again. So does leaving, if the file can be read by then.
- A stored copy is never removed for this. A copy of the post (Another design) uses the stored copy of the same file.
- A deleted file can look like an empty one, and the database would store it. An empty file is never copied.

## The fix for 2
- A draft with no room is forgotten, and the photos copied for it are deleted (`saver.refuse`).
- A new photo's id starts with its own draft's id. Drafts already stored keep their ids.
- Two drafts that already share a photo come apart when the one that does not own the file is saved again.

## The check: `qa/photo-gone.mjs`
It uses a kept browser profile and picture files that it deletes. Run it on the dev server and on a built site.
- Dev server: 82 of 82 (old code 49 of 78). Built site: 62 of 62; five parts need the dev server.

## Not checked, and left open
- A real phone, Safari and the Android app. All runs were in Chromium.
- A full disk, a blocked database and a file that fails only once are stand-ins in the page, not the real thing.
- Drafts that already share a photo: if the draft that owns the file is deleted first, the other has already lost it.
- Saving to the phone (`original()` in src/engine/photo.ts) tests a file the same way the old code did. A deleted file
  that looks empty would give "could not save" instead of using the stored copy. Not changed.
