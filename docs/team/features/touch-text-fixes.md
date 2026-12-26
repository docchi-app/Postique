# Touch and text fixes (owner, 26 Dec, on a real phone)
Status: building · Tier: T1 · Branches: fix/touch-state (A), fix/text-keyboard (B), fix/another-stuck (C) · base: main

## What the owner saw
1. Turning words worked at first; after a tap outside and a second try it was stuck.
2. "The text handling needs to be better, we need to handle the keyboard properly."
3. Words selected, phone Back pressed, tap outside the words: the selection must be gone. It stays.
4. "Another design" was stuck after 2 uses; leaving the post and coming back made it work.
5. Swipe did not work after several other things were done.
"All these should not be repeated": every fix needs a check that fails on main and passes on the branch.

## Goal
No touch, key press or slow job can leave the editor dead. Whatever was done before, the next touch works.

## Non-goals
New looks, new tools, Add text. Live designs and saved drafts stay exactly as they are.

## Suspects (from reading only, NOT reproduced: prove or reject each one)
Touch (A):
- `LiveCanvas.tsx`: `gest`, `pan`, `pinch`, `word`, `finger`, `drag.active` are cleared only by the `up`/`cancel` of the same pointer. One missed `up` (finger lifted off the element, the element unmounted, app switch, a sheet opening, keyboard resize) leaves one of them set: `down` returns at once while `pinch.current` is set; `panDown` swallows new fingers while `pan.current` exists. No `lostpointercapture`, blur or visibility reset.
- `dropFirst()` clears `gest` but not `drag.current.active`: a second finger during a swipe can leave the strip held.
- `WordBox.tsx` `down`: `if (at.current) return`. The clean-up on unmount calls `stop` but not `hand.up`, so LiveCanvas may still count that finger.
- `Editor.tsx` `grabWords`/`pressWord` return null while `wordStore.get()` is not null: a drag that never got its `end` makes every later turn dead.
- `touch-action` depends on state left behind (`panSlot`, `words.still`), so an old selection changes what a swipe does.
Keyboard and selection (B):
- Android's Back hides the keyboard but leaves the text box focused. Then `kb` is false, the ring stays, and `focus()` on a box that has focus already does not bring the keyboard back.
- With Words open there is always a chosen field (`wordKeyOk` falls back to the first one), so a tap outside cannot let go of it.
- `useBack` knows sheets only; selected words are no level of their own.
"Another design" (C), `useAgain.ts`:
- One job at a time and no time limit: a promise that never settles (`chooseDesigns().list/.first`, `saver.flush()`, IndexedDB) keeps `busy` until the editor is left. `cancel` may leave the promise open.
- `ok()` false (the draft changed by itself meanwhile: a face check, a sharper photo, `held`, a late font) returns without a word: the press seems dead.
- Designs past the tenth are arranged when reached (since d3e1c5a9): a job of its own on each press.

## Behaviour wanted
A1 Every gesture has ONE owner and ONE way to end (up, cancel, lost capture, unmount, app hidden, window blur, a new first finger while an old gesture is still open). A new first finger (`isPrimary`) always starts clean.
A2 After any mix of turn, size, pull, drag, pinch, photo move, tool change, sheet drag, Back, undo: one swipe on the picture turns the slide (when nothing is selected), a turn turns, a tap selects.
A3 A cancelled gesture leaves the draft as it was before it, a finished one gives one undo step (as today).
B1 First tap on words selects them: ring and handles, Words open, no keyboard. A tap on the selected words, or on the text box, opens the keyboard. (Canva and CapCut work this way. Today the first tap opens the keyboard over the handles.)
B2 A tap outside the words (an empty spot, a photo, the dark area round the picture) lets go: no ring, no handles, keyboard closed, text box without focus. That tap only lets go: it never picks a photo or opens the photo picker. After it, a swipe turns the slide.
B3 Back, one step at a time: keyboard, then selection, then sheet (full, half, closed), then leave. When Android hides the keyboard by itself, the box loses focus; the selection stays. A tap outside then lets go (B2).
B4 Keyboard up: the selected words are visible above it, the text box and Done are not covered, nothing jumps or is left shifted when it closes. Opening it again always works. Next/previous field keeps it open.
B5 Changing the slide, tool or design, or opening Save/Share/Preview lets go of the words and closes the keyboard.
C1 Each press of "Another design", "Arrange again" and "Check again" ends within 8 s in one of: the new design, or a short message, with the button alive again. Never silent, never stuck.
C2 A change the person did not make (photo check, font, sharper copy) must not throw a press away. A real edit still wins, nothing is lost.
C3 20 presses in a row, also with edits, turns, undo, app switch and a slow phone (6x CPU) in between.

