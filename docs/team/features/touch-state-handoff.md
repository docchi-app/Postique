# Touch state (builder A): handoff
Branch `fix/touch-state`, from main e7354f4. Spec: touch-text-fixes.md (A1 to A3). **No app code changed yet. No fix, no gate.** Delete this file when A is done.

## Found on main (Chromium, real touch through CDP, 360x640, English)
Probe: `npx vite --port 5199`, then `URL=http://localhost:5199/ S=turn,word E=lost node qa/touch-probe.mjs` (header lists the options). A finding tool, not the gate.
- **The owner's exact steps do not fail in Chromium**: Birthday wish, turn, tap outside, pick, turn, four rounds: every turn worked.
- **One lost `up`/`cancel` makes the editor dead**, as the owner described. "Lost" is made by the probe (it swallows pointerup, pointercancel and lostpointercapture). What loses it on the phone is NOT known.

| Gesture whose end was lost | Next touch |
|---|---|
| turn (handle) | turn 84 to 84, word drag dead, ring stays in its "moving" state |
| word drag | the same; still dead after changing tool and picking the words again |
| pinch | the same, and also: swipe does nothing, a tap selects nothing |
| pinch or word drag, sheet closed first | dead for the later swipe/tap (pinch), tap (word) |
| swipe | the next swipe worked |
| hold to compare | the next swipe worked |
- One swipe with the sheet closed before the lost `up` failed at the next swipe (1 to 1) and worked later. Seen once.
- Passed: normal up, cancel, a second finger lifted first or last, a second finger outside, Back, another tool, and closing the sheet, each in the middle of every gesture. So a real unmount of the handle did not hurt in these runs.
- The album sample photos were used. Not tried: own photos and photo pan, single posts in the probe (`CAR=0`), 412, Hindi, a real app switch, keyboard resize, a phone.

## The spec's suspects
- Proven, given a lost end: `pinch.current` makes `down` return at once; `WordBox` `at.current` refuses the next finger; `wordStore` not null makes `grabWords`/`pressWord` return null.
- By reading only: `down` sets `word.current = null` without calling `drag.end`, so the store stays set for good (fits the word row above). `pan.current` with a finger that never left swallows later ones. A second finger that makes no pinch replaces `gest.current`, so `drag.current.active` can stay true.
- By reading only, a loss without any help from the system: `pinchDown` sets `pinch.current` before `setPointerCapture`, which throws for a finger that is gone; and `drag.move` runs before `drag.end` in `stop`, `wordUp` and `pinchUp`, so if it throws the store is never cleared.
- `touch-action` left behind: not looked into.

## Plan (not built)
1. LiveCanvas: one `finish(keep)` that ends whatever is open (pinch, pan, word, swipe, hold), clears every ref first and always calls the gesture's own `end`. Used by up, cancel, lostpointercapture of the owning finger, unmount, `visibilitychange` hidden and window blur.
2. `down` with `isPrimary`: `finish(false)` before anything else. The handle's `down` does the same through `hand`, and WordBox ends its own `at` first. A cancelled gesture leaves the draft as it was (A3).
3. `end` runs in a `finally`; captures are made safe. Care: a pinch takes capture from a handle, so lostpointercapture there must not end the pinch.
4. The store is shared by both files: a new first finger must find it empty in `grabWords` and `pressWord`.
5. `qa/touch-mix.mjs` (gate, spec "Checks to add"), red on main, 5 steady runs; then the older checks named in the spec.
- B changes the first tap (no keyboard): the check must pass either way. A swipe on a picked photo moves the photo by design; the check has to let go of it first.
