# C3 opening a template: handoff (fifth session)
Branch `feat/brand-c3`, the opening (`feat/brand-c2`) merged in. "Open" 1 and 2 of the fourth session are solved: both were the scripts. Not merged with today's main yet: `src/ui/Editor.tsx` conflicts, and the checks must run again after that merge.

## Built this session
- A carousel card that shows another slide: the cover fades to slide 1 in 120 ms early in the glide (`slide1` in `arrive.tsx`, `data-off` on the card's canvas).
- Reduced motion: no cover and no light, the page fades, the caption shows after 0.4 s.
- The header's name and button have the editor's exact place (measured equal at 320, 360, 390, 412; one template at 1200).
- The cover is fitted after the editor's layout settled: it no longer shrinks and grows on landing. Not slower at 6x.
- Back (phone or browser) while the cover is still up leaves; it used to close the tools under it (`closeTopOverlay`, `onPop`, `guardOverlays`). Main has the same behaviour just after the editor mounts.

## Checks, last code (4x slower for `leave.cjs`)
- Green: tsc, build, build:native, `leave.cjs` arrow@250/500, back@250, native@250, back@mount, native@mount, dbl, dblarrow, slow, resume; `back.mjs`, `drafts-back.mjs`.
- Red on main at the same place: `slowcancel.mjs` (line 34, `.mu-tile` never comes, so its real checks do not run). `music-back.mjs`: the first three red lines are the same on main; the rest not compared.
- Fifth session, same app code: tsc, build, build:native, `back.mjs`, `drafts-back.mjs` (26), `leave.cjs` all 12 cases at 4x, `opening-ends.mjs` (15), `home-tabs.mjs` (OFF 24, ON 60, APP 10) green.
- `leave.cjs drafts` was red by the script: a draft's cover comes only once the draft is read (about 140 ms at 4x), so the arrow press at 250 ms fell on the cover about 5 ms before the arrow showed, where a press must do nothing. The editor then opened, as it should. The script now presses again, as the `arrow@` cases did, fails if a visible arrow is missed, and reopens the draft and reads the words after every press.
- `opening-ends.mjs` crashed without its URL argument (`node qa/opening-ends.mjs <url>`). Its start time came from a timer that Home's first render held back up to 1.3 s; now an observer, limits unchanged. Main has no opening, so it times out there.
- `home-tabs.mjs` needs `dist-native`: `PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native` first.
- The loader's line is gone before the page starts to fade (`land()`): its last 120 ms before that. Measured with `film.cjs` at 320, 360, 390: never seen together. A carousel (`w5-album`) and a Reel at 320 land at a steady size. tsc, builds, `back.mjs`, `drafts-back.mjs`, `leave.cjs` (12) run again after it: green.
- Frames looked at: slide 2 card (1x, 4x), reduced motion, back to Home (`homeframes.cjs`; the card restarts its intro from an almost empty frame, main too).

## Open
1. Merge main (see the top).
2. Creator's cover, FIRST opening on a screen size: it lands too large and shrinks once to its place after the editor is there (4x: 300 to 242 px at 390 wide, 277 to 258 at 360, 210 to 196 at 320). It no longer grows back, and the second opening goes straight there. Cause: `guess()` in `arrive.tsx` does not know the rows Creator's editor has. Not changed: the lead decides.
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
`film.cjs <url> <cpu> <w> <id> <out>`: cover size and caption per frame, and the landing's frames.
`OFF=1 frames.cjs ...` taps a carousel card on another slide; `homeframes.cjs <url> <id> <out> [rm]`: going back to Home.
