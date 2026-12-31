# Third review of the smooth Home (f5d479a, against main 7fe126e1)
Status: jobs 1 and 2 done, no fault found. **Jobs 3 and 4 NOT done** (room limit of 200K reached).

## Job 1: a card short of a slide picture must not stop the others (`qa/smooth-review/stall.mjs`, 30 s each, branch)
Every self-sliding card kept moving, longest pause 1.6 to 3 s, in: plain; a draw that throws; a zero-size card; a hidden one; one 1 px on screen; a card that changes size every 1.2 s; reduced motion; page off; 6x slower CPU; the eight-slide cards at 4x.
Photos 9 s late: all cards hold their picture 6 s, then all move. A photo that never comes: that card keeps its whole picture and does not move.
One photo that never comes (d-what-we-ate): its neighbours keep moving. A finger held 4 s, then lifted: all move.
**No way found to stop all cards, and no card that keeps asking.** From the code: a card asks only while it is on screen and settled; a slide picture that threw is still kept, so it is not asked for again.
Five long scrolls, then 60 s at rest (`long.mjs`; at the top 1x, at y=3000 4x): every card on screen moves (longest pause 1.6 s; 3.1 s at 4x), no empty slide.
What canvases hold (in the page + outside, MB): branch 29 + 104 to 119 after each scroll, 130 to 138 at rest, then flat. Main 40 + 136 to 172. So it stops growing, and is less than main.
Not proven: a missing photo with Hindi names on (the run still showed a ready-made picture, so Hindi was probably not on).

## Job 2: the template page under a finger (`qa/smooth-review/drag.mjs`, 4x CPU, ONE run each)
Frames over 50 ms / over 100 ms / longest ms / time an empty slide was in view ms. No case where the branch is worse in frame counts or empty time; two longest frames are close (250 against 233 in the slow drag of w5-album).
| case | branch | main |
|---|---|---|
| slow drag over one edge, w5-album | 1 / 1 / 250 / 0 | 14 / 6 / 233 / 0 |
| slow drag over one edge, d-sea-line-b | 2 / 1 / 150 / 0 | 6 / 6 / 150 / 0 |
| flicks to the end, d-sea-line-b (8 slides) | 6 / 5 / 167 / 0 | 6 / 6 / 167 / 0 |
| flicks to the end, w3-wrapped12 (8 slides) | 4 / 1 / 250 / 0 | 9 / 3 / 283 / 0 |
| four swipes as the page opens, w5-album | 9 / 8 / 317 / 0 | 43 / 19 / 700 / 917 |
| four swipes as the page opens, d-till-the-lights | 6 / 4 / 167 / 0 | 15 / 6 / 167 / 100 |

Flicks to the end of d-sea-line-b are no smoother than on main.

## Seen on the way
On 31 Dec puzzle, w1-festive and cover have no ready-made picture and draw themselves, as on main. Read in `ui/posters.ts`: their words today are not the picture's. By the code cover gets its picture back on 1 January, puzzle after 15 January; not run.

## Not checked
- Job 3: tapping cards (before and after takeover, after a scroll, Creator, from the editor, from a draft), and page off with taps.
- Job 4: `rest.mjs` at 390 and 360, looking at the pictures, and **the proof that two saved drafts export the same**.
- Job 1: Hindi with a missing photo. Job 2: a template chosen for its big photos; second runs.
To go on: serve both builds, then `A=<main> B=<branch> OUT=dir W=390 H=844 node qa/smooth-review/rest.mjs`, the same with W=360 H=800.
