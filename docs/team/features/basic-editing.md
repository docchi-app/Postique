# Basic editing: plan (D-101)
Mockup: `mockup.html` beside this file. Paths are from the app root, checked at 48359b1e. "Lab" = a dry run over all 73 templates with a line break typed into every field.

## 1. How it works today
- **Enter does not work, for two reasons.** (a) `src/ui/Editor.tsx:1531-1557`: most fields are a one-line `<input maxLength=40>`; the few `multiline` ones are a textarea whose onChange does `.replace(/\n/g,' ')`. (b) Below that, `fitFont` (`engine/draw.ts:167`) measures the whole string as one line and `paintText` (`engine/text.ts:390`) ends in `ctx.fillText`, which draws a line break as a space. `wrap()` (`draw.ts:111`) and Creator `txt()` (`templates/creator/kitdraw.ts:123`) already obey line breaks.
- **Lab, by field.** Fixed by one engine change: 198 fields in 59 templates. Already two lines: 111. Second line is cut to "…": 42 in 18 templates. Not visible in the default look or time, so not tested: 69 in 17 templates.
- **Cannot take a second line without own work:** cut to "…": w4-party-table, w4-superhit, w3-wrapped12, w3-threelights, w0-dump, w0-tips, w1-scrapbook, w1-trip, w1-besties, w1-birthday (age, wish), w1-beforeafter, w1-festive, shoreline, frames, cr-restock (+feed45), cr-prices (+status916). Drawn letter by letter: party-table name/age, wrapped12-reel year, flashcut, cover badge.
- **Room for line 2** among the 198: 134 have space below, 44 above, 20 must shrink the letters. Photos were not counted as obstacles.
- **Text place and size** are fixed by each template. `tapWords` (`Editor.tsx:1176`) finds the words under the finger by a dry run (`engine/safezones.ts:56`), then matches **by text value** to a field.
- **Photo place** has four choices only (auto, top, centre, bottom: `engine/crop.ts:138`, UI `Editor.tsx:1895`). Nearly every photo goes through `cover()` (`draw.ts:46`).
- **Fingers** (`LiveCanvas.tsx:548-690`): hold = compare, sideways drag = next slide, tap = select. No pinch. **Undo** is one step, slides and photos only (`Editor.tsx:607-650`).

## 2. What the person gets
- **Move words:** story: drag the words. Carousel: tap first, then drag (an untapped sideways swipe still changes slide). Snaps to the middle and to its own line. Words over other words: a short note, never a block.
- **Size:** pull the corner, pinch, or slider with − and +. Never wider than the slide, never under the readable floor (26 px in the saved file).
- **Next line:** Enter makes a line. Or pull the side of the box and words wrap by themselves. Untouched words use free space below, else above, else shrink to fit. Once touched, letters keep their size and the box grows.
- **Line up:** left, middle, right. **Remove:** clears the words; undo brings them back.
- **Photo:** drag and pinch (1 to 4 times) inside its frame. Never leaves a gap; the cut-off part shows faintly while dragging; a note when zoomed so far it may look soft. The frame does not move. Manual place replaces the automatic face crop and travels with the photo on swap.
- **Undo and redo:** many steps, one per drag. **Put back:** per item, and "Put all back".

## 3. Against the owner's recording
| In the recording | Ours |
|---|---|
| Selected box, corner handles | First version: one corner, plus both sides for wrapping |
| Align left, centre, right | First version |
| Delete | First version ("Remove", in the sheet, not floating over the design) |
| Undo, redo | First version |
| "Aa" adds a new text box | Later, slice 5 (question 1) |
| Turn (rotate) words | Built 25 Dec: turn-words.md |
| Duplicate | Later, after adding text exists (adding text: not now, owner 25 Dec) |
| Format (font, colour) | We have Type and Colour for the whole post; per-word later |
| Nudge arrows, align to page | Not needed at first: snapping does this |
| Layer order, flip, justify, vertical align | Left out: easy to break a design |

## 4. One engine change for all templates
- **Data:** optional `edit: {v:1, place:{[layout]:{[field]:{dx,dy,s,w,al}}}, pan:{[slot]:{x,y,z}}}`. Offsets are from the template's own place. No edit = the same picture byte for byte. Kept per layout: switching look uses its own place, switching back restores yours.
- **Text:** one `placed` layer around the shared functions (`paintText`, `paintUnits`, `spaced`, `textBlock`, Creator `txt`). It finds the field for each drawn string, then moves and scales around the middle; animation runs inside that. `fitFont` measures the widest line; painters split lines.
- **Finding the field:** by value within the slide, longest first, then nearest to its own place. Unclear when two fields hold the same words (wrapped year, trip from/to/days, before/after labels, bestie a/b): those get a small `own(field, fn)` wrapper. A run over all templates lists which need it.
- **Photo:** one new input to `cropFor`/`cover`. The current crop choice is copied at `Editor.tsx:545`, `ExportSheet.tsx:159`, `drafts/snap.ts:26`, `creator/share/render.ts:73`, `photo.ts:103,202`, `doc/photofx.ts:44`: the new value must follow all seven. Own work: glitch, almanac panorama (`almanac.ts:259`), wrapped disc (`wave0/wrapped.ts:57`).
- **Rejected:** changing about 70 templates one by one; invisible marker letters (break spacing); counting draw calls (breaks in animation).

## 5. Special cases
- **Slide joins:** words stay in their own slide, 12 units from the edge. A photo across a join stays lined up, because it is one `cover()` call. Edits follow the slide when slides are reordered (body slides have stable ids).
- **Reels:** selecting pauses on the settled frame. The move sits outside the animation, so timing is unchanged. Words that show only at some moments need a time-aware dry run (slice 6).
- **Drafts:** add `edit` the way `reel` was added (`drafts/codec.ts:85,143`), with no version bump: old builds open the draft and ignore it, but lose the edit if they save. Also add to `sameEdits` (`ui/draftEdits.ts`).
- **Words on a sticker, ticket or stamp:** typing only at first; move and size are locked, with a note saying so. Later the shape moves with its words.

## 6. Risks
- Wrong words move (value match). Guard: the all-template run plus `own()`.
- Saved file differs from the screen. Guard: test the export against the preview for an edited story, carousel and reel.
- Finger clash: hold to compare and swipe must be off while something is selected.
- Found in the mockup: after a fast flick Chromium ignored the next tap for up to about a second. Cancelling `touchmove` on the canvas fixed it.
- Small phones: the sheet grew about 25 px. At 360x640 the post is only about 125 px wide; the build should shrink the sheet while dragging.
- Hindi and joined letters: scale the whole line, never split letters. Not tested yet.

## 7. Build order
1. **Enter and second line** everywhere: input, engine split, the 42 cut fields, test over all templates (including the 69 not seen).
2. **Photo drag and zoom** in its frame, Put back, drafts, export test.
3. **Words on stories:** move, size, side wrap, line up, remove, undo/redo, Put back, drafts, export test.
4. **Carousels and Creator:** tap first, slide limits, reorder.
5. **Add your own words ("Aa"):** drawn on top by the engine, so it needs no template matching; then duplicate and rotate.
6. **Reels and words on shapes.**

## 8. Questions for the owner
1. Add new text boxes at once, or after moving the existing words works? **Recommend: after (slice 5).** It reuses the same box and handles.
2. Move only the photo inside its frame, or the frame too? **Recommend: only the photo for now.** Moving frames breaks designs easily.
3. Keep words inside the area that app buttons do not cover, or allow them anywhere? **Recommend: keep them inside.**
