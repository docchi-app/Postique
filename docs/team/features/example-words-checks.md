# Example words: the older checks (branch `feat/example-words-checks`)

Helper `qa/anyway.mjs`: goes on with "Save anyway" / "Share anyway", does nothing without the reminder. Added after all 40 preview taps in 36 files (added lines only). "base" = `origin/fix/small-2`.

## Run: green (12)
back, cancel-slides, first-save (in its three parts, 63/63), first-user-a, font-late (still, draft), font-wait, late-faces, music-exports, music-save, seq-editor, slowcancel, swp-gone

## Run: red (11), none new
- small-save: 13/14 at 360 and 412; only "Home does not move when the drafts arrive" (known red, not re-run on base)
- same failures on base: drafts-back (1), editor-v2 (8), seq-saved (5), trending (4), reels-ui (5, then stops)
- loadersheet: 3 fail here, the same 3 and 1 more on base
- stop with 0 passed, same on base, so they prove nothing about the helper: nativesave, reels-shots
- cut at 7 min here and on base, same failures up to there: word-drag (6), design-engine/app-saves (7)

## Changed, not run (13)
audit-ui, drafts, drafts-export, drafts-net, enter-ui, exporttime, hide-old-drafts, olddraft, overlay-touch, photo-pan/outputs, scroll-lock, seq-memory (needs a folder of photos), swp-late

## Also
- first-photo (not changed, no preview tap): 23/23 at 360 and 412
- example-words.test.mjs: 11/11; the left-out-slide test fails when `savedDraft` is swapped out (done in memory, src untouched)
- Pictures `qa/shots/example-words/`: title and button height match other sheets. To consider: no ✕ (the Save sheet has one); "and 1 more" hides a single word; a lone "down" reads oddly
