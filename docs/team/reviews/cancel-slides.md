# Review: fix/cancel-slides (b568173) against main (f91bebe)

**Verdict: GO.** No MUST. Six LATER items; 1 to 5 are the same on main. Line numbers are the branch's.

## Answers
- **Copies freed?** Canvas copies: yes, on cancel, slide error and success; none was drawn after being freed or freed twice. With seven 4032x3024 photos,
  a failed slide leaves 0 photo copies (main leaves 7 of 2189x1642). Two gaps, both also on main: LATER 1 and 2.
- **Can a cancelled save finish late?** Not from the main Save. It only builds files in memory; the gallery, downloads and share sheet open from the result
  screen, which a cancel never reaches (`ExportSheet.tsx:365`). The draft kept its 7 photos. The silent copy is different: LATER 3.
- **Cancel, then save at once?** The old run cannot reach the new one: its cleanup runs in the same step that brings the start screen back, and each run
  has its own abort signal.
- **Other exports?** Puzzle tiles, single images and the Creator share path pass no signal to `exportImages`, so nothing changes for them. A Reel now also
  stops between photos.
- **Same files as main?** Yes: 5 slides and the swipe video (stub run) have the same hashes; 5 single images have the same byte counts.
- **Does the abort show as an error?** No message or toast. A real photo error right after Cancel does show: LATER 4.
- **Is the test honest?** Yes. On main the four "quick" checks fail (medians 1.2 to 3.1 s; branch 0.2 to 0.5 s), and a Cancel at 99% shows the result.

## LATER
1. `ExportSheet.tsx:199` `release` frees canvases only. A photo already small enough is kept as an ImageBitmap and never closed (seen after a cancel with
   1440 px photos); it waits for the garbage collector. The Creator path closes them (`creator/share/render.ts`, `release`).
2. `ExportSheet.tsx:183` if a photo fails while photos are prepared, the copies made before it are not freed (3 left when photo 4 failed). By reading: a Reel
   never frees its copies, also not when Cancel lands at `:349`.
3. `ExportSheet.tsx:253` silent copy: a Cancel after the video is made but before `downloadAll` is ignored; the file is saved and the toast says so. By
   reading: "again" (`:596`) stays tappable during a silent copy, and its `abort.current = null` (`:262`) can then disable the new save's Cancel.
4. `ExportSheet.tsx:372` a photo that fails right after Cancel shows "Something went wrong" instead of going back quietly.
5. `ExportSheet.tsx:530` slides only (video unticked) still has no Cancel button, although the code behind it can now stop.
6. `qa/cancel-slides.mjs` can fail by chance on a busy machine. One run gave a different slide 5 after a cancel. Main gives that same slide (same hash) with
   no cancel when the face finder is blocked; `settleFaces` stops waiting after 1.5 s. So most likely load, not Cancel; the cause in that run was not captured.

## Runs
| Check | Branch | Main |
|---|---|---|
| `tsc -b`, `npm run build` | pass | build passes |
| cancel-slides, timing part, 8 rounds | 9 of 9 | 2 rounds: 4 of 9 fail |
| cancel-slides, file part, built site | 14 of 15 (item 6); the failed delay passed when run again | not run |
| cancel-slides, file part, STUB=1 | 15 of 15 | cut off by my time limit; the no-cancel hashes were done and match |
| slowcancel | pass | not run |
| exports (VIDEO=0) | pass | pass, same output |
| creator-share | not finished: 65 ok, 2 fail | not finished: 40 ok, 1 fail |

creator-share: "B1 switching Video/Photo" fails on both. "D2 thumbnail" failed once on the branch while other tests ran, and not in a second branch run (40 ok).
My own probes (canvas and bitmap tracking, forced failures) are not committed.

## Not checked
A real phone or the Android app (gallery, share sheet, native transcoder and its temp files); Safari; real memory use; puzzle files compared with main (read
only); the end of creator-share; items marked "by reading" were not reproduced; Reel video bytes against main.
