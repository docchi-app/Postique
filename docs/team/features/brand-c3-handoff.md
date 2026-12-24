# C3 opening a template: handoff (fourth session, stopped at the token limit)
Branch `feat/brand-c3`, the opening (`feat/brand-c2`) merged in. NOT ready to ship: see "Open" 1.

## Built this session
- A carousel card that shows another slide: the cover fades to slide 1 in 120 ms early in the glide (`slide1` in `arrive.tsx`, `data-off` on the card's canvas).
- Reduced motion: no cover and no light, the page fades, the caption shows after 0.4 s.
- The header's name and button have the editor's exact place (measured equal at 320, 360, 390, 412; one template at 1200).
- The cover is fitted after the editor's layout settled: it no longer shrinks and grows on landing. Not slower at 6x.
- Back (phone or browser) while the cover is still up leaves; it used to close the tools under it (`closeTopOverlay`, `onPop`, `guardOverlays`). Main has the same behaviour just after the editor mounts.

## Checks, last code (4x slower for `leave.cjs`)
- Green: tsc, build, build:native, `leave.cjs` arrow@250/500, back@250, native@250, back@mount, native@mount, dbl, dblarrow, slow, resume; `back.mjs`, `drafts-back.mjs`.
- Red on main at the same place: `slowcancel.mjs` (line 34, `.mu-tile` never comes, so its real checks do not run). `music-back.mjs`: the first three red lines are the same on main; the rest not compared.
- Red, not explained: see "Open" 1 and 2.
- Frames looked at: slide 2 card (1x, 4x), reduced motion, back to Home (`homeframes.cjs`; the card restarts its intro from an almost empty frame, main too).

## Open
1. `leave.cjs drafts` is red: with an unfinished draft, open its row and press Back at 0, 250, 500 ms; the script then finds the editor still open and no draft row. Also red on the build before the c2 merge and the Back fix. On main the script stops for another reason (no arrow yet), so main is not comparable. It was green in the third session. Find out which press leaves the editor open, and whether it is the app or the script.
2. `opening-ends.mjs` crashed and `home-tabs.mjs` stopped at its set-up ("is not built"); reasons not looked into, main not compared.
   Also from the lead: (a) Creator's cover shrank and grew (large at 380 ms, small at 559, large at 639 in the old `frames.jpg`), at 320 wide a little too. The new fit after the layout settles should cure it, but Creator and 320 were NOT filmed again. (b) The loader's line still fades over the slide numbers (seen in `frames-4.jpg`, row 1, about 1395 ms): fade `.bl-under` before the page's fade starts, in `land()`.
3. Not looked at: Reels row, Templates for this song, Hindi header, reduced motion back to Home. /simplify and /code-review not run.
4. Decided by the lead: the intro does not play by itself after a card; Creator's late cover on a slow phone stays.
5. The loader's screen reader words are inline in `App.tsx`; English only (D-124).

## Built before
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

## How to run
`npm run build`, serve `dist` on 4602, main's on 4603. `leave.cjs <url> arrow@250,back@0,native@250,dbl,dblarrow,slow,resume,drafts [cpu]`, `frames.cjs <url> <id> <out> <cpu> [w] [h] [rm]`, `time.cjs <url> <cpu> <id> [opens]`.
`OFF=1 frames.cjs ...` taps a carousel card on another slide; `homeframes.cjs <url> <id> <out> [rm]`: going back to Home.
