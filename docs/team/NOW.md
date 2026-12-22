# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-22 ~17:45 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd (owner: stays until this release is complete). Child: builder 1b (see basic editing).

## Live on main
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## In progress: this release (D-092 + D-098): R1 + bugs + transitions + 4 new templates + round 5
- Integration branch feat/creator-r1-fix3 @ b8f848be: everything merged, local suites done, round-5 review done (da/r1-round5-review f99321d5: 1 STOP fixed, 5 LATER).
- APK sent to the owner 22 Dec ~14:00 IST, from CI run 51008041946 (transcode and smoke jobs still running then). Its `video` job fails on two lines only: qa/video.mjs still wants every Short at 7 to 10.6 s, but the Twelve frames Short is 7 bars and the song sets its length (D-095): 11.2 s with no music, 24 s at 70 BPM.
- CI 51008041946 finished: transcode passed; smoke cancelled (emulator hang, known flake).
- Birthday carousels PARKED by the owner (not in the release): feat/birthday-carousels @ 48359b1e.
- **Photo carousels batch 1 (D-100, owner wants them 22 Dec):** 12 designs, ids w5-*, branch feat/carousels-1 @ a6c431e3 = R1 + the 12 + a fix for the Words ring sitting too high on every carousel. APK of 3e18c970 (no ring fix) sent ~15:22 IST. Waiting: which numbers to drop (w5-inset and w5-over are near twins).
  Owed before main: Design DA, Review DA, Hindi native read, real phone, swipe video check, scripts/trending-ids.mjs. Known: tap on the small date in w5-over picks the title; unfilled slots save as blurred copies.
  CI 51026028490: `video` failed on the Twelve frames limit only; `ota` FAILED (rollback and reset steps; no update code changed; passed on b8f848be and 48359b1e), likely a slow emulator but unproven: the next run must pass.
- **Owner: "R1 ok" (22 Dec ~17:10 IST) = phone test passed.** Release branch feat/creator-r1-fix3 @ dc1208a4 = R1 + main + counter ids + Twelve frames limit; CI dispatched. Carousels and editing are NOT in it. NEXT: CI green (smoke and ota included) + the owner's explicit yes to go live → push to main.

## In progress: basic editing (D-101, D-102)
Owner approved, Plan DA done (5 STOPs, all in features/basic-editing-spec.md). Branch feat/basic-editing @ 38755342 = carousels + R1 candidate + main + slice 1a (Enter makes a new line; lab 567 tries, 0 fail).
CI 51052118566 makes the test APK (ota must pass). Accept 11 (Android Enter and the tick) not checked yet. Slice 1b runs in its own session "Builder: new lines, slice 1b".
Then 2 → 3a → 3b → Aa → 4 → 6, each in its own SESSION with the counter (owner, 22 Dec). Review DA before main.

## Next release list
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
- Delete merged branches (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.

Older state and session history: archive/now-2026-12-22.md. Lessons: gotchas.md.
