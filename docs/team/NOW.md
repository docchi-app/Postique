# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-23 ~22:35 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd .

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running
- Move and resize text (specs: features/basic-editing-spec.md on feat/basic-editing): engine 3a-1, undo and redo 3b-2 and screen 3a-2 are built, all on feat/edit-place @ 8922833 (basic-editing f1c2562f merged in). Not tested yet: layout A/B places on screen (accept 6), dragging words over a picked photo, second finger, the "words over words" note, keyboard up, drafts.mjs. Then 3b-1 (size, side wrap, line up, remove; white words on a pale photo need help), then Review DA.
- Home speed with the carousels: done @ 6dd02c7 (feat/carousels-1). At rest 50 ms a frame, main 67 (emulated slow phone). Scrolling hard: 50 ms against 33, more stalls (47 against 25 to 33), on a page 46% longer. Album still builds 5 papers at launch (~150 ms on a computer): follow-up.

## Done 23 Dec, on main
Editor taps (fix/editor-taps @ 228cb11): slide chips stay put after adding a slide; a tap opens the nearest words.
Reel fixes (feat/reel-fixes @ 9825dc7c): Photo size, Motion, last page, notes and play button no longer overlap, preview length equals the file, Status adds no song (D-090), AUTO off the frame name. qa/reel-phone.mjs 36/36. music-editor 2, drafts-reel 3 and drafts AC1 fail on main before it too.

## In progress: photo carousels batch 1 (D-100)
12 designs, ids w5-*, feat/carousels-1 @ 6dd02c7 (main merged in, ids dated 23 Dec: change if it goes live later). Fixes done, lead looked at all 12, both sheets (design/carousels-final, sheet/) sent to the owner 23 Dec ~21:00 IST: WAITING FOR THE OWNER'S OK, then main.
Owed after: Hindi native read, real phone, swipe video check.
Known limits: Photo on photo cuts a face at the far right of a wide photo just before the closing slide; some prints cover part of a face behind them; very long Hindi captions end in "…" in Photo on photo, Photo issue, White room; notification names differ from card names for 3 (homeSplit.ts NOTIF_NAME).
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## In progress: basic editing (D-101, D-102)
Owner approved, Plan DA done (5 STOPs, all in features/basic-editing-spec.md). feat/basic-editing @ f1c2562f = main + new lines (1a, 1b) + photo drag + carousels-1 @ 6dd02c7 + reel-fixes @ b7499e90 (a photo the person placed is not moved off a join; a drag starts from the zoom on screen). Before the last merges: enter-ui 40/40, seq-editor 57/57, photo-pan parts pass, drafts 151 ok + known AC1.
Checks on f1c2562f pass (photo-pan join needs PHOTOS=20 CARD_NAME="By hand"; its default 14 photos leave a spot empty). Test app from android.yml run 51376767884 sent to the owner 23 Dec ~22:05 IST: WAITING. To judge on a phone: Android Enter and the tick (Accept 11), photo drag smoothness (emulated slow phone 83 ms a frame, 67 at rest).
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
