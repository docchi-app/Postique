# Handoff: fix/text-keyboard (builder B)
Spec: `touch-text-fixes.md` (B1-B5). State (builder C): **qa/keyboard.mjs is written and was run on main at 360; no app code changed.**
The design below is unchanged and unproven. Line numbers checked: they are right. Next step: build it.

## qa/keyboard.mjs
`npx vite --port N; URL=http://localhost:N node qa/keyboard.mjs 360|412 [single|carousel|creator] [b1|b2|b3|android|b4|b5]`
One width takes about 8 min: run one post at a time (a Bash call ends at 10 min). Main for comparison: `git worktree add <dir> origin/main`, symlink node_modules.
Each open is a new browser. Word places are found by focus+blur once per post, so no step leans on the first tap.

## Red on main, 360x640
- B1: first tap types (all three posts); opening Words shows the ring on the first field.
- B2: a tap outside keeps the ring (dark, photo, empty; selected and typing); carousel: a photo tap opens the picker, and no swipe turns the slide; creator: a photo tap goes to Items.
- B3: Back with the keyboard up closes the whole sheet; words are no level of their own.
- Android: keyboard gone, box keeps the focus; a tap outside keeps the ring; rotation keeps the focus.
- B4: single and carousel: the next arrow loses the focus and the solo row; all: the layout returns at once on Done, before the keyboard has gone.
- B5: chip, swipe, tool, sheet close, Preview, format switch keep the words.
Green on main (not bugs): tap on the text box types; words above keyboard, box and Done not covered; creator arrows keep the keyboard; opening again after Done; nothing left shifted (creator).

## To check in the script or on main
- single/carousel logs are from before two edits (single photo point 0.5,0.65; a missing arrow no longer crashes b4): B4 "nothing shifted" and reopening are unrun there.
- Creator B1, first check: a tap on the words from the Items tool stayed on Items. Unknown: main's behaviour or a wrong point. Look before trusting it.
- "B3 the next Back leaves the editor" is green on main only because Back had already closed the sheet.
- 412x915 never run. No SHOTS code yet, though the header promises it: add it or drop the line.

## What the code does today (src/ui/Editor.tsx on e7354f4)
- `wordKey` 1081, `heldKey` 1105, `kb` 1109, viewport listener 1255-1300, `pickTool` 1336, sheet `useBack` 1359-1361, `wordKeyOk` 1387, `focusWord`/`moveWord`/`focusAfter` effect 1393-1416,
  slide effect 1417-1431, `showTools` 1455, `held` 1472, `picked`/`own` 1476-1478, `tapWords` 1693, `goRef` 1748, `tapSlot` 1764, `wordInfo` + ring effect 1838-1902,
  text boxes 2196-2250, `onTapAt` 2415, `words={{ still: held, ..., onStrip }}` 2434, `WordBox`/`WordHandles` 2479, old outline 2485, solo bar and Done 2649-2696, `.v2-stage` in the return ~3453.

## Suspects of the spec, from reading
1. "Focus left after Android's Back": seen in code. `measure` only computes `kb`; nobody blurs. `focus()` on a focused box is a no-op.
2. "Always a chosen field": seen in code. `wordKeyOk = wordKey ?? wordKeys[0]`, and nothing sets `wordKey` to null.
3. "Back knows sheets only": seen in code. No `useBack` for words.
Three more, also only read:
4. A tap on the stage while typing: the touch's `mousedown` blurs the box, `focusout` makes `kb` false and the layout is redone BEFORE `click`. The click can land on something else (lost tap, or a photo picker).
5. The same for ‹ › and ✓ in the solo bar: `keepFocus` (2649) is on for Creator posts only and never on ✓.
6. On blur `kb` turns false while the viewport is still small, so the full layout is squeezed into the short screen until the keyboard has gone (B4 "nothing jumps").

## Design
One state replaces `wordKey` + `heldKey`: `words: { at: 'none' | 'picked' | 'typing'; key: string | null }`. In `none`, `key` is only where the panel stands (used for scrolling the list).
- `wordKeyOk` = the key when `at !== 'none'`, the key is in `wordKeys`, Words is open and not `whole`; else null. Everything already reads it. `held` loses its `heldKey` part.
- Keep the NAMES `setWordKey`, `held`, `own`, `wordKeyOk`, `wordSlide`, `measureHomes`, `pickTool('words', false)`: builder A's `pressWord`/`pinchWords`/`grabWords` use them.
  `setWordKey(k)` becomes a function: same key and not `none` → unchanged (a drag while typing keeps the keyboard, word-drag.mjs checks it); else `picked`, and blur a box of another key.
