# B-043 stale QA scripts + B-044 Colour sheet empty band
Status: live (merged 2026-12-17) · Tier: T1 (lead skips the Plan DA: one test-only item + one layout bug; Review DA still runs) · Branch: fix/b043-b044
Report to: session_01DKV8rguuscbqu4KEessMUJ   (use this id with send_message, not "@parent")

## Goal
B-043: the QA gate is green on main again, so a real regression can't hide among known failures. B-044: no empty band under a single row in a half-height sheet (qa.md "UI polish").

## Non-goals
No behaviour change in the app for B-043 (scripts only, unless a script proves a real app bug: then STOP and report it). No new sheet design for B-044.

## Context to read
docs/team/START.md, qa.md (gate + UI polish), features/b041-sheet-touch.md, features/editor-v2.md (detents). backlog.md B-043, B-044.
Code: src/ui/Editor.tsx (sheet, detents ~L1750–1980, `half` panels ~L2155), src/styles.css (sheet), qa/editor-v2.mjs, qa/wave1-editor.mjs, qa/scroll-lock.mjs, qa/drafts-reel.mjs.

## Acceptance criteria
AC1 qa/editor-v2.mjs (13 fails on main), qa/wave1-editor.mjs (3), qa/scroll-lock.mjs (.ns-sheet timeout) and the drafts-reel "main drops reel" check pass on the branch. For each failure say why it was stale (which change moved the UI: B-041, W1 look, music W3, editor-v2 back) and what the check now asserts. Never delete a check to make it pass; rewrite it to test the same user promise on today's UI.
AC2 Run the same scripts on main first and record the failure counts (before/after table).
AC3 B-044: at half detent, the Colour sheet has no empty band above or below its swatch row: gap from the last content row to the sheet bottom ≤ the sheet's standard bottom padding (+ safe area), on 360×800, 393×873 and 412×915. Same for the Photos half (band under the strip). Check every other tool's half sheet with one row (Type, Filter, Look sub-tabs, Music) for the same band and fix it the same way.
AC4 The fix is content-fitted half height (sheet height follows content up to the current half cap), not per-tool magic numbers. Detent drag, the half↔full toggle, keyboard-open and back still work (qa/back.mjs, qa/iso-touch.mjs, B-041 checks).
AC5 Phone-real before/after shots (360×800 + 412×915, Colour, Photos and any other fixed tool, half detent) on a design/b044 branch (never on the fix branch), plus the qa.md UI polish checklist ticked.
AC6 No regression: qa.md gate scripts for editor/sheets/music UI pass.

## Files owned
qa/editor-v2.mjs, qa/wave1-editor.mjs, qa/scroll-lock.mjs, qa/drafts-reel.mjs, src/ui/Editor.tsx (sheet height only), src/styles.css (sheet rules). Do NOT touch src/engine/export.ts, videoBudget.ts, ExportSheet.tsx, qa/vrung.mjs, qa/music-save.mjs, qa/audio-sync.mjs, qa/video.mjs (B-042a is in flight on those).

## Defaults
Q1 If a stale check covers a feature that was removed on purpose → default: delete that one check and say which decision removed it (D-id).
Q2 If the half cap must change for B-044 → default: no; only shrink to content.

## QA steps
qa.md gate; the four scripts above; back/iso-touch; shots as in AC5. simplify + code-review skills on the diff.

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting; never wait for a "go". Hand off at 250K. Don't loop-poll CI.

## DA outcome
## Built
B-043: editor-v2 13→0 (12 stale Type-half checks now assert B-041's intent: first row fits + next row peeks ≥24 px; 1 real Hindi Words clip fixed), wave1-editor 3→0 (19 Personal cards), drafts-reel 1→0 (gate run uses the previous main commit as URL_A; PRE_REEL=1 keeps the old check), scroll-lock not reproducible (43/43; needs build:native first).
B-044: one half height per template (story = tallest one-row tool, reel/carousel = cap), no sheet movement on tool switch (0 px), carousels keep the cap with spare room above the slide (chips→sheet gap 20 px on all sizes), Type/Words scroll inside the half with a fade cue. New qa/sheet-band.mjs. Shots design/b044 qa-shots/b044-r2.
## Review DA findings + resolution
Round 1 (session_01DKV8rixRF9ZPFiQbeCBuZU): B-043 OK; B-044 MUST tool-switch jump + carousel void → fixed (a4a93f0). Left: shorter tools (Colour, Photos) still have ~65–95 px spare under the row inside the shared half → B-046.
## Decisions
