# NOW (live handover; rewrite on every state change)
Lead: lead #7 session_01DKV8rijNRxuo9iTK1T4AXY (created by lead #6, rotated at ~300K after drafts R1). Lead #6 was session_01DKV8ri5YqkWZ8wE4745obw. Lead #5 session_01DKV8ripTGwZ1S89t6tHxyW; #4 session_01DKV8rfyozw15ghc9a3tFzj; #3 session_01DKV8rj6ia5C3DnqwkSg4Yj; #2 session_01DKV8rg8Y8HYnRCZycSHkqx; #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: 7a88600 (coach line '?' removed) on 3ca877e (drafts R1 LIVE f3d2a22 + polish d5b8557: card menu unclipped, language only in Settings; CI smoke fixed for editor-v2 back)

## Live children
(owner 10:30Z: run sessions in parallel, no stuck sessions → lead checks all children every 10 min, interrupts any silent >15 min)
- save(34) = flake (app code identical to green 775e776; fresh run 49776972423 on 1bfafe5 save green); fixer archived. If it recurs: add a retry +
  PQ_LOG in cleanOldBatches (it swallows errors). Watch it on the final merge run.
- R2 Review DA done 10:40Z (1 MUST save(34), 4 SHOULD, see drafts.md), archived. SHOULD fixer session_01DKV8rjZPRkd5wxQitv3MJM (Sonnet high, 10:41Z):
  S2 ids CI check, S3 public-version assert, S4 cancel shown notification, L1 ledger ack. Soft-ask-over-toast → builder 2.
- Trending: Review DA done (3 MUST), fix round 1 done @ 962ccdd (11:31Z); builder session_01DKV8rkHDNee5wAFG2wEakP polls android CI.
  Watch: android `ota` job ran >40 min on 9a3f908 (also hung 28 min on R2 earlier) → if it recurs on main, add a job timeout.
  Next: owner review page (R2 + trending shots, one artifact) once both CI green; trending deploy waits on owner Cloudflare setup.
  Deploy blocked on OWNER Cloudflare setup (steps in trending.md); code + local tests proceed meanwhile.