- `letGo()`: set `none` first, then blur the active box. The box's `onBlur` is a functional update: `typing` with the same key → `picked`, anything else unchanged.
- `onFocus` of a box → `typing`. Focus moves that need the element: call it at once if it is in the page, else through `focusAfter` (a set that changes nothing gives no render, and a pending `focusAfter` would fire later).
  Box focused but `kb` false (floating keyboard): `blur()` then `focus()`.
- B1 `tapWords`: words not selected → `picked` + haptic + `measureHomes()` always (the ring is the only answer now); already selected → open the keyboard. Words with no text (Creator placeholder) have no ring: open the keyboard at once; name this in the report.
  `goRef` (Share's "not finished") still opens the box with the keyboard.
- B2 in `onTapAt`: something chosen and no words hit → `letGo()`, return true, no `setTapPlay`. LiveCanvas's `click` stops there, so no photo or picker. No LiveCanvas hook needed.
  Dark area: `onClick` on `.v2-stage`, ignored when the target is inside `.live, .w-grip, button, input, a`. Also `onMouseDown` preventDefault on the stage while something is chosen (cause 4).
  "Chosen" = typing, or picked words that have text: an emptied field has no ring and must not swallow a tap or a Back. A tap on a handle that hits no words does nothing, as today.
- B3 `useBack(chosen, step)`: typing → blur, picked → `letGo()`. `back.ts` is last-in first-out, so a sheet pulled to full AFTER selecting lies on top: the two sheet handlers must run the words' step first. back.ts itself needs no change.
  In `measure`: keyboard was up, a text box still has focus, viewport grew back (or the width changed: rotation) → `blur()`. Text boxes only, not range inputs.
- B4 keep `kb` true after a blur until the viewport grows, at most ~300 ms (cause 6); the solo row needs `words.key` as its `.cur` meanwhile. `keepFocus` on ‹ › ✓ for every post.
  Watch: qa/word-drag.mjs ~291-311 plays the keyboard with a smaller viewport and then blurs.
- B5 `letGo()` in `go` (chips and swipes), in `pickTool` when `again || t !== 'words'` (not otherwise: `pressWord` calls `setWordKey` before `pickTool('words', false)`), before `onExport` and Preview, on a change of `d.tpl`, and in `useAgain`'s `moved/first/design/copied`.
  The slide effect lets go unless the selected words are on the new slide (selecting can move the strip itself). `onStrip`: when picked, let go; when typing, wait for `go`, or the layout changes under the finger.
  Creator: the slide effect must still call `followItem` for the new slide.
- Keep the picture as today: `still: held || (wordsOpen && !strip && !whole)`, or a story starts playing when nothing is selected in Words.
- Old outline of designs without `placing` (2485): show only with `wordKeyOk`; clear `activeBox` at once when it is null.
- `showTools`: also after selecting on designs without tools (scroll to `.field.cur`), and in `none` to the new slide's first field.
- Choice made, not asked: opening Words from the bar selects nothing (main shows the ring on the first field). Checks that rely on that ring change with it; list them.

## Checks
- (done) `qa/keyboard.mjs` copies the shape of `qa/word-slides.mjs` (helpers from `drafts-lib.mjs`: `launch`, `openCard`, `addPhotos`, `makeChecker`). Creator needs the localStorage keys at the end of the first block of `qa/word-creator.mjs`.
  Android case: shrink the viewport with the box focused, grow it back without a blur. Do NOT only call `blur()`: that hides the bug.
- The older word checks select with `focus()` + `blur()`, which stays `picked` in this design. A first tap that must type becomes two taps.
- `android/ci/touch.sh`: has `cdp`, `swipe`, `centre`, `tool` helpers; add tap, `dumpsys input_method`, `keyevent 4`. Not started, untested.
- `npm ci` works. Run main from a second worktree on another port for the red run.

## Left
Build; keyboard.mjs green 3 runs, 360x640 + 412x915, English only (Hindi paused); older checks (word-turn, word-drag, word-size, word-slides, word-creator, photo-pan, back, undo, tsc, build); shots; touch.sh steps; report. `npm ci` done in the container used.
