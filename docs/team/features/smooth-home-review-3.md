# Third review of the smooth Home (f5d479a, against main 7fe126e1)
Status: in progress.

## Job 1: a card short of a slide picture must not stop the others (`qa/smooth-review/stall.mjs`, 30 s each, branch)
Every self-sliding card kept moving, longest pause 1.6 to 3 s, in: plain; a draw that throws; a zero-size card; a hidden one; one 1 px on screen; a card that changes size every 1.2 s; reduced motion; page off; 6x slower CPU; the eight-slide cards at 4x.
Photos 9 s late: all cards hold their picture 6 s, then all move. A photo that never comes: that card keeps its whole picture and does not move.
One photo that never comes (d-what-we-ate): its neighbours keep moving. A finger held 4 s, then lifted: all move.
**No way found to stop all cards, and no card that keeps asking.** From the code: a card asks only while it is on screen and settled; a slide picture that threw is still kept, so it is not asked for again.
Five long scrolls, then 60 s at rest (`long.mjs`; at the top 1x, at y=3000 4x): every card on screen moves (longest pause 1.6 s; 3.1 s at 4x), no empty slide.
What canvases hold (in the page + outside, MB): branch 29 + 104 to 119 after each scroll, 130 to 138 at rest, then flat. Main 40 + 136 to 172. So it stops growing, and is less than main.
Not proven: a missing photo with Hindi names on (the run still showed a ready-made picture, so Hindi was probably not on).
