# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-22. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd (owner: stays until this release is complete).

## Live on main
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## In progress: this release (D-092): R1 + bugs + transitions + 4 new templates
- Integration branch feat/creator-r1-fix3. Order: Review DA re-check → owner review page → ONE CI run (dispatch android.yml on the branch) → APK → owner retest → main only on the owner's OK.
- Reviews: da/r1-final-review 8f8150a, da/r1-ux-review 8d40301 (8 next-release items, 3 owner calls). Shots: design/factory-next4 f8/ to f10/.
- Known limits for the review page: drafts reordered then switched before the fix keep mixed-up names; words of removed items are dropped on a switch to Reel;
  "Hide name line" may blur the praise; old screenshots in Recent can show in Today; a 5-product Reel ends in rows without photos.
- Then merge docs/rules-tune (this branch) after the APK is out.

## Waiting on the owner (none blocking)
Festival greeting = next festival, neutral when none is near? · 8 smaller UX items next release? · "Remember products" next release? · Wrapped improvements early by OTA?

## Next (D-069)
R1.1 (video in any slot + on-device background removal, NATIVE_API 4) → music engine B-057 → Personal design round B-054 → editor feed loop B-055 → monthly template drop B-058.
Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing +10% on the APK; 3D template idea (needs owner OK).
Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test.

## Owner to do
- Add docchi-app/Postique to the monthly scout task trig_01DTe34RNN7MPKyjCPd4nqog before 1 Jan (else it cannot push).
- Delete merged branches (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.

Older state and session history: archive/now-2026-12-22.md. Lessons: gotchas.md.
