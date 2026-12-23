# Basic editing: Review DA (tip 5d8f7f98)
**Verdict: go after fixes, but this review is PARTIAL.** No STOP found in what was covered. The first-time-user walk (point 7) and all finger tests were NOT done; a fresh DA should do them before real users get this.

"Ran" = seen in a browser script. "Read" = follows from the code, not run on screen.

## STOP
None found in the covered part.

## FIX
1. **Adding a photo can throw moved words back to their own place, with no message.** `src/ui/Editor.tsx:205` (`applyAuto`), `src/engine/placed.ts` (`placeLayout`).
   - How: move, resize or wrap words while the layout is on auto, then add photos until the auto layout changes. Places are kept per layout, and the new layout has none.
   - Ran (`applyAuto` with 1 to 6 photos): the layout id changes in 8 templates. bento at photo 5 and 6; mosaic at 6; classic at 5; dump, magrid and strips at 4; scatter at 4 and 5; sidebyside at 3. That the words then go home is read from the code, not seen on screen.
   - Sees: the careful placing is gone after adding a photo. Undo brings it back, but also takes the photo out. Removing a photo can do the same.
   - Fix: once words are placed in the current layout, do not let auto change it; or copy the places to the new layout. At least show a note. The spec (3a point 7) covers a layout the person picks, not one the app picks.
2. **Creator: changing the number of items per frame empties undo.** `src/ui/history.ts` (the `x.now.d.tpl !== d.tpl` check), `src/engine/doc/compile.ts:215` (`withPerFrame` returns a new template object).
   - How: in a Creator post make some edits, then change items per frame. Read, not run.
   - Sees: both arrows go grey; neither that change nor any before it can be undone. Creator is a later slice, but its editor already shows the arrows.
   - Fix: compare `tpl.id`, not the object. Then check `sameEdits` (`src/ui/draftEdits.ts`), which also compares the object.

## LATER (read, not run)
3. A second "Words removed" within 6 s keeps the first one's timer, so its Undo offer goes early: the effect depends on `undo.label` (`Editor.tsx`, "return () => clearTimeout(id)" after `setUndo(null), 6000`). Fix: give each offer its own number. The arrow still works.
4. Photo zoom that starts with one finger and adds a second is two undo steps: `history.ts` counts every finger down as a new `press`. Fix: count only the first finger.
5. Carousel: typing while picked photos load splits "slides added" and "photos in" into two steps; the Undo offered then takes out the photos and leaves the empty slides (`Editor.tsx`, `hist.join(pick)`).

## Checked and fine
- **Video export, ran:** web export of `classic`, title resized to 30, wrapped, moved to (30, 330), compared with the drawn frame at frames 6, 15, 30, 96, 117. Average difference at most 0.08 of 255, no sampled pixel off by more than 48. Same for a Hindi title with joined letters.
- **Hindi wrapping, ran:** breaks fell between words only (क्षितिज / की यात्रा / और ज्ञान / श्री).
- **Speed, ran:** a size step on wrapped words took 1.4 ms at most on this machine (engine only, not a phone).
- **Read:** image, video, Creator share and Home card all start from `draftInput`; crop goes through `withCrop` in all. Damaged `edit` or `pan` is dropped field by field, never "can't open". A photo removed from the device and brought back by undo is copied again (`src/drafts/queue.ts:204`). Leaving during a word drag drops only that drag.

## Hindi doubts (for a native reader)
- Undo is "वापस लाएँ" (bring back) and Put back is "वापस रखें": close enough to mix up.
- "लाइनें एक सीध में" for Line up reads long and unusual.
- "ये शब्द अपनी जगह पर ही रहते हैं" says "stay in their place", not that they belong to a shape.

## Not checked
- Point 7: the walk at 360 and 412 as a new person. No screen was looked at.
- Fingers: drag, pinch, tap, page scroll, second finger, pointer cancel, keyboard open. Code read only.
- Native share and the Android app: not run. Saved image, Creator share and Home card: code read only.
- Unmoved templates against main: no pixel compare run by me. The template file changes and lines.ts were not reviewed.
- Old drafts opened for real; memory with 50 steps of swapped photos (each step keeps its own decoded photos; not measured); frame speed on a phone.
- Video: one template, Chromium only.
