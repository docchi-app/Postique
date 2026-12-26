# "Another design" stuck (builder C): handoff
Branch `fix/another-stuck`, from main e7354f4. **No app code is changed yet. The owner's fault is NOT reproduced and its cause is NOT proven.** Spec: `touch-text-fixes.md`, C1 to C3.

## Tried on main (`qa/another-probe.mjs`: from Home, real taps, 360x640, no typed words)
| Case | Result |
|---|---|
| 5, 8 and 12 photos, 14 presses each | all gave a new design, 0.35 to 0.65 s |
| 5 photos, CPU 6x, 7 presses | all gave a new design; the first took 6.0 s, the others 2.4 to 3.6 s |
| 7 photos, no face finder, first press at once, 7 presses | all gave a new design, 0.45 to 1.15 s |

Not tried: typed or turned words, double presses, undo, app hidden and shown, slow or hanging fonts, d3e1c5a9 against the commit before it.

## Read: can each wait stay open for ever?
| Wait | Ends? |
|---|---|
| `choose.ts` start of the worker | yes, 5 s, then the page does the work |
| `talk` | yes: 10 s of silence, tried twice, so up to about 20 s, then refused. Past the 8 s wanted |
| `readPhoto`, `infoFor` | yes, 3 s each for faces. `infoFor` asks again for a photo judged late, so it can cost up to 3 s on EACH press. The file read at the end of `readPhoto` has no limit |
| cancel of both jobs | yes, by reading: `list`, `first` and `done` all get an answer |
| the job for a design past the best ten (`c.was.length && !c.moved`) | yes, by reading. It also runs for a design of the ten where nothing moved, so it is common |
| `keepCopy` → `saver.flush()` | NO limit, see below |
| IndexedDB (`open`, `tx`) | no limit: `finishLast` and a transaction that never ends would hold it |

## Best suspect, to be tested first (not proven)
The way that keeps a copy (typed, moved, turned or resized words, or a held photo). The owner was turning words in the same session, and an edit in `d.edit` is enough for `typedWords`.
`flush()` runs in the saver's one lane and also makes the pictures that are due: `snapshot` waits for `tpl.ready` (fonts of the design) and for `toBlob`, neither with a limit of its own in `snap.ts`. One that never ends holds the lane, so `busy` stays.
Against it: the lane belongs to the page, so leaving the post would wait for the same thing. "Went back and it worked" fits only if the wait ended meanwhile (a slow font).
Check `ownReady` (latin.ts); `hindiReady` has a 6 s limit.

## Other suspects
- `ok()` compares photos by object (`sameEdits`: `raw`), `samePlaces` by file. I found no place that swaps the objects by itself during a job (the face finder changes `info` in place; `historyPhotos` rewrites older steps only). Not ruled out; every silent return needs a word anyway.
- A first press that waits: the whole list is needed. 6 s at 6x here, so a slower phone passes 8 s and looks stuck.

## Next
1. Hold `tpl.ready` / `toBlob` / IndexedDB / the worker in the test, with turned words, and see which gives the owner's picture. Also app hidden and shown.
2. Fix what is proven. Net in `useAgain.run`: each job has a number and an end at 8 s with `told.failed()`; `ok()` also asks whether the job is still the current one; every silent return says something, except after leaving.
   When the list is late, let it go on and keep it for the next press: with a plain limit a slow phone would never get past the first press. A late answer must not touch the draft.
   `keepCopy` given up: its copy has to go (`undo`), also when the write ends later, or a stray draft stays.
3. The check as in the spec, red on main, green here, 3 runs; then `swp-again.mjs`, `arrange.test.mjs`, `again.test.mjs`, `choose-faults.mjs`, `undo.mjs`. None of these were run.
