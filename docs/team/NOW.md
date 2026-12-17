# NOW (live handover; rewrite on every state change)
Lead: lead #8 session_01DKV8rgtwq7o6zXMSDe4a8s (created 04:00 IST 2026-12-17 by lead #7 session_01DKV8rijNRxuo9iTK1T4AXY, owner-ordered rotation). Earlier leads: #6 session_01DKV8ri5YqkWZ8wE4745obw, #5 session_01DKV8ripTGwZ1S89t6tHxyW, #4 session_01DKV8rfyozw15ghc9a3tFzj, #3 session_01DKV8rj6ia5C3DnqwkSg4Yj, #2 session_01DKV8rg8Y8HYnRCZycSHkqx, #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: see git log. LIVE since 2026-12-16: R2 notifications (NATIVE_API 2, OTA channel v2), new Home look (W1, tab bar flagged off), beat engine + Short/Long + 8 transitions with live tiles (W2/W2b), Photo dump Reel (w2-beatdump), size guard. Trending OFF until launch (D-050).

## FIRST, at utmost priority (owner): B-041 (docs/team/backlog.md), all together
1. Swiping inside editor sheets (vertical body; horizontal photo strip/pills/tiles) often doesn't respond until the owner touches elsewhere. Must be instant like Instagram/CapCut. Test with REAL touch events (CDP Input.dispatchTouchEvent with mobile emulation, plus the Android emulator), not wheel/mouse.
2. The Type sheet doesn't scroll at the half detent (the Animation row is cut off).
3. Carousel preview slides go under the header/preview row.
Plus a sweep of every sheet × detent × template (carousel/story) at 390/360, en+hi. Owner shot: branch design/owner-bugs-1217.
Process: Design DA audit → builder → owner shots + APK. Owner wants it fast; no stuck sessions.
- 22:31Z lead #8 (session_01DKV8rgtwq7o6zXMSDe4a8s) up. Design DA session_01DKV8rkQkoc7BPAyZBErjDW auditing (real-touch CDP repro + root causes; output design/b041-audit, docs/team/reviews/b041-design-da.md). DA DONE 22:52Z (design/b041-audit 8cbb20b, root cause: `.a-sheet *` overscroll-behavior contain). Spec features/b041-sheet-touch.md (ca9af4b). Builder session_01DKV8rfzZQLHFe2kpTb3AxD on fix/sheet-touch (22:53Z). BUILT cea3719: gate 54→0 FAIL, overlays 25/25, sweep 0 MUST, CI green 49931813981, Android touch job added. Design DA re-check PASS (archived). Builder fixing 2 SHOULDs (scrollTop reset on tool change, 360 hi peek). Then lead merges to main (T1) → owner page (draft in lead scratchpad) + main APK.
- W3 Review DA session_01DKV8rkR69NJDF133kEMwyd re-pointed to lead #8.

## In flight: music release 1 (W3), features/music-w3.md
- feat/music-w3 @ 69da2c9 (Review DA done: 1 MUST fixed (musicFirst leak), 0 open; NO regressions vs main; shots design/music-w3-review 90cad8a; CI green run 49918470438). Review DA to archive.
- W3 polish builder session_01DKV8rkHrKTbRxCis8onyTa on fix/music-w3-polish (SHOULDs: honest "Saves with music" gated on probeWebCodecs, result-card copy, offline reason, polish, music sheets close/swipe). No CI dispatch by it.
- W3 polish DONE 00:03Z: fix/music-w3-polish @ 9f914c6, shots design/music-w3-polish 4dc1227, all W3 scripts green. Next: after B-041 merges, the same builder merges main into fix/music-w3-polish (conflicts Editor.tsx reelBlock, ReelPanel.tsx, qa/reels-ui.mjs), re-runs scripts, owns android.yml on it.
- OTA GOTCHA: a branch APK keeps its own bundle only while its commit time is newer than the live main bundle (ota.ts ignores older bundles); the next app merge to main replaces it at the 2nd cold start. So the owner's W3 APK must be built on top of current main.
- Plan: when B-041 and W3 polish are done → one combined owner page (B-041 shots + music shots + exports WITH sound) + ONE APK from a preview branch (main+fix/sheet-touch+feat/music-w3+polish) → owner OK → merge B-041 to main, then W3 (flips musicTab). Check OTA v2 after.
- Owner phone (S24 Ultra) has the fast path. D-051 slow path = B-042, the NEXT package.

