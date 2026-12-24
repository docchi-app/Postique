# first-user-a: builder handoff (branch fix/first-user-a, not merged)

## Done
- #1 Website Back: a history entry `{guard: true}` sits on top while an overlay is open on Home/Templates/Music (`guardOverlays`, src/platform/back.ts). The older Music branch in App.tsx onPop is probably unreachable now; left in.
- #2 The Swipe line is counted when the picture is sized (360x640 chips clear the panel).
- #3 Swap asks for the other photo (3+ photos). Swap again or Back cancels.
- #4 Save sheet says how many pages are left out, mentions repeats only when they happen; "1 image".
- #5 Add tile shows the header's two numbers (Personal only).
- #6 No code change. Nothing in decisions.md says a Reel's song cannot be removed on purpose.
- #7 Photo tools order: Replace, Remove, Swap, then the crop control.
- #8 Header name: up to two lines, "(post)"/"(Reel)" dropped. Names over 18 characters get 13 px and closer buttons at 390-411 px; the replay button now hides below 390 px (was below 380).
- #9 Word tools: "Remove words" / "शब्द हटाएँ"; the size slider shows "Size" / "साइज़".
- #10 No Colour tool for a Personal design with one colour. Creator unchanged (its colour lives inside Look).

## Checked
- tsc, web and native builds; qa/first-user-a.mjs 54/54 on a dev server; drafts-back 26/26; home-start exit 0.
- Sections 3, 4, 7, 8, 9, 10 fail on origin/main (the passes there: Swap-again, Hindi Photo dump name, several colours).
- All 49 names whole at 360, 384, 390, 412 wide, both languages (text swapped into an open Reel header).
- Pictures: header, photo tools, waiting Swap, chips under a carousel (360x640 and 390x844, both languages); save sheet pages left out / repeats / both / one of each (360 looked at; 390 text checked only).

## Not checked
- Real phone, iOS. Header with long names on Creator, and on the Android app.
- #3 by tapping a photo on the slide or in the all-photos grid.
- #9 with the keyboard up, and on words that also have the line-up buttons (only Dabba's first field).
