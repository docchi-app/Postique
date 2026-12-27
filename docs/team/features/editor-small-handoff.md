# Editor small bugs: handoff (branch fix/editor-small)

## Done
1. Keyboard closing on turn / swap: fixed in `measure()` (Editor.tsx). The width change on a turn reset the "full height", so the keyboard
   looked gone and the box was blurred; a swapped keyboard is gone for a moment. Now "gone" is believed after 500 ms, and a phone layout that
   would turn into the desktop one (412 on its side is 915 wide) waits until the keyboard is gone. Check: `qa/editor-small.mjs 360|412 kb`.
2. "Put back" cut on the right: four buttons were wider than the row at 360/390 (with 2+ photos). Narrower gaps and padding up to 400 px
   (`editor-v2.css`). Check: `qa/editor-small.mjs 360|390 putback` (red without the CSS). Hindi measured by hand at 360 and 390: fits.
3. "Remove words" half hidden: NOT reproduced at 360x640 (all cards in English and about 40 in Hindi, first 4 fields, selected by way of the
   text box; one Creator post). Not tried: selected by a tap on the picture, after moving words, 360x800. The `remove` check passes on main too.
5. "1 images": not reproduced; the save sheet's `slidesOutSub` already says "1 image" on main. `makeFiles`, `emptySpots`, `exportSoft` handle 1.
   `carouselSub` in i18n.ts would say "1 images" but nothing shows it.

## Left
4. "Sample photos" badge over words: not started. `.sample-chip` (styles.css), rendered in Editor.tsx near `sampling &&`; `homes` there holds
   the words' boxes (only while words can be placed).

## Runs
keyboard.mjs 360 single / carousel / creator: pass. touch-mix.mjs 360: every 360 case passed; the run's 412 half was cut off by my own time
limit (not run). tsc and build: pass. editor-small kb at 360 and 412: pass; putback at 360: pass (412 and 390 not run after the fix).

## Seen on the way
Single post, 360x640, half Photos sheet: the selected photo's buttons are below the sheet's fold (reachable by scrolling the panel).
