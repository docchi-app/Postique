# Editor v2: pinned preview (branch `design/editor-v2`, throwaway prototype, never merged)

**Problem.** Today the preview sits at the top of a scrolling page. At 390×844, once you reach the Text controls the preview's top is at −332 px, and the animation has finished by the time you scroll back.

**Main deliverable: the Artifact page** (clickable phone mockups of all three, running this real editor; page source in `artifact/index.html`, app built with `npm run build` and copied under `app/`). Mock mode is `#mock=1&dir=a|b|c&tpl=dump|w0-dump|w1-festive&lang=en|hi`: sample photos instead of the picker, a drawn keyboard (`MockKeyboard.tsx`), a "Saved!" screen instead of the Save sheet.

**How to run.** `npm run build && npm run preview`, then `/?dir=a|b|c` (`?dir=0` = today's editor). Built on the real Editor (`src/ui/Editor.tsx`, `editor-v2.css`; `LiveCanvas` got `replayFrom` and `onTapAt`). Re-shoot with `tools/` (Playwright).

## Shared by all three (goals 1, 2, 5)
- **Never scrolls away.** Fixed shell: header (back · name · 3 progress pips · Save) / stage / dock. The preview is the widest 9:16 (or 4:5 strip, or puzzle) that fits the room left, and glides to its new size when a panel opens or the keyboard rises. Closed dock: 366×651 at 390×844.
- **Keyboard.** Words shows one box at a time (‹ ›), so the preview stays 218×388 at 390×544.
- **Every edit replays.** Words: 0.5 s after you stop typing, a carousel jumps to that slide and the animation replays from 0.8 s. Photo / filter / colour / type / layout: replay from 0.3 s. Tap a word on the preview: Words opens with that box focused. Tap a photo: Photos opens with it picked (an empty spot opens the picker).
- **Android back** closes the open panel first, then asks about discarding.
- **Hook (goal 4).** Pips fill as Photos, Words, Look are done. One nudge pill after each ("Photos in. Now your words ›", 6 s, never while typing). When all three are done, Save ✓ glows. Nothing is locked; Save is always in the header.
- 44 px targets, safe areas, Hindi labels (checked), carousel chips with + / − always under the preview, desktop ≥900 px = preview left, 440 px controls right.

## The three directions
| | A. Sheet with detents | B. Filmstrip dock | C. Guided dock (recommended) |
|---|---|---|---|
| Idea | Tool bar + bottom sheet of today's controls. Drag the grabber: half / full; tap the active tool to close. | Tool bar + one fixed-height horizontal strip. No sheet, no vertical scroll. | B's strip, but 3 steps (Photos · Words · Look) with ticks and a big **Next: Words ›** that ends as **Save**. Look holds Layout · Filter · Colour · Type. |
| Preview, Look open, 390×844 | 221×392 | 293×520 | 309×549 |
| 360×640, Look open | 150×266 | 178×316 | 194×345 |
| Best at | Big targets, all words visible, crop/swap in full detent | Biggest steady preview, fastest to scan | Finishing: always one obvious next move |
| Costs | Smallest preview; detents must be discovered | Small controls; words one at a time; no guidance | Colour and Type are one tap deeper; CTA repeats header Save |

## C after the Design DA review (A and B are now "earlier options")
Changes to C only (`isC` in `Editor.tsx`, `editor-v2.css`): keyboard at 360×640 hides the header and zooms the card to the edited box (rest dimmed); the active box is outlined in every state; steps tick on open-and-seen 1.5 s or any option tap (photos: add or "Keep samples"); no floating pill, the Next button pulses once, header Save is outline until 3/3; carousel: slide chips under the strip, pinned + and − (− always shown, says why when disabled), spare photos at the head of the photo strip, "See all" sheet for crop/swap, ↔ and safe-zone toggles moved out of the art; replay once 400 ms after the last change, ↻ button, reduced motion shows the settled frame; coach mark at most twice; dashed pulse on words (not photos); CTA reads Save after a word edit with photos in.
**Speed** (`tools/perf.mjs`, 360×640, 2×, headless Chromium, vsync-quantised): 4×, editing p50/p95 today 33.3 / 50–66.6 ms, C 16.7–33.3 / 50 ms. 6×, editing today 50 / 116.7, C 50 / 100. **p95 under 50 ms at 4× is not met** → keep as a build AC (spread filter work over frames, render the Look panel in pieces).
Not built: ❚❚ pause, photo pulse, the LATER list (swipe filter, hold to compare, global undo, draft on back).

## Recommendation
**C**, built on B's dock. It gives the largest preview and the only explicit "what next". Borrow A's full detent for Photos (crop, swap, spare photos) later. Prototype gaps: spare-photo list, add/remove undo UI inside strips, the how-to guide (a one-time coach mark replaces it), real keyboard testing on a phone.

## Decided by the lead
Save wording; 0.8 s words replay start (a guess; `textAt` per template later); C's Look grouping.
