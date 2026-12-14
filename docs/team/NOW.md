# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8rg8Y8HYnRCZycSHkqx (lead #2, since 2026-12-14 ~15:00Z; lead #1 was session_01DKV8riwaQ8F1ftsY3r66w8)
App main: 03d6988 (live, Pages green; P1b WebCodecs export merged)

## Active
- capacitor-app (T2) P0: MERGED to main e83d093 (web unchanged; bundle 477.65 kB). APK sent to owner 2026-12-14 from run https://github.com/docchi-app/Postique/actions/runs/49314976195 (artifact postique-debug-apk, 14-day retention; main also builds one per push).
  Panel now shows: recorder mime, clip length, overhead, late frames; face finder ok/failed/not used; refresh rate; renderFrame p50/p90.
  Open decision: nosimd mediapipe wasm not bundled (+9.4 MB); no-SIMD WebViews show "failed" and fall back to busiest-part crop. Decide after the owner's panel report.
  Flags for P1/P2: Google Fonts loaded at runtime; toast English only; edge-to-edge off; default app icon; MediaRecorder in WebView untested on a real phone.
  Result 1 (owner flagship SM-S928B): editor 120 fps, image 1.8 s, video 4.7 s but 34/146 frames late while recording (see features/capacitor-app.md "P0 device results").
  Owner 15:18Z: saved video IS jerky; template preview also looks jerky on open/play (despite rAF 120); app overall not smooth. Smoothness is a must for P1; aesthetics high priority.
- P1 Smooth: Plan DA done (archived). P1a features/smooth-preview.md + P1b features/webcodecs-export.md building in parallel (D-021, D-022). P1c feel = B-019, after P1a.
  Owner asked (15:2xZ): cheap phone? cap preview DPR 2 / 60 fps if meter shows it helps? (both default via flags, decided from owner's A/B report). → go/no-go → P1 (WebCodecs) spec + Plan DA.

## Live children
- session_01DKV8ripJqdPrjE3WC2etFk builder P1a smooth preview, branch feat/smooth-preview: DONE @934eca3 (CI green 49327374716); open stall 660→363 ms, filter drag 830→133 ms/frame (4× CPU headless); Review DA done (archived): no render bugs; fix round 1 DONE @7fc3847 CI 49334924058 (worker crash/timeout fallback; worker returns 1/2+1/4 copies seeded into ladder, filter drag p50 100 max 167 ms; worker refcount+terminate); waiting for back fix on main for N1. Merge ORDER: android-back first, then smooth-preview merges main in and resolves App.tsx open() (cancel flag after await)
- session_01DKV8riK8uE6UVa9spsvKoT builder Android back (T1), branch fix/android-back: Review DA done (archived): no blockers; fix round 1 running (S1 back-while-opening, S2 edited-by-value, S3 modal dialog a11y, N5 AC3 emulator check). B1: App.tsx open() conflicts with smooth-preview; second to merge resolves it (savedDraft/draftRef set before pushState, open-cancel flag)
  Lead check-in trigger every 15 min (send_later chain).
  Owner 16:2xZ: ping owner when the combined APK is ready (after both merges); archive each child as soon as its work is merged/done.

## Waiting on owner
- Delete merged branches: feat/cap-p0, feat/webcodecs-export (+ fix/android-back, feat/smooth-preview after merge).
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