- R2 builder 1 session_01DKV8rfcB1R2iJXhhtymyPX hit 344K, archived 09:04Z after pushing a0e76cb (qa/notify-ui.mjs + notify-mock.mjs, UNVERIFIED, no shot script).
  Smoke failed on 98d9a52 (same symptoms as the main flake; simplify touched seen.ts/run.ts/App.tsx) → builder 2 checks CI run 49759708223 first.
  Builder 2 session_01DKV8riAjtYVjLByE4S3XWN started 09:03Z from 98d9a52 (owns CI fixes, rename Alerts→Notifications, code-review, shots on design/draft-nudges, AC report). Builder 1 TODO list: CI 49758411563 notify emulator job (AC8b/AC12, expect fix rounds on notify.sh dump parsing),
  code-review skill, owner shots on design/* (shade shots via CI), AC-by-AC report. Deviations kept: window end exclusive, pre-10:00 target → same-day 19:00, ignored = untapped at next plan, notifName ≤12 chars, Notify.getInfo instead of NativeInfo.
- R2 Plan DA done (5 MUST all taken, D-039; LATER → B-034), archived. Next after builder: Review DA → owner shots + APK phone test.
- 09:50Z: branch @ 775e776, CI 49765640495: notify (AC8b) green, apk/ota-guards/save/video green; SMOKE red on 3 commits in a row
  → 10:46Z proven FLAKE (same sha 98d9a52 pass+fail; app answers back in ~1.5 s; GMS thrash lags presses ~20 s). Wait reverted to 15 s in 0edf385.
  Real bug found: android/ci/ota.sh hardcoded ota/dev/v1 but NATIVE_API 2 publishes to v2 → fixed 0edf385 (OTA job never green on R2 before). Web shots on design/draft-nudges 4f06a18 (qa-shots/draft-nudges, en+hi).
  Rename not needed: visible label is already "Notifications" (en+hi); only internal keys say alerts (lead verified). 10:24Z builder interrupted
  and replied: measuring back→Home vs main, will revert the 40 s wait; also asked to check save(34) old-batch failure. Emulator shade shots on feat/draft-nudges-shots.
CI: green on 7a88600 (Android smoke flaked once, rerun passed 08:46Z).

## First steps for lead #7 (owner 2026-12-16 ~08:30Z: "use your recommended wording, start R2"; owner already said go, don't ask again)
1. Tell the owner you're up (one line).
2. R2 notifications: plan is in features/drafts.md "R2 plan" (D-038). Run a Plan DA (Opus medium) on it now → write the R2 spec section
   (feat/draft-nudges, NATIVE_API 2, AC8 + new ACs: baseline-on-first-run, no notification for old templates, quiet hours/caps, copy length CI,
   web build has no plugin) → Sonnet builder → Review DA → owner shots (artifact page, phone-real) + owner phone test of the new APK.
3. ANSWERED D-040 (owner 10:10Z): trending = automatic from usage, B-035; lead proposes design after R2. Old text: trending-by-usage needs uploading usage counts (breaks D-004,
   About text, AC9). Options (a) opt-in anonymous counts when a backend exists, (b) lead/trend brief picks "trending" by hand in a bundle,
   (c) drop. Lead #6 recommended (b) now, (a) later. Asked the owner at ~08:35Z.
4. Lessons: builder hit 480K context on R1 → tell builders to report at 300K and hand off from the last pushed commit; check BOTH CI workflows
   after every merge; on review pages check popovers inside horizontal scrollers.

## Next
- R2 notifications (now, see First steps) → B-032/B-031 editor follow-ups, B-029 polish leftovers, B-030 crop drag/pinch, B-025, B-021.
- Owner rules: message the owner only when a batch is done or blocked; owner reviews need phone-real mockups as a Claude artifact page.

## Owner to do
- (done) OTA phone test PASS: 8aa6cc5 → aa7e191 after cold start (features/ota-updates.md).
- Phone feel of wave 0 (swipe on Photo dump 4; headless p50 50 ms = shoreline).
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12, research/audit-1b, feat/ota, feat/ota-2, feat/wave0, feat/wave1, feat/variable-slides, design/wave0, design/wave1, design/variable-slides (mockups now superseded), review/wave1-shots, fix/polish-1, feat/editor-v2, design/editor-v2, design/drafts.
- Review the 42-line Hinglish bank; swipe file of 20–30 example posts (chat only, never in repo); Sentry DSN (P2); cheap Android 9 phone test; native save/share checks (WhatsApp/IG multi-file, Samsung Gallery/Google Photos album).

## Done (lead #6, 2026-12-15/16)
- drafts R1 merged f3d2a22 (builder + Review DA 0 MUST + fix round, owner approved shots D-037). Owner follow-ups merged d5b8557 (lead T0). B-033 leftovers.
- CI smoke (android/ci/smoke.sh) was red since editor-v2 7737caa: back now steps the sheet down first; script allows 3 presses (3ca877e).

## Done today (lead #5)
- editor-v2 (direction A) merged 7737caa after 2 Design DAs, Review DA + fix round, owner-approved shots (D-033, D-035, D-036). Leftovers B-031, B-032.
- polish-1 (B-026/027/028) merged a0c7c52 after Plan DA + Review DA (1 fix round), D-032. Leftovers → B-029.

## Done today (lead #4)
- OTA phone test PASS. Wave 1 merged 7c629c1, variable slides merged 99f9dee (both 2 Review DA rounds, owner approved, D-031). 9 retired templates stay hidden. Live smoke clean.

## Done today (lead #3)
- Audit 1B merged (research/audit-1b.md): 20 keepers, retire 23; monthrecap calendar now follows month/year (0c186e9); nowplaying hidden (D-029).
- OTA merged 8aa6cc5 after 2 Review DA rounds; first publication dispatched (ota_flag=none) → live manifest a496ada. Runbook in features/ota-updates.md. Docs-only pushes ship no bundle.
- Wave 0 merged aa7e191 (Year wrapped 5, Photo dump 4, Tips 5 lead Home; Example words English | Hinglish | My words).
- Wave 1 designed + owner approved (D-030); mockups on design/wave1 (docs/team/mockups/wave1/, home/ incl. webm).
- Backlog added: B-021..B-026.

## Settings
- maxDpr2 ON by default, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF.

## Gotchas
- NATIVE_API bump moves the OTA dev channel path (ota/dev/vN/): CI scripts must not hardcode v1.
- GMS thrash on the CI emulator makes smoke/save fail intermittently; prove a regression with the same sha on two runs before blaming code.
- After every merge check BOTH workflows (Pages + Android debug APK). The smoke job was red for 3 merges unnoticed.
- Review pages: check popovers/menus inside horizontal scrollers (clipping) before sending to the owner.
- Push to main = production deploy (Pages ~1 min) AND, if app paths changed, a new OTA bundle to every phone (applies at next cold start). Rollback = revert commit or ota_flag=reset; never force-push an older commit.
- CI emulator flakes (Play services restart kills the app; smoke/save): rerun failed jobs once (gh api -X POST .../runs/<id>/rerun-failed-jobs) before suspecting code.
- The auto-mode classifier blocks force-pushes: tell builders to add commits or push a new branch name (e.g. feat/x-2), never rebase+force.
- Builders' "done" reports sometimes go to the previous lead; check list_sessions children too.
- Mockup JPGs never on feature branches or main (public KB, size); they live on design/* branches.
- qa/same and qa/exports need the dev server (harness.html), not vite preview.
- Branch deletion and repo creation are refused from sessions (403).
