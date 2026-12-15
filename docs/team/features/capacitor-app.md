# Native apps via Capacitor (iOS + Android)
Status: building P0 · Branch: feat/cap-p0 · Tier: T2 · Owner OK to start: 2026-12-14

## Goal
Ship Postique as real iOS and Android apps by wrapping the existing web app (Vite/React/Canvas) with Capacitor,
adding native capabilities and platform polish so it feels native. Reuse all 40 templates and the QA scripts.
React Native + Skia (future-stack.md) stays the long-term option.

## Proposed scope (v1)
- Capacitor shell (same repo, `android/` + `ios/` projects); web build bundled in the app (fonts, samples, MediaPipe/ML Kit assets offline).
- Native plugins: photo picker (multi-select), save to gallery (Postique album), native share sheet (multi-file), haptics,
  status bar/splash/icon, back button + iOS swipe-back, keyboard, deep links, local notifications (later?), in-app purchases via RevenueCat (later?).
- Custom plugins: native video export (Android Media3 Transformer/MediaCodec, iOS AVAssetWriter) fed with canvas frames;
  direct "Share to Instagram Stories/Reels" (Meta app ID); on-device face detection (ML Kit / Apple Vision) replacing the MediaPipe download in-app.
- Platform polish: adaptive iOS/Android behaviours, safe areas (notch, Dynamic Island, gesture bar), 60 fps transitions, press states,
  respect system text size + reduce motion, friendly pre-permission screens. Design research first → design-system.md.
- Web app on GitHub Pages keeps working (same code; native paths behind a `isNative` check).
- Builds: Android APK/AAB built in CI (Linux); iOS via GitHub Actions macOS runner (repo is public → free minutes).
  Signing: Play (one-time $25), Apple Developer ($99/yr) → TestFlight.
- Testing: web QA scripts still run; native-only parts tested by the owner on real phones (no emulator in the cloud env).

## Open questions for the DA to attack
Is a WebView canvas editor fast enough on low-end Android? Frame pipe canvas→native encoder (speed, memory)?
Apple guideline 4.2 / 4.3 (minimum functionality, wrapper apps). Secrets/signing keys in a PUBLIC repo CI.
Phasing (Android first?), what's v1 vs later, store listing/privacy labels, offline bundle size, update path (web code changes need store releases? live updates?).

## DA outcome (2026-12-14, Plan DA session archived): GO with a much smaller v1
Facts checked: Capacitor 8.x current (8.5, Jul 2026; needs Node 22+, Xcode 26, SPM plugins; CocoaPods trunk read-only). Android WebView has NO
navigator.share and `<a download>` of blobs does nothing → today's shareOrDownload()/downloadAll() (export.ts ~309-340) fail silently in-app.
WebCodecs VideoEncoder in Android WebView yes; WKWebView unverified. IG Stories sharing needs a Facebook App ID. macOS runners free for public repos.
Canvas→native encoder pipe is a dead end (8 MB/frame over the bridge).
MUST taken:
- M1 `platform/` adapter (web | native): native save to gallery (Android MediaStore, iOS PHPhotoLibrary add-only) + multi-file share via Filesystem file URIs.
- M2 Video via WebCodecs VideoEncoder + JS MP4 muxer (e.g. Mediabunny) inside the WebView, MediaRecorder fallback; only the final MP4 crosses the bridge, in chunks. Ships to web too. No native encoder in v1.
- M3 Low-end Android perf/memory spike FIRST (~₹8–10k phone, Android 11–12): editor fps, export time, peak memory → go/no-go. Cap editor copy 1280 px when deviceMemory ≤4. Recover from render-process-gone with state restored.
- M4 Signing/secrets: base64 secrets in a protected `release` environment (owner = required reviewer), Play App Signing, never pull_request_target, .gitignore *.jks *.keystore *.p8 *.mobileprovision google-services.json. SW not registered when native and stripped from native build. No runtime CDN fetches (bundle BlazeFace tflite+wasm).
- M5 Android emulator smoke test in CI (reactivecircus/android-emulator-runner) + ≤10-tap owner checklist per release; store compliance pack (privacy policy page, Data safety, photo picker only (no READ_MEDIA_*), target API at submission).
SHOULD: haptics, status bar/splash/icon, Android back (sheet→editor→home→exit), keyboard, safe areas, web-giveaway checklist (research/native-ux.md);
trimmed offline bundle (thumbs + ~12 full samples ≤3 MB, rest lazy); IG Stories direct share on Android; Hindi store listing; Firebase Test Lab low-end runs.
LATER (backlog B-010..): iOS (phase 2), native encoders, ML Kit/Vision, live updates (Capgo; needs nativeApiVersion gate), deep links (needs a domain), notifications, RevenueCat/IAP, Reels direct share, iOS custom album, crash reporting (owner decision).
Over-promises removed: "60 fps", "iOS swipe-back", "respect system text size" → replaced by measurable ACs below.

## Phases
P0 spike (~2 days): Cap 8 Android shell running the current app; measure on 1 low-end + 1 mid phone (owner device and/or Firebase Test Lab). Go/no-go.
P1 WebCodecs export (web + app; testable by qa/exports.mjs).
P2 Android v1: M1, M4, M5 + SHOULD → internal track → closed test (personal Play accounts: 12+ testers × 14 days; start early) → production.
P3 iOS: macOS runner build, TestFlight, XCUITest smoke, PrivacyInfo.xcprivacy, NSPhotoLibraryAddUsageDescription, App Review (4.2 risk: native picker/save/share/haptics/offline).
P4 IG Stories share, ML Kit, live updates, per data.

