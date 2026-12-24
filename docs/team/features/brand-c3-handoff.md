# C3 opening a template: handoff (third session, stopped at the token limit)
Branch `feat/brand-c3`. NOT ready to merge: see "Left".

## Built this session
- Header (Back arrow through `requestLeave`), name and tools from 140 ms, 220 ms fade: `OpeningShell` in `Editor.tsx`, `.arv-page` in `arrive.css`, above the veil. Before 140 ms the arrow is hidden and a press there does nothing.
- Way out: page and light fade 220 ms, the cover stays whole for 120 ms, then fades 120 ms over the editor's picture. No 560 ms wait.
- The cover lands on the editor's real picture: `fit()` in `arrive.tsx` measures at landing and again after the layout settles; the editor's 340 ms grow is off under a cover (`applyScale`).
- The preview starts as the finished picture under a cover (`head` in `LiveCanvas.tsx`), not from an empty page. So the intro does NOT play after opening from a card (not reels with a beat).

## Tap to settled, ms, median (number of opens), alternating runs of 3, nothing else running
- cr-newin 1x: main 748 (6), branch 746 (6)
- cr-newin 6x: main 1756 (6), branch 1644 (6)
- d-just-one-photo 1x: main 721 (9), branch 685 (9)
- d-just-one-photo 6x: main 2276 (9), branch 1778 (9)
- ticket 1x: main 751 (9), branch 667 (9)
- ticket 6x: main 2299 (6), branch 1810 (6)

## Checked (`leave.cjs`, 4x slower)
- Before the cover's last fixes: Back at 0, 100, 250, 500; phone Back at 250; double tap; slow network. After them: arrow at 0 and 100, double press on the arrow, unfinished draft of the same template and drafts row (left at 0, 250, 500: one draft, words kept). `arrow@250/500`, Back, `dbl` and `slow` need one more run on the last commit.
- Frames: `qa/brand-c3/shots/frames.jpg`, rows: carousel 320, story 412, Creator 360, carousel 390 at 6x, story 390 reduced motion.

## Left
1. Carousel card that shows slide 2 when tapped: the cover is slide 2, the editor opens on slide 1, so two pictures mix for about 120 ms. Fix: draw slide 1 on the cover, or open the editor on that slide.
2. Reduced motion, first open: the cover keeps the guessed size and shows as a double picture in the fade. Better: just fade it with the page.
3. The name in the header moves at the handover (the editor has undo, redo and replay beside it): two names mix for about 0.2 s.
4. Not run: build:native, back.mjs, slowcancel.mjs, drafts-back.mjs and other qa scripts (compare with main), /simplify, /code-review. Reels row, Templates for this song, frames of going back to Home not looked at. A Creator draft shows no tools until it is read.
5. Creator's cover starts late on a slow phone: `make` in `CreatorFeed.tsx` reads photos and builds the post before `openNew` pushes the history entry. Starting it in the tap is not small (Back needs something to cancel). A tap older than 500 ms gets the old screen transition.
6. The loader's screen reader words are inline in `App.tsx` (`bringForward`); English only (D-124).

## How to run
`npm run build`, serve `dist` on 4602, main's on 4603. `leave.cjs <url> arrow@250,back@0,native@250,dbl,dblarrow,slow,resume,drafts [cpu]`, `frames.cjs <url> <id> <out> <cpu> [w] [h] [rm]`, `time.cjs <url> <cpu> <id> [opens]`.
