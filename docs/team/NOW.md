# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8riwaQ8F1ftsY3r66w8 (lead #1, since 2026-12-12) · Context ≈ 250K at last check: ROTATION DUE (owner told 14:49Z)
App main: 255b678 (live, Pages green)

## Active
- capacitor-app (T2) P0: builder DONE on feat/cap-p0 @15b20d1 (not merged). CI https://github.com/docchi-app/Postique/actions/runs/49312481205 green; APK artifact `postique-debug-apk` (17.6 MB, 14-day retention). Capacitor 8.7.1, targetSdk 35. Review DA (archived) verdict: OK to send APK + OK to merge; fix round requested 14:53Z: merge main + re-run CI (qa passes after merge), panel adds video mime/clip length/prep overhead/dropped frames, face-finder ok/failed line (+ nosimd wasm), refresh rate + renderFrame p50/p90. Owner APK message caveats: Save toast by design; stay online (Google Fonts); 1 image + 1 video export; include a group photo.
  Builder flags for P1/P2: Google Fonts still loaded at runtime (offline = fallback fonts); only SIMD mediapipe wasm bundled; toast English only; fps = rAF cadence while editor open; edge-to-edge off; default app icon; third-party action pinned by tag (pin SHA before signing); MediaRecorder in WebView untested.
  Next: on Review DA OK → (fix round if needed) → send owner the APK link (Actions run → Artifacts → postique-debug-apk; needs GitHub login; unzip, install, allow unknown sources) + checklist (features/capacitor-app.md "Owner test checklist"; version label is on Home only, tap 5×) → owner pastes panel report from cheapest phone → go/no-go → P1 (WebCodecs) spec. Merge P0 to main only after Review DA OK (web must stay unchanged).

## Live children
- session_01DKV8rg32ExJWnUrdegBGQ9 builder capacitor P0 (doing fix round, told a new lead may take over), branch feat/cap-p0
It reports to the old lead id: new lead must send each "Your lead is now <new id>; report there".

## Waiting on owner
- Delete merged branches on GitHub (B-001; sessions get 403).
- Sentry project + DSN (for P2 crash reporting). Domain purchase (not blocking).
- Device test of P0 APK on cheapest Android phone.

## Next up
1. Whatever feature/bug the owner asks next (start with tier + Plan DA per START.md).
2. Backlog candidates: B-002 caption-only safe-zone fix, B-016/B-017 tooling bugs, B-018 sample nits.

## Gotchas for next lead
- Lead #1 (session_01DKV8riwaQ8F1ftsY3r66w8) handed over 14:58Z; its check-in trigger is deleted; builder re-pointed to lead #2.
- Branch deletion and repo creation are refused from sessions (403).
- Pushing to Postique main deploys to production immediately.
- Local clone of the app: /home/user/postique (clone fresh if missing). Previous scratch test scripts are not saved; use qa/*.mjs.
- create_session makes children (lead #2 shows parent = lead #1; it works fine as lead). Owner may start future leads top-level themselves.
