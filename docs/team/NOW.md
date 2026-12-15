# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8rfyozw15ghc9a3tFzj (lead #4, since 2026-12-15 07:08Z). Lead #3 was session_01DKV8rj6ia5C3DnqwkSg4Yj (rotated at ~320K, 2026-12-15 ~07:10Z); #2 session_01DKV8rg8Y8HYnRCZycSHkqx; #1 session_01DKV8riwaQ8F1ftsY3r66w8.
App main: aa7e191+ (wave 0 merged; OTA live 8aa6cc5; first OTA bundle published a496ada)

## Live children (spawned 07:08Z by lead #4, Sonnet high, report to lead #4)
- Wave 1 builder: session_01DKV8rjmQzeiM2Gsd6apc2E (feat/wave1 bf54a28 DONE, AC1–9 pass except arch taps = bounding box; hook commit 5963238; shots on review/wave1-shots, never merge)
- Review DA wave 1: session_01DKV8rhATytjPQ9qDFTogcB (08:16Z). Round 1 08:29Z: 0 blocking; S1 qa/same reseed per shot, S2 legacy copy defaults (6 fields, kills COPY_PASS), S3 Sankranti 2027 = 15 Jan + no 'long weekend', S4 9 templates off Home → hidden:true (owner to confirm), split on P+C → builder fix round 1. Stays up for round 2. Owner shown wave 1 shots, awaiting OK. Merge order: wave 1 first, then variable slides merges main.
- Variable slides builder: session_01DKV8rjhZoyyjVcvqdMa7nt (feat/variable-slides ce90322 DONE, all AC pass; mockups design/variable-slides 6b8b1ac; standing by)
- Review DA variable slides: session_01DKV8rgLJnyw6SvNAPDK8bM. 2 rounds done; all blocking/should-fix fixed at feat/variable-slides 4dde226 (pick peak 775 MB, was 1332). Low-end AVD run not done. NEXT: owner OK on screenshots; merge AFTER wave 1 (builder merges main, then lead merges), then wire seq.badge in Home.
- Follow-up after both merge: wire tpl.seq.badge ("3–10 slides") into Home.tsx.
- Check-ins: 15-min send_later chain. Owner reviews need phone-real mockups (real app screens, phone frame, video, in-context previews).

## Building now (specs written)
- **Wave 1** (T2, owner APPROVED D-030): features/wave1.md, branch feat/wave1 from main, port from design/wave1 (templates in src/templates/wave1/, Home split in src/ui/homeSplit.ts + Home.tsx behind ?mock=home-split, qa/wave1*.mjs). Owns templates/wave1, Home.tsx, homeSplit.ts. Festive must be live well before Lohri (13 Jan). Owner answers: real counts on cards; Festive occasion defaults by date, changeable separately from colour; 1/3-slide versions = one card with a look chip (owner didn't understand the question; lead explained, default one card; confirm with the screenshots); Republic Day no flag/emblem. Discard design/wave1's copies of wave0 files (main wins); merge the two kit.ts.
- **Variable slide count** (T2): features/variable-slides.md (Plan DA done). Owns src/engine/*, Editor.tsx, LiveCanvas.tsx, wave0 tips/dump. Must NOT edit Home.tsx (badge text via template data). Recap = 2 months/slide, cap 10 (D-029).
- After either merges: Review DA each (Opus medium), max 2 fix rounds; T2 → owner OK on screenshots before merge (wave 1 already approved on renders; still show the built result).
- Then: B-026 legacy copy pass (T1; legacy template files only).

## Owner to do
- (done) OTA phone test PASS: 8aa6cc5 → aa7e191 after cold start (features/ota-updates.md).
- Phone feel of wave 0 (swipe on Photo dump 4; headless p50 50 ms = shoreline).
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12, research/audit-1b, feat/ota, feat/ota-2, feat/wave0 (keep design/* until their waves merge).
- Review the 42-line Hinglish bank; swipe file of 20–30 example posts (chat only, never in repo); Sentry DSN (P2); cheap Android 9 phone test; native save/share checks (WhatsApp/IG multi-file, Samsung Gallery/Google Photos album).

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