## Owner prefs and decisions this session (see decisions D-044..D-053)
- Message the owner only for done/blocked; review pages as Claude artifacts (phone-real shots); never write "published", say "created/updated".
- Music: Postique beats (8 approved, D-052) + My songs first; trending later (Apple terms: no sync, no analysis). The whole app moves to the mockup look step by step. Transitions: Auto + 7 styles.
- Gemini "ears" (Claudio MCP) deferred; the owner said "tomorrow".
- AAC via WASM ships with an About notice; licence review before Play launch.

## Children rules (learned the hard way)
- Builders: report at 250K and hand off; interrupt any child polling CI past that (W2 hit 582K, W3b 613K).
- Only ONE session dispatches CI per branch (android.yml concurrency cancels in-progress runs). Docs-only pushes don't trigger android.yml.
- create_session with source_revision may clone a stale commit if a push races; tell the child the exact sha.

## Gotchas
- GOTCHA: after a NATIVE_API bump the first Pages run fails to pack (no live manifest for the new v): dispatch pages.yml by hand with ota_flag=none (done 17:06Z: v2 live at 06927e8; v1 stays at ab739df for older APKs).
- GOTCHA: android.yml uses concurrency cancel-in-progress per ref. Only ONE session runs or dispatches CI on a branch; run control runs on a separate branch (e.g. ci/ota-control). The ota job failed AC1 on 2 of 3 attempts with the same app code: flaky, B-039 harden the label read.
- notify CI: the test APK must not take the live OTA (fixed d23ac88); lock-screen checks run on a tall screen.
- First Pages run after a NATIVE_API bump: dispatch pages.yml with ota_flag=none.

## Archive of the 2026-12-16 lead #7 log
## Scheduled (owner)
- 04:00 IST 2026-12-17 (22:30Z): start B-041 owner bugs, ALL TOGETHER, utmost priority: (3) swipe/scroll in sheets (vertical + horizontal) often doesn't respond until other touches; (1) Type sheet scroll at half detent; (2) carousel under the header; plus a sweep for similar. BEFORE starting: if the current work (W1/W2 review + merge) is complete, ROTATE THE LEAD: create a new lead session, hand off via NOW.md, and the new lead runs B-041.

