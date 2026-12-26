# Handoff: fix/text-keyboard (builder B5)
Spec: `touch-text-fixes.md` (B1-B5). Built in `src/ui/Editor.tsx`. LiveCanvas, WordBox, WordTools, useAgain, back.ts and the
four word functions of the other session are untouched. No app change since builder D.

## Older checks (360; word-turn, size, slides, drag also 412), compared with main
Green: word-drag 43/43, word-turn (hands, twist, sheet), word-size (hands, sheet, mixed, live), word-slides (undo, ten, locked),
word-creator cr-newin (hands, play, shared, locked), back, undo.
Changed, only for B1/B5 (how the words get selected; what is expected of the drag, undo and saved picture is as before):
- word-drag "10": Words from the bar selects nothing, so the first box is focused and put down.
- word-size `mixed`: select the words again after a tool change (pan, look).
- word-slides `hands`: "not selected" now means no ring and no handles; the words are found by selecting once and leaving the tool.
- word-creator `shared`: after a slide chip, select again, and the chip must still be the pressed one.
Red the same on main: word-slides `360 hands` (the album's last slide shows no ring for its words), photo-pan sheet, strip,
limits, outputs, follow, join, hold, perf.

## New in qa/keyboard.mjs
`b6`: keyboard up, one Back, tap outside, one swipe turns the slide; and select, Back until gone, tap outside, no picker.
SHOTS writes selected, typing, let go (b6).

## Android
`android/ci/touch.sh` part 3 has the real-keyboard steps. `bash -n` only: never run; the lead runs android.yml.

## Left
- Nothing of the brief is left. android.yml has not run.

## Keyboard runs (all green, no retries)
360 three times in a row and 412 once: single 49/49 (~3.5-4 min), carousel 54/54 (~4 min), Creator 50/50 (~5 min).
About 13 minutes a width, two widths run side by side.
