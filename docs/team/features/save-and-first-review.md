# Review: save at once, calm first design, example words
`feat/save-and-first` at ffee0254 against main at 69b137a6. Browser runs at 360x800, dev servers. PROVEN = run; READ = code only.

## MUST FIX
1. **Pictures that were never saved are reported as saved.** PROVEN on the website, NEW. READ for the app (same lines).
   Steps: carousel, Save to phone, Cancel after 2 files (or a save that fails on file 3). The sheet rightly says "Ready" with Download
   or Try again, and also offers "Make a video too". Tap it: only the video is saved, then the title says "Downloaded", the
   Download button is gone, and the other pictures were never written.
   In the app a failed save leaves nothing in the gallery, so there the title "Saved to your gallery" would cover the video alone.
   Cause: `src/ui/ExportSheet.tsx:296` clears all of `pending` after saving only `files` (line 489 passes `res`). Line 276 has the same
   fault: a Cancel while the video is saved replaces `pending` with the video's rest. Take out of `pending` only what was written.

## CAN WAIT
2. A video that fails hides the pictures: only "Something went wrong", Try again and ✕ are left; Share, and Download for pictures not
   yet saved, are gone. PROVEN, NEW. `ExportSheet.tsx:497`. Closing and saving again downloads the first files twice.
3. A double tap on Save to phone can land on "Change them": the reminder closes and the person is in the editor. PROVEN once at 150 ms
   between taps (not at 60, 250, 350), NEW. Nothing is lost. `ExampleWords.tsx:37`: ignore taps for the first ~400 ms.
4. Cancel in the moment before an own song's cache check answers does not stop the video: `start` goes on to `make`. READ, NEW,
   a few ms wide. `ExportSheet.tsx:377-381`.

## The 16 bytes after a Cancel (question 2)
Not a leftover of the cancelled run. In "video 500 ms" the pictures compared were made BEFORE the video was started: a cancelled video
keeps `outs` as they were (`ExportSheet.tsx:407` and `:493`), and the test's second save makes only the video. So that line compares
two ordinary, uncancelled saves of two fresh pages. Each make also has its own canvas and its own photo copies.
Tried: fresh page, 7 photos, save straight away. 15 goes here (11 of them with the CPU slowed 1, 2 or 4 times) and 5 on main:
all the same bytes, and main's equal ours. Slides cancelled at 50, 400, 1000, 1800 and 2600 ms, then saved at once: 5 of 5 the same bytes.
The cause of the one red go was not found and it was not seen again. It is a rare difference between two ordinary saves, 16 bytes in
about 1.08 MB; whether it can be seen by eye is unknown. If it returns, keep both files and compare the pixels.

## Checked, no fault
- Same bytes as main: design carousel (6 pictures), puzzle with the mark off (6 tiles). Single, one-slide posts and drafts written by main:
  not run again, taken from `flow-checks-4.md`.
- Double tap on Save to phone with no reminder: one file, six goes. Back while pictures are made: the sheet stays.
- Website: after Cancel or a failure part way, the files already written are not in the rest. App (READ): a failure removes the files of
  that try, a Cancel keeps them and only the rest is pending.
- Time: nothing is made twice. Whole trip on the same post was 12-14 s on main and 14-16 s here on a shared machine, tap paths differ:
  no verdict from that.
- Reminder: 58 templates on Home, no price, number or handle of ours missed; none asks when every word is the person's own.
- One-photo order: unit test 3/3 (READ: only the last tie-break changed, faults come first, two or more photos keep main's formula).
  Example-words unit test 11/11. `tsc` clean.

## Not checked
The app itself (gallery, native share, background and return), Reel drafts, keyboard, 44 px, 360x640, 130% text, "Change them" on each
kind of post, first design staying after opening, watermark on with puzzle tiles.
