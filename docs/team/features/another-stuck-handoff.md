# "Another design" stuck: handoff 3 (branch `fix/another-stuck`)
**Cause reproduced on main's app code:** typed words make every press keep one more draft, and the press called the phone full at 10 drafts of any kind (7/8/9 drafts with 2 "Saved": the 4th/3rd/2nd press says "out of space"; 10: the 1st). Reopening that draft does not clear it. Not proven that this is what the owner's phone hit.
Fixed in `255d31d`: full = unfinished drafts (+ the open one, never evicted); a copy only after a change since a press; a copy later than 8 s waits for the next press, goes on edit/leave.
Check: `node qa/design-engine/swp-stuck.mjs` (`ROOT=<main checkout>` for red). Left: 3 green runs, then swp-again, arrange.test, again.test, choose-faults, undo (compare main), word-turn, draft checks in qa/, build.