## Files owned
A: LiveCanvas.tsx, WordBox.tsx, WordTools.tsx, and in Editor.tsx only `changeWords`, `grabWords`, `pinchWords`, `pressWord`.
B: the rest of Editor.tsx for selection, keyboard and Back; platform/back.ts; the styles they need.
C: useAgain.ts, engine/design/choose.ts (ending, time limit, cancel; not the choice itself), drafts/queue.ts only if `flush` is proven to hang.
Needing a file of another: tell that builder in one message through the lead. Keep the diff small, the three branches are joined by the lead.

## Checks to add (each must fail on main and pass on the branch; real touch through CDP, 360x640 and 412x915)
A: `qa/touch-mix.mjs`: the owner's own steps first, then a seeded random mix (print the seed; 300 steps; fixed seeds in CI), with lost `up`s, second fingers and app switches. After every step the "alive" test: swipe, turn, tap. Under 3 minutes for one width, so it can run in Pages CI beside creator-check.
B: `qa/keyboard.mjs`: B1 to B5, the keyboard played by a smaller visual viewport, also the Android case "keyboard gone, focus left". And steps for the real Android keyboard in `android/ci/touch.sh` (adb tap, `dumpsys input_method`, keyevent 4). Do not start android.yml yourself: the lead runs it once on the joined branch.
C: extend `qa/design-engine/swp-again.mjs` or a file next to it: a job that never settles, C1 to C3.
Old checks that expect the first tap to open the keyboard change with B1; say which ones. No check is skipped or made weaker.
Run also: word-turn, word-drag, word-size, word-slides, photo-pan, back, undo (known to fail the same on main).

## Review DA findings + resolution
Opus, high, on the joined branch. "Do not merge until 1 is done with a check."
1. MUST, proven: a swipe a little slanted is taken by the browser for its own scroll; the `pointercancel` carries clientX 0, so the slide turned by itself. Fixed (`up()` in LiveCanvas: a cancel keeps the slide), check in `touch-mix.mjs` part `hands`, red without the fix.
2. SHOULD: a "Saved" draft was removed to make room for a copy that had just been dropped. Fixed in `drafts/queue.ts` (makeRoom asks again right before it removes).
3. SHOULD: on a very busy phone the 8 s limit counted too little time. Fixed (`deadline` in useAgain.ts counts up to 2 s a beat).
4. LATER: the checks sat in the Pages run and could hold it up. Own workflow: `.github/workflows/touch-check.yml`.
Left for later: turning the phone or swapping keyboards while typing closes the keyboard (selection stays); catching the strip part-way after a jump goes on to the jump's target; the app killed after a given-up press leaves one extra draft; a copy dropped after it was fully written can still have cost a "Saved" draft.

## Built
- **A, touch:** every gesture ends one way (`finish()` in LiveCanvas, `useAbandon` in WordBox): a lost finger-up, a second finger, an app switch or a refused capture ends it, and the next touch works. A swipe counts from the slide it began on, so quick swipes in a row each turn one slide. Proven on main: one lost finger-up leaves the editor dead. **Not proven:** what loses it on the owner's phone. A short drag turns the slide only if the finger was still moving when it lifted (`REST_SPEED`).
- **B, words and keyboard:** the first tap selects (ring and handles), the second tap or a tap in the text box opens the keyboard; a tap outside lets go; Back closes the keyboard first, then lets go; changing slide, tool or design lets go. "Words" from the bar no longer selects the first text.
- **C, "Another design":** cause proven on main: with typed words every press kept one more draft, and at 10 drafts of any kind every press failed. Now only unfinished drafts count as full, a new draft only after a change since the last press, each press ends within 8 s, and a full list says so in words.
- **Checks:** `qa/touch-mix.mjs`, `qa/keyboard.mjs`, `qa/design-engine/swp-stuck.mjs`, all red on main before; real Android keyboard steps in `android/ci/touch.sh` part 3.