## Acceptance criteria (v1 Android)
AC1 Cold start → Home interactive ≤2.5 s on reference low-end phone; airplane mode: all 40 templates open and export.
AC2 Editor preview ≥30 fps median low-end, ≥55 mid.
AC3 8 s story video export ≤12 s low-end, ≤6 s mid; H.264 MP4 1080×1920 30 fps; plays in Gallery; posts to WhatsApp Status and IG Story.
AC4 10 consecutive 6-photo exports on low-end: no crash / blank WebView.
AC5 Save → gallery (Pictures/Postique); Share → system sheet with all N carousel files.
AC6 No network after install except optional lazy samples (proxy log); no READ_MEDIA_* or full-library permission requested.
AC7 Hardware back: sheet → editor → home → exit; never a white screen.
AC8 Web app on Pages unchanged: full QA suite passes; sw.js still works on web.
AC9 Release build signed in CI from protected environment; `git grep` finds no keys; fork PRs build unsigned.
AC10 AAB download <25 MB.

## Owner decisions (asked 2026-12-14)
Q1 Android first, iOS after Android is live? (rec: yes)
Q2 Play account: personal (12 testers × 14 days) or organization (D-U-N-S)? (rec: create now, fastest; recruit 12 testers now)
Q3 Buy a domain (~₹800/yr) for privacy policy, deep links? (rec: yes, not blocking; policy can live on Pages)
Q4 Crash reporting (Sentry free, crash-only, no PII) in v1? (rec: yes)
Also: Apple Developer account (needed for P3) and owner as device tester / reference low-end phone model.

## Owner answers (2026-12-14)
Q1 Android first; iOS after Android is live. · Q2 No Play Store yet: build the app, owner tests it (sideloaded APK), Play decided later.
Q3 Buy a domain, not blocking (policy on Pages for now). · Q4 Sentry crash-only in v1 (needs owner's Sentry project; DSN via CI env, never committed).

## P0 spec: Android shell + measurement build
Report to: session_01DKV8riwaQ8F1ftsY3r66w8 (send_message with this id, not "@parent"). Branch: feat/cap-p0. Do not merge to main.
Goal: the existing app running as an Android app (Capacitor 8) on the owner's phone, with an on-screen measurement panel, so we can decide go/no-go.
Non-goals: native save/share (P2), WebCodecs (P1), iOS, Play signing, polish.
AC0.1 `android/` Capacitor 8 project in the repo (appId `app.postique`, name Postique, dark splash #0b0b0c); `npm run build` + `npx cap sync android` works; web build for Pages unchanged.
AC0.2 GitHub Actions workflow `android.yml` builds a DEBUG APK on push to feat/** and main and uploads it as a workflow artifact (no secrets, no signing keys). Paths-filtered so web-only pushes still deploy Pages unaffected.
AC0.3 Service worker not registered when `Capacitor.isNativePlatform()`; no jsDelivr fetch in the app (bundle the MediaPipe files or disable face-finder in P0 and note it).
AC0.4 Hidden measurement panel (open by tapping the version label 5×, app build only): device RAM (deviceMemory), WebView version (UA), editor fps (rolling median), last export time (image and video, ms), JS heap if available; "Copy report" button copies a text summary.
AC0.5 Same app behaviour otherwise; Save may fail natively (known, P2) — show a clear "Saving in the app comes in the next build" toast instead of silently doing nothing.
AC0.6 Emulator smoke test in CI (reactivecircus/android-emulator-runner): app launches, Home renders, no crash in logcat. If emulator CI is not feasible, explain why and propose an alternative.
AC0.7 Web QA unchanged: build clean; qa/exports.mjs and safezones.mjs still pass against the web build.
Owner test checklist (lead sends it with the APK link): install APK, open 3 templates, add 6 photos, preview, export image + video, open panel, Copy report, paste to lead.
Defaults: Capacitor latest 8.x; Node 22 in CI; minSdk 24, targetSdk 35; if a choice is unclear, pick the Capacitor default and flag it.
Files owned: android/**, capacitor.config.ts, .github/workflows/android.yml, src/platform/** (new), small hooks in src/main.tsx / sw registration / Editor version label. Shared hot spots: export.ts only for the toast.

## P0 device results
1. 2026-12-14, owner phone SM-S928B (flagship, Android 17, WebView Chrome 158, 8 GB, 120 Hz), build e83d093:
   first paint 796 ms; editor 120 fps median / 119 slowest 10%; renderFrame 0.6 / 1.5 ms; image export 1.8 s (bento);
   video export 4.7 s for a 4.0 s clip (MP4 avc1), but **34 of 146 frames late (>50 ms gap)**, ~36 fps average during recording;
   face finder ok; JS heap 10 MB peak.
   Read: editor and image are fine. Real-time MediaRecorder recording stutters even on a flagship, so the saved video can come out choppy.
   This argues for P1 (WebCodecs, frame-by-frame encode, not tied to real time). Still needed: a low-end phone (~₹8–10k, Android 11–12) for the floor.

## Debug signing (2026-12-15)
Each CI run used to sign with a fresh debug key, so Android refused to install a new APK over the old one. The owner kept running the old build and reported back and save as "not working". Fix (a7dce66, 75d66c8): android.yml apk job creates ~/.android/debug.keystore if missing, keeps it in the Actions cache (key postique-debug-keystore-v1, never in git) and builds with ANDROID_USER_HOME. The owner has to uninstall once (from 75d66c8 on); later APKs update in place. For Play we will need a real upload key held as a repo secret (owner).
