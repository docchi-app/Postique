# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-22 ~14:55 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd (owner: stays until this release is complete). No child is running.

## Live on main
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## In progress: this release (D-092 + D-098): R1 + bugs + transitions + 4 new templates + round 5
- Integration branch feat/creator-r1-fix3 @ b8f848be: everything merged, local suites done, round-5 review done (da/r1-round5-review f99321d5: 1 STOP fixed, 5 LATER).
- APK sent to the owner 22 Dec ~14:00 IST, from CI run 51008041946 (transcode and smoke jobs still running then). Its `video` job fails on two lines only: qa/video.mjs still wants every Short at 7 to 10.6 s, but the Twelve frames Short is 7 bars and the song sets its length (D-095): 11.2 s with no music, 24 s at 70 BPM.
- CI 51008041946 finished: transcode passed; smoke cancelled (emulator hang, known flake).
- Birthday carousels (owner, urgent for 22 Dec): Party table (w4-party-table) and Superhit (w4-superhit), feat/birthday-carousels @ 48359b1e = R1 + both. APK sent ~14:52 IST (run 51020200294). Design DA and Review DA were SKIPPED for the deadline: owed before main. Also owed: people photos instead of the cake/object samples, Hindi native read, scripts/trending-ids.mjs.
- NEXT: owner retests the APK → one fix round if needed → set the Twelve frames limit in qa/video.mjs → main only on the owner's explicit OK.

## Next release list
- Round-5 LATER items: research/r1-round5-review.md on da/r1-round5-review (Festival empty bands 203 to 242 px, up to 371 px in round frames without names).
- Two photos in round Festival frames; Before/after Reel on paper leaves the bottom empty; extreme price over the page number in Two columns; Festival days after 2027.
- Better chat header detection; the cut hint is below the fold at half sheet; the full sheet covers the page chips.
- Teach rows 8-12, 15-17, 19, 22, 23, 25, 27, 28; da/r1-ux-review items 7, 8, 10-14; r1-final-recheck N4-N6; r1-last-batch 2 LATER.
- "Remember products" is dropped (D-098).

## Waiting on the owner (none blocking)
- Birthday (D-099): picks from the 8 mockups (design/birthday 6c4d98b); own frame: build in the app, bring a picture, or both. Then Design DA → build. Samples show people, never animals.
- Basic editing (D-101): plan + mockup coming, then the owner's OK.
- Carousels (D-100): which kinds first. Then Plan DA → designer sheet → owner picks → build. features/carousels.md.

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
