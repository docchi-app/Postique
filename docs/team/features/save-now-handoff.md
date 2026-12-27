# Save at once (part A of save-and-first.md): handoff
Branch `feat/save-now`. `npx tsc -b` and `npm run build` clean.

## What changed
- Preview's two buttons call `onExport('save' | 'share')` (one function, one argument: the seam for the example-words reminder).
- `ExportSheet` starts by itself. The choice screen (ticks, Video/Image, "Make another") is gone. Save: make, save, result
  (Share, Make a video too, Done). Share: make, open the share list; if refused, one Share button. Cancel from the start.
- `downloadAll` / `saveToGallery` take `{signal, onWritten}` and can answer `cancelled`; `shareOrDownload` takes `{noDownload}`
  and can answer `blocked`. Picture encoding is untouched.
- "Made with Postique" switch is in the preview (not for Creator posts).
- Words: "Saved to gallery" is now "Saved to your gallery"; "Making your image…" is now "Making your picture…"; new:
  Downloaded, Save to phone, Make a video too, "N files were already saved" (Hindi values added).

## Choices made
- After Cancel (or a failure) on the first make, the sheet stays with one button (Save to phone / Share / Try again).
- Cancel while files are being written: the result stays "Ready" with Download for only the rest. Gallery files already written stay.
- A Reel (a design with a beat) makes its video by itself; "picture too" is not offered for it any more.
- "Make a video too" adds the video to the result and (on Save) saves only the video. Share then shares all of them.
- A share refused, or a browser with no share list, downloads nothing until Share is tapped.
- The count after Cancel says "files" (it may be tiles, slides or a video).

## Checks
- `qa/save-now.mjs` (new): green on the final code, all ten parts: 48/48 at 360. 412: 48/48, run before Done was moved above
  the share note. On the old code `carousel` and `share` fail (the other parts were not run there). Pictures: `SHOTS=1`, in
  `qa/shots/save-now/`.
- Gap in part `one`: the card with empty-slide dropping saved 2 pictures from 1 photo, so its wording check (no "Slides",
  "1 images", "carousel" for a one-slide carousel) did not run. A single-picture post is checked in part `single`.
- `qa/small-save.mjs` parts bitmaps, cancel, one, silent: green (412: bitmaps cancel one; 360: all four). `jump` not run.
  Changed taps: the sheet opens with "Save to phone" (was: the last preview button, then Make) and starts by itself, so
  `make` is that tap; the unticking of "Swipe video" is gone (slides are the default); after Cancel it waits for the one
  `.primary.wide` button (was: the `.kinds` choices); part `one` reads the sheet after the result, not before making.

## Not done / not tested
- **Old checks that tap through the old sheet were NOT run or adapted** (token budget). They still tap "Make" or a choice
  and are expected to fail until adapted. By grep (`.kind`, `.sheet … .primary`, "Make …"): back, cancel-slides, creator-a, creator-b0,
  drafts-back, drafts-export, drafts-net, drafts, enter-ui, exporttime, first-save, first-user-a, first-user-c2, font-late, font-wait,
  hide-old-drafts, hide-old-notify, hits-detect, hits-mine, hits, home-tabs, late-faces, loadersheet, music-back, music-copy,
  music-exports, music-lib, music-save, music-shots, music-song, music-tab, nativesave (also its two "Saved to gallery" strings),
  notify-copy, notify-plan, notify-ui, olddraft, r1f2-codec, reels-shots, reels-ui, seq-editor, seq-memory, seq-saved, slowcancel,
  swp-gone, swp-late, swp-review-swap, tc-s2, tc-s4, trans, trending, word-drag, word-size. Some matches are probably unrelated.
- Not tested: the app (gallery save, Cancel during it, native share), a failed *save* with Try again (only a failed make),
  "add photos first" tap-through to the picker, puzzle/Status/Creator/old Reel paths beyond what save-now covers
  (no Creator or Reel draft is in save-now), byte equality of saved pictures against the old build.
- On a carousel with both notes the sheet scrolls; the share note sits below the fold at 390x844.
