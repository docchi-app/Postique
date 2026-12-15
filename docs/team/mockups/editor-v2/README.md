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

## Owner decision (2026-12-15): A. Built out as "A, polished"
Page: the same Artifact (A first; B and C collapsed under "Earlier options"). Code: `dir=a` in `Editor.tsx`, `editor-v2.css` (section "Direction A, the owner's pick"). The Design DA fixes now run in A and C (`fx = isA || isC`); B is untouched.
- **Preview.** Top-anchored at one spot (y = 62 px, story), floor = 35 % of the screen height = 60 % of today's preview (today's is 58 % of the screen). Closed: tool bar only. Half: fixed 30 % (196 to 270 px). Full: stops at the floor (`--a-full`). The sheet is in the layout, never over the card. A fixed 46 px row under the card (↻, "Preview as" Story · Status · Reels, or the carousel numbers with pinned + and −).
  Story card, CSS px: 390×844 today 275×490, closed 366×651, half 233×415 (85 %), full 166×295 (60 %). 360×640 today 209×371, closed 261×464, half 151×268 (72 %), full 126×224 (60 %). 412×915 closed 388×690, half 264×469, full 180×320. Carousel (width-limited): 390 half 358×386, full 307×330; 360 half 279×300, full 233×251 (top moves up to 9 px). `tools/audit.mjs` prints every tool × height × screen and lists targets under 44 px (none).
- **Sheet.** Moves only from its header (drag, or tap to toggle; ⌃ / ⌄ button; grabber bobs on the first two opens). Strips pan sideways, the body scrolls vertically. Android back: full → half → closed → leave prompt. Status (coach, hints, Undo) lives in the sheet header, or in a strip above the bar when closed.
- **Photo grid** (Photos, full): every photo and the spares; ‹ › move, Crop (Auto / Top / Centre / Bottom), Replace, Remove (+ Undo). Photos half is the strip with "All photos".
- **How to use / format.** `?` in the header opens today's guide inside the sheet; a coach line shows twice per phone (`postique.coach`) with dashed pulses on photos and words. "Preview as" row (tap again to turn off).
- **Look at half** has Layout | Filter chips so the strip fits; Colour and Type stay separate tools (5 in the bar).
- **Speed** (`tools/perf.mjs`, 360×640, 3 runs, vsync-quantised, editing p50 / p95): 4× today 33.3 / 50 to 66.7, A 16.7 / 33.4 (target <50 met). 6× today 50 to 66.6 / 83 to 133, A 33.3 / 66.7 to 83.3 (not met). Caveat: A's card is smaller while a panel is open (151×268 against 209×371).
- **Not done:** the card resizes after release, not during the drag; no drag-reorder in the grid; Undo is one step; nothing tried on a real phone or keyboard.
- Tools added: `audit.mjs`, `shootA.mjs`, `videoA.mjs`, `smoke.mjs`, `drag.mjs` (card/sheet gap during a drag), `pull.mjs` (touch pull-down), `longframes.mjs` (long frames on a detent change).

### Round 2 (Design DA on fae8bc9)
- Carousel row: active chip scrolls into view, edge fade; under 380 px wide ↔ lives in the sheet header.
- Drag: clamped to the next detent (6 px rubber-band), the card scales down with the finger, flick = last 3 samples projected 200 ms, closing from half needs >60 px or a fast flick, pull-down on the body at scrollTop 0 drags too. Gap card/sheet during a drag: 2 px minimum (360×640 and 390×844).
- Full detent: floor 0.35 of the screen (60 %), 0.377 under 390 px wide (65 %: 136×241 at 360×640); on a story the Preview-as row steps aside at full and ↻ moves to the header (sheet +46 px: 419 at 390×844, 269 at 360×640); photo actions are a footer under the grid; selected tile scrolls into view.
- Detent change: card keeps its canvas size and glides with a CSS scale, canvas re-made in idle time; Look pieces keyed so they stay mounted; dock blur off. Long frames (8 toggles, 360×640): 4× median 33 / worst 117–133 ms (before 33 / 150); 6× median 67 / worst 183 (before 100 / 150). First open of Look at full still has one long frame (mounting the Layout thumbnails).
- Mock: no Done bar on the drawn keyboard in A, ✓ in the field row; 360×640 phone switch on the page.
- Not done: crop editor with drag and pinch (the engine has only four crop biases).

## Earlier recommendation (superseded by the owner's pick)
C, built on B's dock. Kept as an earlier option on the page.

## Decided by the lead
Save wording; 0.8 s words replay start (a guess; `textAt` per template later); C's Look grouping.

### Build notes (after the owner approved A)
Artifact section "Build notes" (top of the page): header without Save (back; Preview, ↻; autosave status by the title: Saving… after 600 ms, Saved ✓ fading after 1.5 s, amber Not saved opens Free up space), the full-screen Preview screen, and the spacing sheet (tokens 4/8/12/16/20/24/32, 16 px gutter, row heights, before/after). Drawn in HTML in `artifact/index.html`, not in the prototype code.
