# Future native app stack (recommended 2026-12-12; not started)
Today's product is the web app (Vite/React/Canvas). This is the agreed stack for the later native app.

| Part | Choice | Why |
|---|---|---|
| App | React Native + Expo, Android first | Same TS/React skills; one codebase for Android + iOS |
| Live previews | React Native Skia + Lottie | Smooth animated previews on budget phones |
| Video export | Native encoders (Android Media3, iOS AVFoundation) via a small native module | Fast, offline, no server cost. Avoid FFmpeg-Kit (retired) |
| Templates | JSON description (photo/text slots, timing, filters, music) + Lottie animation | Designers export from After Effects; new templates ship without an app update |
| Smart picks | On-device face detection + blur check (Google ML Kit, Apple Vision) | Photos never leave the phone |
| Backend | Supabase (Postgres, phone login, storage) + CDN for template files | Templates download on demand; app stays small |
| Template studio | Internal Next.js web app | Designers upload, preview, schedule by festival date and region |
| Payments | Google Play Billing (UPI) + RevenueCat | Subscriptions + one-off unlocks |
| Analytics / crashes | PostHog or Firebase + Sentry or Crashlytics | Per-template funnel: open → photos → export → share |

Sharing notes: WhatsApp has no direct "post to Status" API (share sheet, user taps "My status"); Instagram Stories/Reels sharing needs a Meta app ID.
Targets: install < ~30 MB; first template ready < 60 s after opening; no sign-up before first share.
Money (from research): free with watermark; premium ~₹49/week, ₹149/month, ₹699/year via UPI Autopay; ₹19 single-template unlock; business ~₹299/month.
Music: royalty-free/licensed only; trending songs added inside Instagram/YouTube.
Before starting: run it through the standing rules (Plan DA first); re-check versions (Expo SDK, Skia) at that time.
