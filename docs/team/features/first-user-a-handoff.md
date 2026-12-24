# first-user-a: builder handoff (branch fix/first-user-a, not merged)

## Done, one commit each
- #1 Website Back: a history entry `{guard: true}` sits on top while an overlay is open on Home/Templates/Music (`guardOverlays`, src/platform/back.ts). The older Music branch in App.tsx onPop is probably unreachable now; left in.
- #2 The Swipe line is counted when the picture is sized, so chips and + / − clear the panel (360x640). 390x844 measures the same as before.
- #7 Photo tools order: Replace, Remove, Swap, then the crop control.
- #3 Swap asks for the other photo (3+ photos). Swap again or Back cancels.
- #5 Add tile shows the header's two numbers (Personal only; Creator unchanged).
- #4 Save sheet says how many pages are left out, mentions repeats only when they happen; "1 image".
- #8 Header name: up to two lines, "(post)"/"(Reel)" dropped.

## Left (stopped at the context limit)
- #9: words tools "Remove" needs to say what it removes; the size slider needs a label. Not reproduced, not started.
- #10: hide the Colour tab when a design has one colour. Not reproduced, not started.
- #6: no code change. decisions.md search showed nothing saying a Reel's song cannot be removed on purpose; `AddMusicSheet` in Editor.tsx only has `onUse`.
- Add #9/#10 sections to qa/first-user-a.mjs.

## Checked
- tsc, web and native builds: pass.
- qa/first-user-a.mjs sections 1-5, 7, 8 passed one at a time on a dev server (`URL=http://localhost:5199 node qa/first-user-a.mjs 1`). Not rerun together at the end.
- drafts-back, undo, drafts, pinch-rim (dev server), design-engine/swp-home: pass.
- design-engine/app-saves: cut off by my 560 s timeout with no FAIL line up to there. Rerun it in full.

## Not checked
- "Fails before" was run only for #1 and #5; #2 was measured before and after by hand. #3, #4, #7, #8 sections were not run against old code.
- Pictures: only 360x640 Hindi after #2 was looked at. The before/after set at both sizes and languages was not reviewed.
- #3 by tapping a photo on the slide or in the all-photos grid; the Swap prompt in Hindi at 360.
- #4 Hindi, and the "pages left out plus repeats" wording.
- #8 on names other than Photo dump story.
- Real phone, iOS.
