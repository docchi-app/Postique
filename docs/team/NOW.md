# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-23 ~21:00 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd . Four child sessions, under "Running".

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running
- Reel fixes, feat/reel-fixes @ d2fcbf07: last page, photos, Photo size, Motion, chip overlap done. 3c session_01DKV8rjZbamneADuKnB1RM6: no-song length (preview 9.60 s, file 9.24 s), AUTO over "Scallop", Status play button over the picture, suites never run. Then lead looks → main.
- Home speed with the carousels, feat/carousels-1: session_01DKV8rggob5maYDQwBZkwXn. Measured twice: at rest 233 ms a frame against 100 to 133 on main, a stall of about 1 s while scrolling. Must be fixed before main.
- Move and resize text: spec 3a + 3b approved by the lead (features/basic-editing-spec.md on feat/basic-editing @ dc2fb082). 3a-1 engine session_01DKV8rgp68pFVbsD4EQFhCL on feat/edit-place; 3b-2 undo and redo session_01DKV8rgtZXSuGfZvtPFsSzE on feat/edit-undo. Then 3a-2 screen (after both; needs 3a-1's types), then 3b-1.

## Done 23 Dec, on main
Editor taps (fix/editor-taps @ 228cb11): slide chips stay put after adding a slide; a tap opens the nearest words. qa/editor-taps.mjs 5/5, drafts 151 ok + known AC1.

## In progress: photo carousels batch 1 (D-100)
12 designs, ids w5-*, feat/carousels-1 @ 54b7314e (main merged in, ids dated 23 Dec: change if it goes live later). Fixes done, lead looked at all 12, both sheets (design/carousels-final, sheet/) sent to the owner 23 Dec ~21:00 IST: WAITING FOR THE OWNER'S OK, then main.
Owed before main: Home speed (above). Owed after: Hindi native read, real phone, swipe video check.
Known limits: Photo on photo cuts a face at the far right of a wide photo just before the closing slide; some prints cover part of a face behind them; very long Hindi captions end in "…" in Photo on photo, Photo issue, White room; notification names differ from card names for 3 (homeSplit.ts NOTIF_NAME).
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## In progress: basic editing (D-101, D-102)
Owner approved, Plan DA done (5 STOPs, all in features/basic-editing-spec.md). feat/basic-editing @ dc2fb082 = main + new lines (1a, 1b) + photo drag (feat/edit-photo a4c1b39) + older carousels. On the merge: enter-ui 40/40, seq-editor 57/57, photo-pan parts pass, drafts 151 ok + known AC1.
Next: merge carousels-1, reel-fixes and main in → android.yml → one test app for the owner. To judge on a phone: Android Enter and the tick (Accept 11), photo drag smoothness (emulated slow phone 83 ms a frame, 67 at rest).
Open by eye: a cover title's 2nd line runs over the sample head; dumpgrid note's 2nd line rises onto the sample face. Reel thumbnail with a moved photo not checked.
Then 3a → 3b (running, above) → Aa → 4 → 6, each in its own SESSION with the counter (owner, 22 Dec). Review DA before main.

## Next release list
- First-open photo hint pulse never shows (.preview-canvas is a div). creator-b0 (2) and creator-a A6 checks fail on main too. w5-over uses one colour only.
- New In (cr-newin): the caption reads draft key `name`, not the typed `b1.name`, so a typed item name may not reach the caption. Seen in code, not checked on main.
- CI: the smoke emulator hangs on most runs; find out why or replace it.
- qa/drafts.mjs AC1 (drafts identical after a cold start) stops early on main: it looks for tool tabs some templates no longer show. Update the test. qa/drafts-export.mjs is old too (expects 23 photos, Photo dump now takes 13); with 13 the restored draft exports byte-identical files on main, AC6 times out, cause not checked. trending.test.mjs hangs after 9 ok.
- Round-5 LATER items: research/r1-round5-review.md on da/r1-round5-review (Festival empty bands 203 to 242 px, up to 371 px in round frames without names).
- Two photos in round Festival frames; Before/after Reel on paper leaves the bottom empty; extreme price over the page number in Two columns; Festival days after 2027.
- Better chat header detection; the cut hint is below the fold at half sheet; the full sheet covers the page chips.
- Teach rows 8-12, 15-17, 19, 22, 23, 25, 27, 28; da/r1-ux-review items 7, 8, 10-14; r1-final-recheck N4-N6; r1-last-batch 2 LATER.
- "Remember products" is dropped (D-098).

## Waiting on the owner (none blocking)
- Birthday (D-099): picks from the 8 mockups (design/birthday 6c4d98b); own frame: build in the app, bring a picture, or both. Then Design DA → build. Samples show people, never animals.

## Next (D-069)
Basic editing (D-101), birthday + own frame → carousels → R1.1 (video in any slot + on-device background removal, NATIVE_API 4) → music engine B-057 → Personal design round B-054 → editor feed loop B-055 → monthly template drop B-058.
Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing +10% on the APK; 3D template idea (needs owner OK).
Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test.

## Owner to do
- Add docchi-app/Postique to the monthly scout task trig_01DTe34RNN7MPKyjCPd4nqog before 1 Jan (else it cannot push).
- Delete merged branches: feat/creator-r1, feat/creator-r1-fix2, feat/creator-r1-fix3 (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.

Older state and session history: archive/now-2026-12-22.md. Lessons: gotchas.md.