## Live children
- Status size guard MERGED ab739df (14:46Z; CI green after a hung smoke job was re-run); builder archived. Check the OTA manifest sha.
- Music (D-047..D-049): plan features/music.md. Release 1 = Postique beats + My songs; trending later. Mockup round 3 Kbkv6A7kYbvMRBzKkhQh7q (design session session_01DKV8rkRBMgWH89poRY4rMM idle). Spikes: S2 audio export session_01DKV8rhAWi4W9FCHYHHGVwG (spike/audio-export), S3 beats generator session_01DKV8rh4givPr5GRgJckABK (spike/beats-gen, owner listening page). Never merge spikes.
- GOTCHA: after a NATIVE_API bump the first Pages run fails to pack (no live manifest for the new v): dispatch pages.yml by hand with ota_flag=none (done 17:06Z: v2 live at 06927e8; v1 stays at ab739df for older APKs).
- GOTCHA: android.yml uses concurrency cancel-in-progress per ref. Only ONE session runs or dispatches CI on a branch; run control runs on a separate branch (e.g. ci/ota-control). The ota job failed AC1 on 2 of 3 attempts with the same app code: flaky, B-039 harden the label read.
- Music library v1 (D-052): branch music/library-v1 @ 23e4fcf (music/v1/: 8 tracks + maps + index + CREDITS). W3 merges it. Generator on spike/beats-gen; S3 archived.
- W3 spec ready: features/music-w3.md. Preconditions: W1+W2 merged plus lead T0; then the lead cuts feat/music-w3, commits §2 contract verbatim, spawns W3a and W3b. W3 merges to main only once owner-approved tracks are in music/v1/. Owner OQs (defaults): AAC with About notice and licence review before Play; no H.264 → silent save with honest copy; beats download on first use; Reels with music on both Home sides.
- W3 BUILT: feat/music-w3 @ b194057 (W3a + W3b final; both builders archived). Review DA session_01DKV8rkR69NJDF133kEMwyd is running (it may fix MUSTs on fix/music-w3-review). It must verify the builders' claim that editor-v2/home-tabs/scroll-lock/wave1-editor/back fail on feat/music-w3: are they regressions vs main? Then owner shots + APK, then merge to main.
- notify CI fixed (d23ac88, test-only: no live OTA in test APK, tall lock screen, tap verify). W2b tiles merged 27524f5. W3a final merged into feat/music-w3 (02e0176), W3a archived. W3b session_01DKV8riYRN6XJ9xP2HQANZP finishing (3ffd937). Owner phone audio check: fast path OK (S24U, ±16.7 ms). D-051 slow path = B-042 after W3.
- W3 RUNNING: integration branch feat/music-w3 (contract 078e491 + library merge 396beb8). W3a session_01DKV8rjN827hdKYUEyPYFQi (feat/music-w3a, library + Music tab). W3b session_01DKV8riYRN6XJ9xP2HQANZP (feat/music-w3b, audio + editor bar + My songs; task 0 phone check → lead picks native (new APK) vs WASM per D-051). Lead merges each M1 into feat/music-w3.
- W1+W2 MERGED (D-053): 4403f06, 1c7d4bb, T0 e249ea9. Next: W2b tiles follow-up merge; then W3 per features/music-w3.md §1 (cut feat/music-w3 from main, commit the §2 contract, spawn W3a and W3b; include branch music/library-v1).
- OWNER REVIEW PAGE (W1 + W2): https://claude.ai/artifact/T419UH6jMLFgYPnfUNP1yK. W2 archived at 582K context (it kept polling CI without reading messages); its work is done at feat/beat-engine 8f3b456. W2b session_01DKV8rkNgXYFi1QaphLP7p7 is building the live per-effect transition tiles (lead MUST). W1 CI is all green (smoke hung, then passed on re-run).
- W1 DONE (builder archived): feat/look-home @ b4e403f; shots design/look-home bdb20f3 qa-shots/look-home/. CI run 49870065032: all green but smoke, which was still running; a smoke/notify failure earlier may be from the popSettled refactor in App.tsx leaveForTap (unproven). Wrong Claude-Session trailer on b8ba66f (left as is).
- Music R1 builders (spec features/music-r1.md): W1 Home look + tab bar session_01DKV8rhYXHkvEbUfr8tKxZy (feat/look-home); W2 beat engine session_01DKV8rhjGCDxxVCGXakJXK9 (feat/beat-engine). Plan DA session_01DKV8rkLogFHGtXsTXUQ1mz done → archive. After both merge, lead T0: homeSplit kind 'reel' + fold reels/strings into i18n.
- Music build started (owner 17:00Z: "build the other parts; keep checking audio as we go"). Plan DA session_01DKV8rkLogFHGtXsTXUQ1mz → spec/music-r1 (W1 Home look + tab bar behind a flag; W2 engine: beat plan, Short/Long, 8 transitions; W3 after S2). S3 round 2: owner liked EDM, the rest too slow → more energy, CC0 recorded Indian one-shots, 11 tracks.
- R2 MERGED d637337 (owner OK, D-050); trending OFF eac20c8 (re-enable at launch: counter.json url + trending-block off:false). Check that OTA ota/dev/v2/manifest matches main and that both workflows are green.
- R2 re-test page for the owner: https://claude.ai/artifact/MsjhoTvBXJt6GusAPXGkGj (shade-v2 shots 728fec5; helper archived). APK waits on ota green: AC1 fails on 8ea05f5 twice; A2 is diagnosing.
(owner 10:30Z: run sessions in parallel, no stuck sessions → lead checks all children every 10 min, interrupts foreground CI loops / silent >15 min)
- R2 builder 3 DONE @ dc7281d: AC3 was a stale test (fixed); ALL Android jobs green run 49788036172; full AC report in session (archived):
  AC8a 43, AC8b 29 ok, AC12, AC13, AC14, AC9/10 ok; drafts 173, drafts-back 26, back, same.mjs 0 diffs. Not tested: old APK on new bundle, reboot re-arm.
