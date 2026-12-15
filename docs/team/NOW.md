# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8rg8Y8HYnRCZycSHkqx (lead #2, since 2026-12-14 ~15:00Z; lead #1 was session_01DKV8riwaQ8F1ftsY3r66w8)
App main: 75d66c8 (stable debug signing key in CI)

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

- 2026-12-15: owner reported back/save "not working": the APK never installed (debug key changed per run). Fixed with a cached CI debug key; owner told to uninstall once and install run 49452522695 (label 0.1.0+75d66c8).

- 2026-12-15: owner installed 75d66c8: save + share work. Fixed inline: gallery order (4424d44, slide 1 newest DATE_TAKEN); swipe video without mock post frame (4cf02ef, D-026). Owner asked for OTA web updates → Plan DA done (archived), spec features/ota-updates.md (D-027).

- Templates v2 program (features/templates-v2.md): owner said yes to ~20 templates, Personal/Creator, Indian Gen Z + Hinglish, mockup approval per wave. Plan DA done (archived, D-028). Step 0 slice MERGED 8c4c06a (owner OK; builder archived) ( audit 1A, hide dupes to ~25, honest names/copy, drop trending chip; owner OKs screenshots) ∥ trend brief v1 MERGED (research/trends-2026-12.md; top: Photo dump 36, Scrapbook 36, Trip 27, Tips 27, Friends 27, Year recap 18; 68% India sources). Owner to review the 42-line Hinglish bank. Wave 0 APPROVED by owner (all 3; keep the existing 2-slide photo dump too). Builder session_01DKV8rfeYspDWCHUt7qMhgJ hardening on feat/wave0 (visible on Home, Hinglish switch, Tips handle empty→hidden). Designer archived. Audit 1B session_01DKV8rjyPZrAyQKmj5HodSn (research/audit-1b) ∥ Plan DA variable slides session_01DKV8rj2kwXb9rUa8tyFp8Q, both running (owner OK 05:2xZ). Owner asked for a swipe file of 20–30 example posts (in chat, never in repo).

## Live children
- session_01DKV8rif4y89TaFpcGeZsDq builder OTA updates (feat/ota): building. Check-in every 15 min.
- native-save MERGED af60607 (builder + DAs archived); owner phone checks pending.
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
