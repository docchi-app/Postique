# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8ripTGwZ1S89t6tHxyW (lead #5, since 2026-12-15 11:57Z, owner asked to rotate). Lead #4 was session_01DKV8rfyozw15ghc9a3tFzj (rotated at ~220K, both waves merged, no live children). Lead #3 was session_01DKV8rj6ia5C3DnqwkSg4Yj (rotated at ~320K, 2026-12-15 ~07:10Z); #2 session_01DKV8rg8Y8HYnRCZycSHkqx; #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: a0c7c52 (polish-1 LIVE: date-aware copy, variable slides polish, arch taps; wave 1 + variable slides + OTA live)

## Live children
- Builder editor-v2: session_01DKV8rhDdFA1trAbveCmHAM on feat/editor-v2 @ 6d5a199 BUILT (AC1–10 pass, same.mjs 0 diffs; idle awaiting findings). Review DA: (see below). Spec: (spec features/editor-v2.md; port A from design/editor-v2 c680f52 + owner O1–O3: no Save button, Preview+↻ header, autosave signal, spacing).
- Review DA editor-v2: session_01DKV8rhnF36Jc61yUxhnt7o (started ~17:07Z).
- Drafts R1 PAUSED by owner 2026-12-15 (editor first). Builder stopped before any code (archived; no WIP). Resume = new builder from main + spec.
- Editor keeps the contract props optional (saveStatus 'idle' until drafts resumes); back keeps today's discard prompt.
- Designer 2 done + archived: "Build notes" (header, autosave states, Preview screen, spacing sheet) at top of the editor-v2 artifact, design/editor-v2 b706691; builder has the summary.
- Designer 3 (drafts mockups) archived; mockups https://claude.ai/artifact/VUHps8XERva1rSAMvWwocx (design/drafts 1a2fec4).
- Owner still to pick: nudge copy (draft + new designs) and OK on bundle tagging → needed for R2 (notifications, NATIVE_API 2) after R1.
- Owner assumption to confirm: header "Save" was Export; it moves inside full-screen Preview.

## Next
- editor-v2 first → Review DA → owner screenshots → merge. Then drafts R1 (paused), then R2 notifications.
- R2 notifications (draft nudge + new designs, 2–3/week, bundle-tagged) after R1 + owner copy picks.
- Then: B-029 polish leftovers, B-025, B-021, low-end Android check of 23-photo pick/save.
- Owner rules for this lead: message the owner only when a batch is done or blocked; owner reviews need phone-real mockups as a Claude artifact page.

## Owner to do
- (done) OTA phone test PASS: 8aa6cc5 → aa7e191 after cold start (features/ota-updates.md).
- Phone feel of wave 0 (swipe on Photo dump 4; headless p50 50 ms = shoreline).
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12, research/audit-1b, feat/ota, feat/ota-2, feat/wave0, feat/wave1, feat/variable-slides, design/wave0, design/wave1, design/variable-slides (mockups now superseded), review/wave1-shots, fix/polish-1.
- Review the 42-line Hinglish bank; swipe file of 20–30 example posts (chat only, never in repo); Sentry DSN (P2); cheap Android 9 phone test; native save/share checks (WhatsApp/IG multi-file, Samsung Gallery/Google Photos album).

## Done today (lead #5)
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
