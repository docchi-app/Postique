# Native apps via Capacitor (iOS + Android)
Status: planned (Plan DA) · Tier: T2 · Owner OK to start: 2026-12-14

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
