# Handoff: small faults A2, A4, A5 (branch `fix/small-drafts`)

Done: A4 (undo toast), A2 (`src/ui/useAgain.ts`, cases in `qa/small-editor.mjs twice`), A5 (`qa/editor-v2.mjs` repaired).
Open for the lead:
- `editor-v2.mjs`: 230 ok, 8 FAIL, all "Photo dump story", Words and Type at half, both sizes, en and hi. Not classified (app or check):
  a screenshot shows the first field and the style row roughly on screen, while the check measures them 48 to 108 px below the scroll box.
- `design-engine/swp-again.mjs c`: 2 FAIL ("held" and "words": Undo is not disabled), the same with the old `useAgain.ts`.
- Not checked: the guard that keeps both posts when another editor is already up (notification tap while in the editor).
- A late photo load that lands after leaving changes only the open post; a copy removed just before it is not brought back.
