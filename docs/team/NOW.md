# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8ripTGwZ1S89t6tHxyW (lead #5, since 2026-12-15 11:57Z, owner asked to rotate). Lead #4 was session_01DKV8rfyozw15ghc9a3tFzj (rotated at ~220K, both waves merged, no live children). Lead #3 was session_01DKV8rj6ia5C3DnqwkSg4Yj (rotated at ~320K, 2026-12-15 ~07:10Z); #2 session_01DKV8rg8Y8HYnRCZycSHkqx; #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: 99f9dee (variable slides + wave 1 LIVE; OTA live)

## Live children
- Builder polish-1: session_01DKV8rhkqhszdvoXiUL4tWz on fix/polish-1 @ bd17ba3 BUILT (AC1–11 pass); Review DA round 1: no blocking (archived); builder fixing S1/S2/S3/N2 (see feature file). (spec features/polish-1.md; Plan DA done+archived). Owner: message only when done or blocked. Builder told to also fix AC5 residuals (w0-dump, w1-scrapbook, ticket, dayinlife).
- Designer editor-v2: session_01DKV8rhtz6xcyXtBCv8gQBF on design/editor-v2 (owner 2026-12-15: preview scrolls away while editing, animations finish unseen; wants a pinned preview, top space management, a 'finish' hook). 3 directions done (rec C), artifact https://claude.ai/artifact/3WsnWPceVyjRRuD6kD7V3S; Design DA session_01DKV8rivRh839vzsYE9PdfS live. Flow: 2–3 directions → Design DA → owner picks from mockups → spec (T2) after polish-1 merges (Editor.tsx hot spot).

## Next
## First steps for lead #5
1. Tell the owner you're up (one line). No live children; no pending scheduled check-ins.
2. Ask the owner before starting the next build (lead #4 offered B-026; owner chose to rotate first, so no go-ahead yet).
3. Next candidate: B-026 legacy copy pass (T1; legacy template files only; 6 field defaults already done in wave 1: bestie, cover, ticket, birthday, drop, catalogue). Remaining: editorial/classic names, card sublines min–max, stale seasonal copy (flashcut SUMMER '26, "december dump", past birthday date, puzzle HELLO 2027 after mid-Jan).
4. Other follow-ups: B-027 (variable slides polish), B-028 (arch taps), low-end Android check of 23-photo pick/save, wave 1 follow-ups in features/wave1.md Built.
5. Owner reviews need phone-real mockups (real app screens, phone frame, video, in-context previews).

## Owner to do
- (done) OTA phone test PASS: 8aa6cc5 → aa7e191 after cold start (features/ota-updates.md).
- Phone feel of wave 0 (swipe on Photo dump 4; headless p50 50 ms = shoreline).
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12, research/audit-1b, feat/ota, feat/ota-2, feat/wave0, feat/wave1, feat/variable-slides, design/wave0, design/wave1, design/variable-slides (mockups now superseded), review/wave1-shots.
- Review the 42-line Hinglish bank; swipe file of 20–30 example posts (chat only, never in repo); Sentry DSN (P2); cheap Android 9 phone test; native save/share checks (WhatsApp/IG multi-file, Samsung Gallery/Google Photos album).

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
