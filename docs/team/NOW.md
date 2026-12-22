# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-22 ~18:10 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd . Children: two builders (basic editing) and one bug fix.

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## In progress: photo carousels batch 1 (D-100)
12 designs, ids w5-*, branch feat/carousels-1 @ a6c431e3, also inside feat/basic-editing. Owner keeps all 12.
Owed before main: Design DA, Review DA, Hindi native read, real phone, swipe video check, owner OK. Known: tap on the small date in w5-over picks the title; unfilled slots save as blurred copies.
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## In progress: basic editing (D-101, D-102)
Owner approved, Plan DA done (5 STOPs, all in features/basic-editing-spec.md). Branch feat/basic-editing @ 38755342 = carousels + R1 candidate + main + slice 1a (Enter makes a new line; lab 567 tries, 0 fail).
**PAUSED 22 Dec ~19:20 IST: weekly limit used up, extra usage is billed. Resume when the owner says so, or after the reset (Wed 23 Dec 7:30 PM IST), by messaging the sessions.** CI 51052118566 makes the test APK (ota must pass). Accept 11 (Android Enter and the tick) not checked yet. Slice 1b built @ b45afe1: Accept 1a 1 passed (0 pixel differences), lead approved the ONE_LINE list; sessions running: "new lines, look and judge" and "new lines, behaviour checks" (both feat/basic-editing) and photo drag (feat/edit-photo @ 7bfd3c9, session closed at its limit: Accept 1-6 and 10 pass with small gaps; left for a new session: 7, 8, 9, Creator saved file, carousel saved file vs preview, re-run accept 2 after the hold-while-picked change).
Then 3a → 3b → Aa → 4 → 6, each in its own SESSION with the counter (owner, 22 Dec). Review DA before main.

## In progress: live bug, two drafts of one template (owner, 22 Dec)
One draft per unfinished template: released to main 22 Dec (rule: same template, not shared or saved, none of the person's own photos → continued). Still to merge into feat/basic-editing.

## Next release list
- CI: the smoke emulator hangs on most runs; find out why or replace it.
- qa/drafts.mjs AC1 (drafts identical after a cold start) stops early on main: it looks for tool tabs some templates no longer show. Update the test.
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
