# Handoff: fix/text-keyboard (builder D)
Spec: `touch-text-fixes.md` (B1-B5). The design is BUILT in `src/ui/Editor.tsx` (one `wsel` state, `letGo`, `stepWords`,
`chooseWords`/`setWordKey`/`typeInBox`, `.v2-stage` tap). `tsc -b` and `npm run build` pass. LiveCanvas, WordBox,
WordTools, useAgain, back.ts and the four word functions of the other session are untouched.

## Green
`qa/keyboard.mjs` at 360x640: single 45/45, carousel 49/49, Creator 45/46 and then its one fail fixed in the script (b3 rerun 8/8;
the whole Creator run was not repeated after that edit). `URL=http://localhost:N node qa/keyboard.mjs 360|412 single|carousel|creator`.
412x915 was running at hand-off: rerun it.

## Script fixes made (script faults, not app faults)
- Carousel "empty spot" was on the right resize handle; Creator's was on the words themselves.
- Creator may open with its motion clip playing over the picture: the first tap only stops the clip (`MotionPlay`, main does the same),
  so the check stops it first. For the lead: a person needs one extra tap there.
- Known, unchanged: a tap inside a handle's 44 px area that hits no words does nothing (does not let go).

## Left (slice 2)
- `qa/word-drag.mjs 360`: fails "10 the note shows", then crashes at line 120 (no ring). Not investigated. Likely it expects the
  ring on the first field when Words opens from the bar, which now selects nothing (select with focus + blur); verify, don't assume.
  Also its keyboard step ~291-311 blurs under a small viewport: the layout now waits up to 300 ms.
- word-turn, back.mjs (needs build + preview), word-size, word-slides, word-creator, photo-pan, undo: not run.
- 412x915, 3 steady runs, phone pictures (keyboard.mjs header promises SHOTS: no code yet), `android/ci/touch.sh` keyboard steps.
