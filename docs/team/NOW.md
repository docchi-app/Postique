# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8rg8Y8HYnRCZycSHkqx (lead #2, since 2026-12-14 ~15:00Z; lead #1 was session_01DKV8riwaQ8F1ftsY3r66w8)
App main: 51b9123 (P1a smooth preview + android-back + P1b live)

## Active
- capacitor-app (T2) P0: MERGED to main e83d093 (web unchanged; bundle 477.65 kB). APK sent to owner 2026-12-14 from run https://github.com/docchi-app/Postique/actions/runs/49314976195 (artifact postique-debug-apk, 14-day retention; main also builds one per push).
  Panel now shows: recorder mime, clip length, overhead, late frames; face finder ok/failed/not used; refresh rate; renderFrame p50/p90.
  Open decision: nosimd mediapipe wasm not bundled (+9.4 MB); no-SIMD WebViews show "failed" and fall back to busiest-part crop. Decide after the owner's panel report.
  Flags for P1/P2: Google Fonts loaded at runtime; toast English only; edge-to-edge off; default app icon; MediaRecorder in WebView untested on a real phone.
  Result 1 (owner flagship SM-S928B): editor 120 fps, image 1.8 s, video 4.7 s but 34/146 frames late while recording (see features/capacitor-app.md "P0 device results").
  Owner 15:18Z: saved video IS jerky; template preview also looks jerky on open/play (despite rAF 120); app overall not smooth. Smoothness is a must for P1; aesthetics high priority.
- Owner phone test 17:18Z (build 51b9123, maxDpr2+fps60 ON): editor jank 0%, open first 2 s janky 3.3%, no stalls; video WebCodecs 38 fps encode, none late; template open "better now". Asks: back must not stop at the how-to guide (FIXED inline 51307e3); Home feed scroll not smooth → features/feed-scroll.md.
- P1 Smooth: P1a, P1b and android-back all MERGED. Next: owner phone test of the combined APK (flags A/B, jank report) → decide maxDpr2/fps60 defaults → P1c feel (B-019).
  Owner asked (15:2xZ): cheap phone? cap preview DPR 2 / 60 fps if meter shows it helps? (both default via flags, decided from owner's A/B report). → go/no-go → P1 (WebCodecs) spec + Plan DA.

## Live children
- session_01DKV8rgueVvBGrqPQmhwoD2 builder feed scroll (features/feed-scroll.md, feat/feed-scroll): DONE c3518e7 CI 49352969524 (pause-on-scroll; fling p50 117→50 ms at 4× CPU); feedLowDpr → default OFF; Review DA done (archived): fix round 1 (blank cards mid-fling, scroll target). Check-in every 15 min.
- session_01DKV8riW5jHHbDq1QTSasUM builder native save + share (features/native-save.md, feat/native-save, D-025): DONE 1ed5891 CI 49360542449 (API 34 save sha256 ok; API 28 path untested, Java plugin); Review DA session_01DKV8rgHZbqaG9BAVt1ir2R running; retry-duplicate fix asked.
  Combined APK sent to owner 17:0xZ (run 49341192841).

## Waiting on owner
- Delete merged branches: feat/cap-p0, feat/webcodecs-export , fix/android-back, feat/smooth-preview (all merged).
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
