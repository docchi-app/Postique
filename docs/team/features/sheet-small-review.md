# Review: Save sheet leftovers (join/sheet-small at f97c680)

**Verdict: go live. No must fix. Two should fix, both one-line changes; they can go in first or follow.**

## Should fix
### 1. Job 6: one photo's thumbnail goes to the wrong slide ("2026 in twelve frames", photo 5)
- Repeat: open the design, add 12 photos, go to slide 3 (photo 5 fills slides 3 and 4), tap thumbnail 5.
- Saw (360x800): the strip leaves slide 3 and lands on slide 8, the page with all twelve small photos. Same from slides 1 and 4.
  The photo is picked on slide 8, and the outline shows there.
- Why: `slotQuads` lists only the spots a photo can be dragged in, when it has any. The big picture over slides 3-4 cannot be dragged, the small one on slide 8 can.
- Smallest fix: `photoSlides` asks for all spots, not only the draggable ones (a second argument to `slotQuads`; the outline keeps the old list).
  From slides 3 and 4 the strip then stays, and from elsewhere it goes to the big picture. No outline shows on slides 3-4, as before this branch.
- I tried "all spots" (patched in the browser) on all 21 fixed-page carousels, 40 layouts, 167 photos: this case is put right, no other changes.
- Add this design to the `tray` check; it only knows Three lights.

### 2. Job 1: on a short screen the line about the failed video is out of sight
- Repeat: 360x560 (a small phone with the browser's bars), carousel, Save, Cancel after the first file, "Make a video too", make it fail.
- Saw: "Something went wrong. Try again." sits at y 571-590 of 560, so nothing seems to have happened. At 360x640 the line shows (610-628) but Share and Download are below the edge.
- Why: the scroll runs while the loader is still up (`held`), when there is no Share button yet, and it does not run again.
- Smallest fix: add `making.shown` to that effect's list in `ExportSheet.tsx` (`[failed, videoFailed, saving.shown, state]`).
  Tried in the browser: the line is then at 473-492 of 560.
- The `videofail` check runs at 360x800 only, so it cannot catch this. Give it one short screen.

## Notes (no change needed)
- Job 5: two taps on ✕ 120 ms apart while files are written: the first cancels, the second closes the sheet. 1 file was saved, and nothing was written after it.
  The remaining files are only gone from the sheet; Save makes them again. A tap outside the sheet and Back still do nothing while files are written; only ✕ cancels.
- Job 6, shoreline "shore-4", photo 4 (on a join): goes to slide 3, which shows a little less of it (12 to 18) than slide 4. Read off the audit, not looked at.

## Proved by running
- Job 6, all fixed-page carousels (small script): no photo is without a slide; photo 5 above is the only clearly wrong one. A before/after "split" photo was flagged by my script, but slide 1 is its own slide.
  What the live picture noted for taps is identical before and after the off-screen drawing.
- Job 6 in the editor (2026 in twelve frames, Before / after, Three lights at 360x800; 19 photos in a post from photos at 390x844): the pick is never lost.
  A second thumbnail tapped 60 and 150 ms after the first, with the strip still turning, wins: right slide, right photo (also at 300 ms on Before / after). A tap on the picture after a turn picks the photo that is there.
- Job 6 cost at 6x slower CPU: longest pause per thumbnail tap 490-589 ms on the 13-photo design; a tap on a slide number there takes 508 ms.
  Three lights: 423 ms with the drawing, 397 ms for the tap that only lets go. So the drawing adds little. Posts from photos do not use it.
- Job 1: Download after a failed video wrote exactly the 6 files left of 8, no doubles, and the line went away.
- Job 5: Back while writing does nothing; ✕ then cancels; Download afterwards writes the rest once; Back then closes to the preview.
- The new checks can fail. Run against main's code: `xcancel`, `videofail`, `reelwait`, `silent`, `double` and `tray` all fail on the lines that matter.
  `tray` was cut off by my time limit after its fixed-page lines had failed.

## Only read
- Job 4: Cancel, then start again before the song question is answered: the first run stops, the second makes one video. Nothing is saved after Cancel.
- Job 1: retry and "Try again" clear the line. Old pictures stay in memory while the video is made, as on main. The sheet makes one draft's files, so results of two choices do not mix.
  A Reel whose remake fails now keeps its old video with the line; main showed only the error.
- Job 2: the time is taken from the tap itself, so a slow phone does not let the second tap through; presses with no click count (keyboard) pass.
- Job 6: a tap in swap mode does not turn the strip; undo is not touched; single posts and stories return at once. Picked words are let go when the strip turns, as for a tap on a slide number.

## Not checked
A real phone, the Android app, iPhone, a screen reader, the emulator smoke test, Hindi, a picked text followed by a thumbnail tap, the "All photos" grid by hand, the draft after a cancelled save.
I did not rerun the builder's checks on this branch.
