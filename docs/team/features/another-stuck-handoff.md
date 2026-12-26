# "Another design" stuck: handoff 2 (branch `fix/another-stuck`)
App code is changed (`useAgain.ts`, `drafts/queue.ts`). **The owner's fault is NOT reproduced naturally and its cause is NOT proven.** Do not call this a proven fix.

## Seen on main (by holding one wait, turned words, the copy-keeping way) -> now
| Held | main | branch |
|---|---|---|
| `toBlob` never answers | busy for ever, later presses ignored | new design in 2 s |
| IndexedDB write never completes | busy for ever | message at 7.8 s, button live |
| design fonts never arrive | one press took 15.4 s (the lane waited for the old post's picture) | 1.9 s |
| ranking worker silent | 20.5 s, then message | message at 7.8 s |

Without holding anything (7 photos): turned/typed words, double taps, hidden and shown, undo, edit while working: none stuck. Two other things seen:
- an edit while working dropped the press without a word (now a message);
- at 10 drafts the copy-keeping press says "Your phone is out of space" every time, although the usual save would remove the oldest "Saved" draft. Not changed (spec of start-with-photos). Worth asking the owner.

The font stall is the only one a real phone can plausibly hit (slow line, first use of a design font). It is "stuck" for 15 s, not for ever: a likely match, not a proven one.

## Changed
- `useAgain.run`: numbered presses, end at 7.5 s of on-screen time with `told.failed()`; every dropped answer says so (not after leaving).
- A late list and a late single design are kept for the next press (asked anew after 30 s); cancelled on leaving.
- A given-up `keepCopy` removes its copy at once and again when the write ends.
- C2: `unchanged()` compares photos by file, pan, crop, cut and covers, not by object.
- `choose.ts` untouched. `queue.ts` `snap`: the lane waits 1.5 s for a picture, a later one is still written.

## Checked
`tsc` ok; `swp-again.mjs` all ok; `qa/another-hold.mjs blob|idb|font|worker` (a measurement; its `blob`/`idb` hold from the first press was not run, only after two good presses).

## Left
1. The C1 to C3 check (extend `swp-again.mjs` or a file beside it, under 2 min): hold each wait, 20 presses mixed with edits, turns, undo, app switch, 6x CPU. Red on main, green here, 3 runs. **Not written.**
2. Run `arrange.test.mjs`, `again.test.mjs`, `choose-faults.mjs`, `undo.mjs` (compare with main), `word-turn.mjs`, build. None run.
3. Untested: a real phone; a copy that needs more than 7.5 s to write (large photos on a slow phone would get the message every time); the late-list and given-up-copy paths have no check of their own (no look for stray drafts yet).
