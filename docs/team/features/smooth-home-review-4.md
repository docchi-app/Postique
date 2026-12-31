# Fourth review of the smooth Home (f5d479a, against main 7fe126e1): GO LIVE
No fault found that main does not have. Three things were not proven, see the end.

## Job 1: tapping cards (`qa/smooth-review/taps.mjs`, touch, no CPU slowdown)
Checked per tap: name on the page, nearest ready-made picture, frames with an empty first picture, scroll place after Back, empty cards after Back.
- Every Personal card once at 390 (two halves), a third of them at 360, half of the Creator side: right template and first picture, never empty.
- At once after opening (with and without the opening film), when live, straight after six fast scrolls, on a later slide (four cards), after the editor, after a draft: all right.
- Back: same scroll place every time. Only empty cards: the three Reels cards, 25 to 46 ms, on some Backs. Main does the same (33 ms, and its other cards too).
- Main is worse in the first second: its first picture was empty for 1286 ms (one run); on the branch 0 ms.
- Page off (`postique.dev.page` = 0, port 4180): the editor opens with the right template, twice. In one of the two the editor's picture was not drawn 0.7 s later (tap right at load, no opening film). One run, not compared with main: UNCLEAR.
- One Creator FAIL (catalogue opened Then / now) was the script tapping a card that was off screen; fixed, then right.

## Job 2: looks the same
- At rest, 390: 42 of 47 cards identical. d-her-hands-b, d-sea-line-b, d-six-yards, d-two-days-udaipur-b: the same picture moved sideways by exactly 1 canvas pixel (half a CSS pixel). w1-scrapbook: faint (largest 21 of 255). Looked at side by side: a person would not notice.
- At rest, 360: 40 of 47 identical. The seven: d-dabba and d-december-kept-b (1 pixel sideways), d-just-one-photo-b (2 pixels, one CSS pixel), w3-wrapped12, w3-threelights, w1-birthday, w1-scrapbook (faint, mean 0.13 to 0.43 of 255, largest 61). Measured only: the 360 pictures were NOT looked at.
- d-birthday and d-three-lights of the earlier reviews did not differ at 390 this time. No main-to-main control of rest.mjs was run.
- **Saved drafts** (`qa/smooth-review/kept.mjs`: saved on main, same origin and port, copies of the same profile; main, main again, branch): every exported file the same byte for byte.
  w5-album 10 photos (5 files), d-sea-line-b 9 photos (8), d-dabba 7 photos with filter, new title and title turned 17 degrees (8, twice), w1-scrapbook 3 photos with filter and new title (1).
  For d-dabba and w1-scrapbook the editor's own picture on opening was the same too.
- Fresh posts: d-dabba (8 files) and w5-album (5) the same byte for byte. The editor's picture of w5-album comes out in two versions, on main as well (main against main differed in the second run); the export does not.

## Not checked
- A tap while the page is STILL MOVING: the test browser gives no glide after the finger lifts, so the page was already at rest. Needs a real phone. (That a scroll itself opens nothing: seen, six times.)
- The other half of the Creator side; two thirds of Personal at 360; taps on a slowed CPU; swipe videos and Reels exports.
- The page-off picture above, repeated and on main.
