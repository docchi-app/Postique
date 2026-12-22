# NOW (live handover; rewrite on every state change)
Lead: #15 session_01DKV8riVgfU8UeVER97FWnd (started 2026-12-21; owner still talks via #14's session). Earlier: #14 session_01DKV8rgc1ccZTksvURPNmDq, #13 session_01DKV8rhTUgTpoJ1JyX5T5Yh (2026-12-18/19, rotated at ~470K after review page 2), #12 session_01DKV8rjLt74T7AHXRX1rfmu, #11 session_01DKV8rgQFRfqCkMp2GVbjVS.
App main: see git log. Latest LIVE: text editing without zoom (T1, merge 591f615; OTA v3 = 2f23919, Pages green). Season 1 live (D-062). Trending OFF until launch (D-050).

## LEAD #15 = session_01DKV8riVgfU8UeVER97FWnd (took over 2026-12-21 ~09:45Z; #14 rotated at ~230K). Children: O1 session_01DKV8rg1h7L2afwGLmkPudb (Offer layouts → feat/r1f3-o1), M2 session_01DKV8rhkGjAom3HhVgNH8si (librosa tags → feat/music-tags), both report to #15. Owner said YES to both (D-083).

## FIRST for lead #14
1. (done) Session id on the Lead line. No live children (all archived).
2. APPROVED (D-070, owner 13:13Z, via lead #13): CREATOR REVIEW PAGE 2: https://claude.ai/artifact/SR5HqjvvNK4kAZazSuGw32 (sections 0 + A–M; replies "Approve" or changes by letter). Page 1 (superseded): YAz23ixRkoexoxm247n8HA.
3. NOW: write build specs (editor sheet layout MUST per D-070) per START.md process + the STANDING template quality process (D-069): features/business.md → split into Creator R1 specs (B1 setup inline + kit, B2 Personal|Creator Home + Today, B3 first 4 templates New in/Offer/Restock/Price list + Status + Look sheet options, B4 share by target + ask-once + Share→Postique intent/PWA share_target, B5 next 4 templates + Brand deal, B6 counter fields D-042 amendment) and the Reels engine (B-056) → Plan DA → builders (Sonnet high) → Review DA → owner shots. Then template factory (D-064) from the first 4.
4. Owner wants ONE message per finished thing; batch questions ≤4 with recommendations; think deeply (Plan DA ≥2 rounds) before showing plans: "you mostly give average output at first".

## Creator R1 sources (canonical)
- Decisions D-063..D-069 (decisions.md). Sides = Personal + Creator only, never mixed (D-066). R1 photo-only; R1.1 = video in any slot + on-device background removal (ML Kit Subject Segmentation), new APK NATIVE_API 4 (D-066/D-068).
- Plans: research/shovel-da.md (main) · UX da/ux-effortless d138893 · mixed media da/mixed-media b952f99 · Reels engine da/reels-engine 232a37a · Design DAs da/business-design 3fff93d, da/design-r2 761b0b5.
- Mockups: templates design/business-templates 4f8ec81 (templates/index.md "Round 2 fix pass", kits.md canonical kit data, _renderer/ with frames.js + check.js: 1,920/1,920 combos + 114 stills pass; Offer Reel motion frames 210/232 and 220/232 cross caption briefly) · screens design/creator-screens 4d40744 (screens2/index.md; renderer.patch for screen-only states).
- Accepted UX defaults: song card above Personal|Creator; two Status buttons when both WhatsApps; Creator editor CTA "Share"; unnamed shared photo "Fresh today"; kind chips Food/Clothes/Beauty/Jewellery/Creator/Other; day 1 invents nothing; text edit no zoom (live).
- Owner Reels answers (D-067): ~6 MB Beat This! model download, calm edit when unsure, training-data note + lawyer pre-launch, owner lends 15–20 songs + ~10 phone clips (local only, never committed; tell owner how to hand over when the test set is built).

## Order (D-069): Creator R1 (+ Reels engine B-056) → R1.1 (video + bg removal) → music engine B-057 → Personal design round B-054 → editor feed loop B-055 → monthly template drop job B-058 (~4 Creator + 4 Personal/month).

## RULE D-057: keep pushes and CI runs low (START.md "GitHub usage"). android.yml runs on main only (+ workflow_dispatch).
## Owner mood: wants fast delivery. Small fixes = one review round max; T1 lead merges; NEW FEATURES need the owner's explicit OK before the push to main (auto mode blocks it otherwise).

## Live children (report to lead #15)
- LATEST 2026-12-22 ~12:10 IST (replaces the RUNNING/OPEN/NEXT parts of the line below): fix-3 @ 90cdf603 = all fixes incl. Festival/Restock (feat/fix-fest3 0380c85). Code review DONE (da/r1-last-batch 0cb9027: only item = chat screenshot trimmed near-square keeps part of the name bar; owner asked to accept it for the test APK, 'Cut the top' control before launch). Teach review DONE (da/r1-teach 3835ca1: 4 STOP, 18 SLOW, 6 POLISH). RUNNING: builder A session_01DKV8rgHAXpuDXdGFYCe2J9 feat/teach-home (rows 1, 3, 24, 26), builder B session_01DKV8rgRkiWjjPM6eAPZhUG feat/teach-editor (rows 2, 4-7, 13, 14, 18, 20, 21). Then: merge, gates, short look → one CI + APK → owner retest. Owner review page: https://claude.ai/artifact/6pZs6bALatgHoaRFFAgoBp (answers pending). AFTER the APK is out: merge docs/rules-tune 579d6869 (owner OK; on conflict take the branch's NOW.md and refresh it). NEXT RELEASE list: teach rows 8-12, 15-17, 19, 22, 23, 25, 27, 28; r1-ux-review 7-14; r1-final-recheck N4-N6; extreme price over the page number in Two columns.
- ROUND 4 (D-092..D-095; integration feat/creator-r1-fix3 @ 2b903a25): RESUMED by owner 22 Dec ~08:40 IST. Review DA DONE (da/r1-final-review 8f8150a: 2 BLOCKING, 3 SHOULD, all Creator; Personal clean; session_01DKV8rixCbo6Q7VxncyXz4g kept for the re-check). UX review DONE (da/r1-ux-review 8d40301: 6 fix-before-test items, 8 next-release, 3 owner calls). MERGED into fix-3 @ 83bff5e1: fix-last, fix-ux, fix-review (B1 B2 S1-S3), ba-photos + previews, lead fixes. OPEN: factory-f3 AC-N5 on cr-ba-reel916 (since the reveal); qa/r1-review-fix.mjs not yet confirmed on the merged head (timed out next to other suites; 20/20 on its own branch 5db9d50). RUNNING: feat/fix-reveal builder (Before left, one reveal, pill timing, one-photo pair, AC-N5; hard 150K, measured from its own log). Then: FRESH Review DA re-check → owner review page → one CI + APK. AFTER THE APK (owner OK 22 Dec): run `/doctor prompt-audit` on CLAUDE.md and docs/team/START.md, show the owner the proposed diff, edit only after their OK. MERGED: TC-S1..S4, tc-fix, polish+bugs, factory F1-F5, Design DA fixes (fix-reel, fix-lovefest, fix-ba 35c561cc, fix-ui + fix-ui2). Design DA: da/factory-design. Shots: design/factory-next4 f5/ f7/. OPEN: none from round 4 (AC-N5 + nits closed). NEXT on resume: AC-N5 → owner review page → Review DA → UX review → one CI (workflow_dispatch fix-3) + APK. Fix-3 → main needs owner OK. Waiting owner: Festival greeting = next festival?; remember products?; Wrapped OTA-early question. Child token overruns >200K continue.\n- BEAT MARKS (D-084, D-090) MERGED into feat/creator-r1-fix3 @ 625a89b (beat-marks 01c36a6 whole-song ticks; tsc+build+qa/beat-marks green on merge). Owner OK. No long-song fixture (5+ min untested). Children archived.
- TRANSITIONS CORE (D-085..D-090): plan FINAL (da/transitions-core 959f405, 4 slices S1 core → S2 Personal ‖ S3 Creator+music → S4 UI+QA), mockup OK; build after fix-3 merge. Owner calls answered (D-090); fill strips on waveform in S4 (D-091): Status no default song, Creator Auto dissolve-led, 4:5 music LATER. Cause found: noCuts templates (wrapped12reel, countdown, ekdor) only get the end-card boundary (engine/beat/plan.ts boundaries()).
- O1 Offer layouts MERGED into feat/creator-r1-fix3 @ 1857a2c (O1 0000c0e; disc ≤16% of photo, lint; re-check PASS da/r1f3-o1-recheck; tsc+build green on merge). No CI yet: one run on the final fix-3 head with owner retest fixes. Notes: Look Reel preview shows t=0 pose; discAt memo unbounded. All children archived.
- M2 DONE feat/music-tags @ 9d32a91, owner keeps tags (D-084); archived. Waits for Motion auto-pick feature.
- R1 FIX-3 (D-081/D-082) DONE on feat/creator-r1-fix3 @ f12bee3: F4 drafts+black-preview guard, F5 ▶ Play, F6 auto-play, L1/L2 layouts (New in + Restock; Offer skipped = ticketStub plugin, owner asked), F7 review fixes + lead overlay fixes. Review DA research/r1f3-review.md PASS (9:16 full-sheet unmeasured). Haiku test run all PASS. CI 50772205158 apk OK → APK + checklist sent to owner ~09:45Z. No children running. Waiting owner retest; merge to main needs owner OK.
  - Child token use fix-3: L0 175K, F6 120K, L1 224K (OVER), L2 140K, F7 141K, Review DA 172K, T 101K; F4/F5 not reported.
- R1 FIX-2 (D-076..D-078). Spec features/creator-r1-fix2.md + briefs research/r1-fix2-briefs.md on integration branch feat/creator-r1-fix2 @ 4ffb83f (all slices merged incl. M1) (based on feat/creator-r1 1d24b28; R1 merge ON HOLD). Plan DA archived.
  - Running (sonnet medium, 200K rotation): S2c done feat/r1f2-s2c @ 534d896 (handoff/s2c.md; open: creator-share Reel export crash also at baseline 9d0adba; P6 kit footnote skipped) · Re-check PASS design/r1f2-shots @ 0ab6996 (all BLOCKING fixed, old .ts deletable) → S2d done feat/r1f2-s2d @ ab4f0a3 (old .ts deleted; Reel share = test file-name bug; N12/O9/O2/O8/P1b/P7 fixed; sheets s2d-diff). Left for the post-integration fix round: R2, R4–R7, N5–N7, N9, N10 (handoff/s2d.md) · S3-2 done feat/r1f2-s3 @ 4ea6f65 (rotated at 265K) → S3-3 done: feat/creator-r1-fix2 @ 33b3b13 (S2d+S3 merged; Look Motion row writes look.motion; HTML chips; X1 396/0, creator suites green; shots design/r1f2-shots s3-shots). M1-4 done feat/r1f2-m1 @ 9efec48 (B1/B2/SHOULDs; clips design/r1f2-motion @ 88609ec) → motion re-check PASS (design/r1f2-motion 064d3e7). Integrated feat/creator-r1-fix2 @ 4ffb83f (everything; gates green except creator-share 79/89: stale Price list Status D2 test + Share Video/Photo chips 40 px). Review DA done (research/r1-fix2-review.md @ dfb3a89: BLOCKING B1 share/export ignore per-frame, B2 View switch drops items 2+, B3 feed cards open with 1 item; 7 SHOULD) → F1 done @ 39a4400 (B1–B3 + S1–S7) → F2 done @ cd34ad9 (qa/r1f2-fix2.mjs B1–B3 pass, fail on 4ffb83f; same.mjs 0 diff; creator-check 1344+720; X1 native exit 0) → Review DA re-check PASS (0ade3df; owner checklist features/creator-r1-fix2-owner-test.md, 18 lines). CI 50607356245 on cd34ad9: apk FAILED (qa/notify-copy esbuild bundle has no import.meta.glob) → lead fixed inline 2049e2c (docs/all.ts plain imports; tsc/build/notify-copy/creator-check 720/fix2 green), cancelled old run → CI 50608057830 on 2049e2c: apk/ota/notify/save/touch/transcode green, video green on re-run; sharein FAILED twice (ANR, then 'am kill'/'Home did not render'; passed on 1d24b28) → F3: emulator flakiness, not a regression (ANR = 91% kernel CPU / software GL starved; restore step 3.5 min vs 51 s; local A/B 1d24b28 vs 2049e2c main-thread identical; ShareKit/intake untouched). No more CI runs. APK 2049e2c + 18-line checklist sent to owner 10:31Z (sharein caveat). Waiting on owner retest. R1/fix-2 merge to main still needs owner OK. Open: offer-tag clip + review-m1.mp4 re-render (driver not committed) LATER (incl. offer-tag clip re-render + review-m1.mp4) → APK + one CI run → owner retest · S2b archived (feat/r1f2-s2b, handoff docs/team/handoff/s2b.md; sheets design/r1f2-shots s2b-diff; awaiting Design DA), both from S1 checkpoint 4c21b4e.
  - Ports: Design DA review design/r1f2-shots @ 7bb8908 research/r1-fix2-port-review.md: delete old .ts Restock (after name-600) + Offer YES; New in + Price list NO (BLOCKING: New in how-to wrong kit data; Price list pages count headers + photo band default on; Restock 3-item stamp overflow) + fixes list. After integrator: one fix builder on the integrated head, then re-sheet → DA. Motion: Design DA PASS after fixes, design/r1f2-motion @ f43cefc (research/r1-fix2-motion-review.md); lead call: video starts at the settle pose (thumbnail never empty); 9:16 review reel sent to owner, owner: motions good but repetitive (same frame, same bounce everywhere); lead proposed per-template signature moves + Look 'Motion' choice (Calm/Lively/Bold/None) + new samples with varied frames; owner YES (D-079) → M0b done design/r1f2-motion @ d0aa908 (v2/review-m0b.mp4, 9:16 only) → Design DA v2 YES @ 8f01935 (research/r1-fix2-motion-v2-review.md) → owner OK (D-080) → M1 checkpoint feat/r1f2-m1 @ 714b12d (motion.mjs 48/48; 0.3 s dissolve kept as approved) → M1 engine done feat/r1f2-m1 @ 71c7ca1 (motion frames in checker 720+1344, Personal identical, 24 s = 13.6 MB MP4 / 10.1 MB WebM, 4:5 slow path ok via ffmpeg stand-in, real Media3 untested) → M1-3 session_01DKV8rfdc54AjAPVNmRjoHb rendering real-engine clips to motion/m1/ for the Design DA. S3-2 adds Look 'Motion' row (look.motion). Owner: desktop NOT now (don't mix); gave live link; offered private preview of fix-2. Next: S2a/S2b ports (Design DA diff gate) → Review DA → owner retest. M0 → Design DA → owner page → M1 motion engine. S4 (new 4 via factory) after owner retest. Minimal/Playful + backup exclusion LATER.
- Creator R1 BUILDING (spec v3 features/creator-r1.md; deadline D-072 ~02:30Z). 16:38Z state:
  - ShareKit MERGED main b586aee/1fec38c (D-073); OTA v4 live (ota/dev/v4 = 1fec38c, dispatched ota_flag=none); v3 frozen at 2f23919. Owner has APK 0e40d36 (10 s timeout), superseded by the Creator preview APK.
  - INTEGRATED feat/creator-r1 @ a18b487 (C: C+N cc61e86+A+B1+B2+D+music-half; all suites pass via qa/creator-integrate.mjs). CI android.yml run 50512140074 on it → debug APK = Creator preview APK (toggle: 7 taps on "About Postique" in Settings).
  - Review DA session_01DKV8risbH7cVqwbsCs3XiU + Design DA session_01DKV8rhTs14LESsH36HYxXL running on a18b487 (~60 min) → one fix round (builders idle: A session_01DKV8rgRhVRifDZnr24rYDi, B1 session_01DKV8rjP9n5jCUXHAACdrXf, B2 session_01DKV8rgy3Piph6dZE47JT7N, D session_01DKV8riBNadvnnDcUTSeEZH, C integrator session_01DKV8rhYLdAaagMWTnLqFEr, N session_01DKV8rixUELthf3r47kvXhx) → owner review page (artifact, phone-real) + APK → owner OK → squash-merge feat/creator-r1 to main (flag default stays off? owner decides go-live).
  - Owner test checklist: features/creator-r1-owner-test.md.
  - 16:55Z FIX ROUND running (Design DA M1-M6/S/N + Review DA 2 BLOCKING/6 SHOULD). Routing:
    - B1: Look/Words/label/Hindi + RB1 (cr-sw class clash).
    - A: legacy cards = M1/RB2, chips, S7, perf, N3.
    - B2: S1/S5 + reels.css gate.
    - D: S6 + slide count + double tap + 15 MB cap.
    - C: M5 signature done fix/creator-r1-c 0873900, plus RS3/RS6b/RN5.
    - Main is merged into feat/creator-r1 @ 982760c; C integrates all fix/creator-r1-* onto it, ONE push.
    - CI 50512140074 (a18b487) APK NOT sent; the owner gets the post-fix APK.
  - 17:00Z D-074 ROTATION: builders were at 465–680K.
    - N archived.
    - A, B1, B2, D, C: finish the in-flight push, then a handoff note, then archive.
    - Fresh builders take what's left; a fresh integrator merges the round.
    - DAs: Review 217K, Design 180K (ok).
  - CI 50512140074 on a18b487:
    - apk FAILED: qa/notify-copy.mjs (node) imports contract.ts:147 `base: new DOMMatrix()` at module level. Integrator makes it lazy or guarded.
    - sharein FAILED: pending cap saw 5 ready, no failed. android/ and shareKit are identical to main (green there), and the emulator showed ColorBuffer errors, so it is probably a flake. Recheck on the next run; if it repeats, investigate.
    - Fix shas (all done, builders archived): D 49dde11, B2 2e82692, C f891f57, B1 0d9b5fa, A 2c0024b (18:07Z). Integrator 2 session_01DKV8rfiG7mWE4WwgpbF78L merging all five; then CI once + Review DA re-check.
    - 19:40Z: CI 50527717167 on 0c84e62: apk OK (APK sent to owner), Review DA re-check PASS (DA archived). ota + sharein FAIL on both creator-r1 runs, green on main → likely real; fixer session_01DKV8rgwe4RjKeTQM92wNnN on fix/creator-r1-ci. Merge to main blocked until both green. Launch film v4 in progress (promo/launch-film-v4, local subagent).
    - Launch film: v4 sent (promo/launch-film-v4 02cabcd). Owner note for tomorrow: chat phone zoomed in too much, leave some space around it. Other v4 gaps: soft post canvases, "Taking orders?" placeholder on Offer, bubble ghosting, simple morph. Track is the owner's Pixabay file (never commit it). Use a fresh session (v4 subagent hit 250K).
    - 20:59Z: CI 50531512853 on feat/creator-r1 1d24b28 (fixer: shared nativeInfo() for OTA cold start + test-only share ack hold): ALL GREEN except smoke. smoke = emulator "waiting for device" hang, also cancelled on main 1fec38c (pre-existing infra, not R1). Fixer archived. R1 waits on: owner phone test + Approve, 7-tap toggle gate decision, spec AC-N4 amend. Then squash-merge to main.
  - MERGE GATES before main:
    - Gate the 7-tap Creator toggle (Review DA S5), or get the owner's OK to leave it.
    - Spec AC-N4: IG Story = feed + hint (no FB App ID).
    - Short DA re-check on the integrated sha.
## Older (lead #13)
- Transcode CI fix MERGED 6224618 (lead T0, test-only: 30 s Reel 1500 s limit, B7 waits for drain, testHook fault guard). Cause: emulator 30 s export crept past 600 s (red since 370e144, not Season 1). Verified green on run 50454934590. Investigator session_01DKV8rhsUZHDXmR8b2UeN6z → archive.
- (see top) Creator R1 state is in 'FIRST for lead #14'.
- Owner asked 'new APK?': none needed; Season 1 has no native change, phones get it by OTA (v3 manifest = 630e429).
- SEASON 1 LIVE (D-062): merged to main 2026-12-18 ~18:0xZ in one push. Checked by #12 at ~18:05Z: Pages green, OTA ota/dev/v3 = 630e429 (merge 266aed5 + docs). android.yml for 630e429 checked ONCE by #13 at 20:32Z (run 50382183231, attempt started 20:30Z): apk, apk-test, ota-guards green; video, ota, transcode, save, notify, touch, smoke still running; Counter worker run 50382183128 deploying. Not re-checked (D-057). Owner phone check welcome. Owner deletes merged branches (feat/season-1*, design/season-1*, review/season-1-*, da/season-1, qa/season-1-fixes, int/season-1 is local only).
- Studies A (template factory) session_01DKV8rjXxNAwnCEqno5sMwe and B (Reels) session_01DKV8rh2ktY1bioVmCvH1FY idle, waiting for owner discussion; C (music) ON HOLD.
- Scout: rounds 1–5 on scout/2026-12 (r5 @ acf2875 = latest, page TgfNwZy4z9G7CvShfZmUUg); scout sessions archived. Owner: rest of r5 "later". Scheduled task needs the repo added by the owner before 1 Jan.

## Engines (D-059)
- Engine 1 trend scout LIVE: features/trend-scout.md. Scheduled task trig_01DTe34RNN7MPKyjCPd4nqog (1st of month 14:09 IST, fresh session, push notification). First run fired by hand 2026-12-18 ~10:05Z → expect branch scout/2026-12 + a message to the lead. Lead then: owner review page (mockups) → verdicts into research/scout-ledger.md → copy the .md (not PNGs) to main → approved ideas to backlog/specs.
- Engine 2 (template factory, data-described templates) and engine 3 (usage ranking + occasion calendar) not started; propose after the first scout review.

## Open for lead #13
- Template factory DECIDED (D-064): build after the first 4 Business templates are approved; study A archived. Reels: owner 2026-12-19 'music is the heart; works with ANY music; smart where to cut/animate; use open-source libs, don't hand-write thousands of lines'. Independent plan reviewer session_01DKV8rgWXxDtaU6Z6NQqma1 (Opus high) → da/reels-engine research/reels-engine-plan.md (plan only; inputs studies B + C study/music-engine 1cb1a58). Studies B/C archive after. Owner asked for ONE message with the Business review page link when ready (no progress pings).
- Scout: rest of r5 picks "later" (page TgfNwZy4z9G7CvShfZmUUg). Monthly scheduled task trig_01DTe34RNN7MPKyjCPd4nqog needs docchi-app/Postique added to its repositories by the OWNER before 1 Jan (else it cannot push; it then falls back to an artifact). Remind once.
- Owner offered: write a Postique taste skill (.claude/skills) from brand + ledger: not started.
- Couple/family licensed sample photos needed before any Valentine/wedding template.
- Backlog new: B-052 (season-1 LATER), B-053 (Music tab copy for noCuts Reels).

## Open issues
- CI `smoke` job hangs ~30 min at emulator boot on every main run since 2026-12-17 (all other jobs green): needs its own fix (no reruns meanwhile).
- main 8a6d86c (B-050), checked 09:36Z: Pages green, OTA ota/dev/v3 = 8a6d86c; android.yml all jobs green except transcode (still running) and smoke (known hang). Not re-checked further (D-057).
- Backlog next: B-051 (B-050 LATER), B-047 (B-042b LATER), B-045, owner list in "Owner to do".

## Gotchas (new this rotation)
- create_session source_revision needs a FULL 40-char sha or a branch name; a short sha fails at start (ref_not_found) and the session sits PENDING.
- Builders past 250K: tell them to push immediately; do fix rounds with a FRESH builder from the full sha.
- Builders running QA suites in parallel / editing under a live dev server get fake timeouts: one suite at a time.
- After a NATIVE_API bump the first Pages run fails to pack: dispatch pages.yml with ota_flag=none (done for v3 at b73b4c0). v1/v2 channels were lost 2026-12-17 (pre-launch, test phones only).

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
- create_session source_revision needs a FULL 40-char sha or a branch name; a short sha fails at start (ref_not_found) and the session sits PENDING forever (B-048 builder #1).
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

- Rotation note: child sessions under-estimate their own tokens by ~40-90K; told to hand off at 160K self-estimate (S2b still hit 331K); context_usage reads 0 mid-turn, so the lead checks it between turns and rotates from outside.
