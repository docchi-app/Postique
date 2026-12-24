# Start with your photos, slice S4 ("Arrange again"): handoff
Branch `feat/swp-again`, from `feat/swp-engine`. M6 and T7 to T9 of `start-with-photos-logic.md`. No button or screen calls it yet. rank.ts, arrange.ts and pages.ts are not touched.
## How the editor calls it
```ts
const p = arrangeAgain(tpl, seq, photos, held, now, shown, k); // choose.ts; runs in the worker
const got = await p.done; // null after p.cancel()
```
| In | What |
|---|---|
| `tpl`, `seq` | `design` and the slides on screen. `seq` may be shorter than usual; no slide is added or removed |
| `photos` | the pick as it is now, in picking order: added ones at the end, removed ones gone, only files that opened (not `null`, not in `lost`) |
| `held` | slot numbers. Numbers of slides that are gone do no harm |
| `now` | `now[slot]` = number into `photos`. **`chooseDesigns` numbers go by the photos it was given, unreadable ones too: number them anew if any were lost or removed** |
| `shown` | every order shown, the first one first. At the start `[now]` |
| `k` | 1 at the start, then the `k` of the last answer, unchanged |

| Answer | What the editor does |
|---|---|
| `{ order, unused, k }` | shows `order`, adds it to `shown`, keeps `k`. One Undo step |
| `'first'` | shows `shown[0]`, then `shown = [shown[0]]`, `k = 1` |
| `'none'` | nothing changes, grey: "No other order fits as well" |
| refused | nothing changes: "That did not work. Try again." The same call may be made again |
- A hold, a photo added, removed or replaced, a slide added or removed: `shown = [now]`, `k = 1`.
- Grey before any press: `freeOf(tpl, seq, photos.length, held, now)` (again.ts) costs next to nothing. `slots` or `photos` empty: "You placed them all". One photo in the pick: no button.
- A dragged photo needs its `pan` in `photos`, only while its slot is in `held`: `arrange` lets no photo with a `pan` move.
- Copies of a photo (`{ ...img, pan }`) are not read again, as long as they share `info`.
- The faces known now count. The finder is not asked again for a photo without an answer.
- The caller ignores a second tap while busy, and throws the answer away if the post was edited meanwhile.
## Not in the spec, or different
- `k` in the answer is the attempt to go on with, one after the accepted one.
- All slots held but photos waiting: also "You placed them all" (T9 says so; section 3 only names P empty).
- After Undo back to the first, a press that finds no more answers `'first'` though the first is on screen. The editor can then set `shown = [now]`, `k = 1` and ask once more.
- A photo that is held in one slot and also shown in a free one is judged with the held slot's crop in both, for the first arrangement only: `arrange` takes one picture a photo.
## Time of one press
In the worker, on a computer, real photos, all neutral designs that fit, pressed until the end, nothing held, one run (`again-time.mjs`).
| Photos | usual | slowest | slowest that finds none | accepted |
|---|---|---|---|---|
| 7 (9 designs) | 16 ms | 92 ms | 1 ms | 4 to 6 of 6 |
| 20 (3 designs) | 79 ms | 377 ms | 238 ms | 15 to 19 of 19 |

A press can work out several attempts; the slowest did two. A real phone was not measured.
## Checked
tsc -b, vite build, again.test.mjs 6 of 6 (T7 and T8 also with a slide taken away; one test runs the worker's code), arrange.test.mjs 21 of 21, choose-faults.mjs 15 of 15, four of them new for this: silent worker, dead worker, stop, copies not read again.
## For the merge
choose.ts: the sending of a job moved out of `chooseDesigns` into `talk` and `parcel`, used by both; readings are kept by `info`, not by the photo object. choose.worker.ts: a job is now a generator that ends with its answer. Single posts are not tried here: there are no real ones yet.
