# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8ri5YqkWZ8wE4745obw (lead #6, created by lead #5 at 20:40Z, owner asked to rotate). Lead #5 was session_01DKV8ripTGwZ1S89t6tHxyW (rotated at ~330K after polish-1 + editor-v2). Lead #4 was session_01DKV8rfyozw15ghc9a3tFzj (rotated at ~220K, both waves merged, no live children). Lead #3 was session_01DKV8rj6ia5C3DnqwkSg4Yj (rotated at ~320K, 2026-12-15 ~07:10Z); #2 session_01DKV8rg8Y8HYnRCZycSHkqx; #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: 7737caa (editor-v2 LIVE: pinned preview + bottom sheet, Preview with export inside, no Save button; polish-1 live)

## Live children
- drafts R1 builder session_01DKV8rk1jhiHuSohS3X5B73: fix round 1 done, feat/drafts @ 40d0ea0 (S1 qa/drafts-back.mjs 26/26, S2, S3, L3, shot 18 re-captured). Idle.
- Review DA session_01DKV8rjVMrCFwrCCe6nhUcT DONE 00:00Z @ 7c3136d: 0 MUST, mergeable after owner shots. LATER L1 makeRoom vs pending undo, L2 multi-tab sweep, L4 web storage bar vs 400 MB; AC11 restate 'ev p95 <= main+8 ms, raf p95 <= 50' (main itself fails 50).
- WAITING ON OWNER: screenshot approval, review page https://claude.ai/artifact/D3rYY9u4pHh5RHBwP73poD (00:20Z). On OK: merge feat/drafts (no qa-shots/), KB commit, archive builder + DA. Also asked: remove stray '?' in coach line.

## First steps for lead #6 (owner instruction 2026-12-15 ~20:45Z: "rotate to a new lead, then start drafts")
1. Tell the owner you're up (one line).
2. START drafts R1 now; the owner already said go, so don't ask again. Spec: features/drafts.md ("R1 build spec" + ACs AC1–AC7, AC9–AC11; AC8 is R2).
   Mockups: https://claude.ai/artifact/VUHps8XERva1rSAMvWwocx (design/drafts 1a2fec4). Plan DA was done (outcome in the feature file).
   Owner decisions: D-034 (Saved ✓ kept, no expiry, cap removes oldest Saved ✓ quietly), D-035 (no Save button; autosave queue + buffered
   "Saved ✓" signal; Settings via Home top-bar gear with Drafts/Notifications/Language/About; per-draft delete list; picker on full storage).
   Editor side is DONE: Editor.tsx already takes optional saveStatus/saveError/onFreeSpace/onUi/initialUi (features/editor-v2.md "Contract");
   the drafts builder wires App.tsx to them and owns App.tsx, Home.tsx, Settings*.tsx, src/drafts/*, DiscardDialog, i18n keys.
   Update the spec's R1 section first: the editor-v2 builder is gone, so the drafts builder must not touch Editor.tsx except a bug in the contract props.
3. Flow: spec tweak → Sonnet builder (Report to: your id) → Review DA (Opus) → owner screenshots (artifact page) → merge. Check-ins every ~20 min.
4. After R1: R2 notifications (draft nudge + new-designs 2–3/week, bundle-tagged, NATIVE_API 2 APK). Owner still to pick nudge copy (8 options on
   the drafts artifact, screens 5/5b) and OK the bundle tagging (each OTA update tags templates new/seasonal/trending).
5. Lessons from lead #5: builders/designers hit 350–560K context when they view many screenshots → tell them to capture with scripts, view few
   images, use subagents, report at 300K; hand off to a fresh builder from the last pushed commit. Push to main = production + OTA.

## Next
- drafts R1 (now) → R2 notifications → B-032/B-031 editor follow-ups, B-029 polish leftovers, B-030 crop drag/pinch, B-025, B-021.
- Owner rules: message the owner only when a batch is done or blocked; owner reviews need phone-real mockups as a Claude artifact page.
- Open owner check: the editor's coach line ends with a stray-looking "?" ("…to change it. ?") — ask if it should go.

## Owner to do
- (done) OTA phone test PASS: 8aa6cc5 → aa7e191 after cold start (features/ota-updates.md).
- Phone feel of wave 0 (swipe on Photo dump 4; headless p50 50 ms = shoreline).
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12, research/audit-1b, feat/ota, feat/ota-2, feat/wave0, feat/wave1, feat/variable-slides, design/wave0, design/wave1, design/variable-slides (mockups now superseded), review/wave1-shots, fix/polish-1, feat/editor-v2, design/editor-v2, design/drafts.
- Review the 42-line Hinglish bank; swipe file of 20–30 example posts (chat only, never in repo); Sentry DSN (P2); cheap Android 9 phone test; native save/share checks (WhatsApp/IG multi-file, Samsung Gallery/Google Photos album).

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
- Push to main = production deploy (Pages ~1 min) AND, if app paths changed, a new OTA bundle to every phone (applies at next cold start). Rollback = revert commit or ota_flag=reset; never force-push an older commit.
- CI emulator flakes (Play services restart kills the app; smoke/save): rerun failed jobs once (gh api -X POST .../runs/<id>/rerun-failed-jobs) before suspecting code.
- The auto-mode classifier blocks force-pushes: tell builders to add commits or push a new branch name (e.g. feat/x-2), never rebase+force.
- Builders' "done" reports sometimes go to the previous lead; check list_sessions children too.
- Mockup JPGs never on feature branches or main (public KB, size); they live on design/* branches.
- qa/same and qa/exports need the dev server (harness.html), not vite preview.
- Branch deletion and repo creation are refused from sessions (403).
