# Third review of the smooth Home (f5d479a, against main 7fe126e1)
Status: in progress.

## Job 1: a card short of a slide picture must not stop the others (`qa/smooth-review/stall.mjs`, 30 s each, branch)
Every self-sliding card kept moving, longest pause 1.6 to 3 s, in: plain; a draw that throws; a zero-size card; a hidden one; one 1 px on screen; a card that changes size every 1.2 s; reduced motion; page off; 6x slower CPU; the eight-slide cards at 4x.
Photos 9 s late: all cards hold their picture 6 s, then all move. A photo that never comes: that card keeps its whole picture and does not move.