- R2 emulator helper session_01DKV8rjWgxYxndx1yMv1JYY: emu-run.sh DONE (2 green runs same sha 9820e7e; lead fast-forwarded feat/draft-nudges
  to 9820e7e). Shade/lock shots job hung 34 min (run 49789435576) → helper fixing; not blocking.
- 12:40Z OWNER phone test (APK run 49790311494): soft-ask + Settings OK; reminder not seen yet (window). Issues D-044 → UI polish builder
  session_01DKV8rjbJ2cduwLp8usSAzF on feat/draft-nudges (remove fake preview in soft-ask, editor sheet clipping/padding, global scroll lock)
  Design DA done (shots design/audit-ui). Builder A (archived, 266K, idled awaiting 'go') pushed scroll lock 6411807; builder B done 8a11a3f
  (archived). Remaining → builder A2 session_01DKV8rhrtbDwqxNCvNqQ8Ww (14:03Z): editor M1-M7, S13-15, ✕, lock-screen draft text, small icon.
  Shots helper re-shoots shade/lock after A's fix. UI polish checklist added to qa.md.
  Then new APK → owner re-test. R2 merge after owner OK.
- R2 builder 2 session_01DKV8riAjtYVjLByE4S3XWN at 282K, went idle with red CI → asked for handoff note, then archive.
- Trending LIVE: merged 7df2f94, Worker deployed + verified (400/401), counting on a0e019b. Builder session_01DKV8rkHDNee5wAFG2wEakP → archive.
  Watch: first nightly trending run 02:17Z (Action summary saves/day); main CI for 7df2f94/a0e019b (check BOTH workflows).
- R2 state: branch @ 36d29df; Review DA + SHOULD fixes done; web shots design/draft-nudges 4f06a18. save(34) cause = GMS kill before Home renders
  (save.sh relaunch once). Earlier smoke "slowdown" = flake.
- 11:42Z OWNER did Cloudflare setup (subdomain postique, 3 secrets) → counter URL https://postique-counter.postique.workers.dev; trending builder
  setting counter.json + first-merge safety. Owner review page (trending + R2 web shots, shade shots pending): https://claude.ai/artifact/C9JNLHmbRvEtYhY7MTbWnd
  (artifact slug 5a3d2dbf-db29-4f35-ba52-101131d281da; add shade/lock shots when the emulator helper commits them).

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
- Children sometimes stop and wait for a lead "go" (status need_input). Brief them "never wait for a go" and check status_bucket=blocked at every check-in.
- (fixed d19f570) A code push whose Pages run was cancelled by a docs-only push got NO OTA bundle (7a88600, 7df2f94, a0e019b today;
  phones sat on d5b8557 until a manual dispatch packed a53a042 at ~12:05Z). pages.yml now diffs against the LIVE bundle's sha. After any merge,
  check ota/dev/v1/manifest.json sha matches main's last app commit.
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
