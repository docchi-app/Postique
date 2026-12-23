# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-23 ~20:00 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd . Six child sessions, listed under "Running".

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (started 23 Dec ~19:50 IST; each reports to the lead)
- Reel fixes from the owner's two recordings, feat/reel-fixes from main: 3a session_01DKV8rjH1hRF66MyQwwPCoG (last page, real photos, suites) + 3b session_01DKV8rfv2YwDWhGMQ2ELLL6 (phone editor, saved video); code @ f43cc31, handoff/reel-fixes.md on the branch. Photo size and Motion do nothing in the Product reel, chip under the song button, words off the edge on cuts, empty space, last page, pacing; Photo dump words move with the photo. Bug fixes: main once passed.
- Carousels fixes (design DA report on da/carousels-design; no redesign): A done @ 5453e5d7 (M2-M8; qa/seq-saved.mjs 56/56, seq-editor 57/57). C handed off @ 09f44bef (crop merged, prints moved, not checked by eye). Now on feat/carousels-1: D1 session_01DKV8rhdKG6im873Vd5U14T (crop code only; rule: main face whole in its box, then clear of the join, then other faces) and D2 session_01DKV8rjcMY6dvW9mGmRMToT (wave5 files, looks at all 12, owner's two sheets on design/carousels-final). Review DA done (report on da/carousels-review). Editor bugs, fix/editor-taps from main: session_01DKV8rkGagG8vW5BWbBeSeh (Words chips jump back after adding a slide, LIVE on main; a tap picks the first text, not the nearest; editor flow of all 12). Then lead looks, owner sees all 12 and says OK, main.
- Photo drag done: feat/edit-photo @ a4c1b39, 9 of 10 Accept lines pass. Line 7 (lag) fails in the emulated slow phone (carousel drag median 83 ms a frame, 67 at rest, also before this slice; no GPU there): judge on a real phone in the test app. Reel thumbnail not checked.
- New lines, feat/basic-editing: look and judge session_01DKV8rhq6vzBUAAfibtuBiX; behaviour checks all passed @ 8b6ba3e7 (Accept 1a 4 and 6-10; line 11 is the lead's, on a phone).

## In progress: photo carousels batch 1 (D-100)
12 designs, ids w5-*, branch feat/carousels-1 @ 09f44bef; the older a6c431e3 is inside feat/basic-editing. Owner keeps all 12.
Owed before main: Home speed with 35 cards (4x CPU, noisy), Hindi native read, real phone, swipe video check, owner OK.
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## In progress: basic editing (D-101, D-102)
Owner approved, Plan DA done (5 STOPs, all in features/basic-editing-spec.md). Branch feat/basic-editing @ 38755342 = carousels + R1 candidate + main + slice 1a (Enter makes a new line; lab 567 tries, 0 fail).
Slice 1b built @ b45afe1: Accept 1a 1 passed (0 pixel differences), lead approved the ONE_LINE list. Accept 11 (Android Enter and the tick) not checked yet. Next: merge main and feat/edit-photo into feat/basic-editing → one test app.
Then 3a → 3b → Aa → 4 → 6, each in its own SESSION with the counter (owner, 22 Dec). Review DA before main.

## Next release list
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
