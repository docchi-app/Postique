# WebCodecs video export (P1b of capacitor-app)
Status: live (merged 03d6988, 2026-12-14) · Tier: T2 · Branch: feat/webcodecs-export (merged)
Report to: session_01DKV8rg8Y8HYnRCZycSHkqx   (use this id with send_message, not "@parent")

## Goal (2 lines)
Saved videos are perfectly smooth on every phone: render frame by frame at fixed 30 fps timestamps and encode with WebCodecs into MP4,
instead of real-time MediaRecorder (owner's S24 Ultra: 34 of 146 frames late, video visibly jerky).

## Non-goals
Preview smoothness (P1a, features/smooth-preview.md, separate builder: do not touch photo.ts, resize.ts, LiveCanvas.tsx, measure.ts beyond AC6).
No change to image export, file sizes/resolutions, or what the video looks like frame for frame.

## Context to read
docs/team/START.md, architecture.md, qa.md, features/capacitor-app.md (D-019, M2). Code: src/engine/export.ts (record ~100-150, videoFormat,
exportVideo, exportSwipeVideo), src/ui/ExportSheet.tsx, qa/exports.mjs.

## Acceptance criteria
AC1 New path: for each frame i, draw(i/30) on an (Offscreen)Canvas, `new VideoFrame(canvas, {timestamp: i*1e6/30})`, VideoEncoder avc1 High
    (isConfigSupported first; 1080×1920; latencyMode 'quality'; ~12 Mbps, keyframe every 2 s), backpressure while encodeQueueSize > 4,
    Mediabunny MP4 output (BufferTarget, pin an exact version), fast-start. Mediabunny lazy-imported on Save only (not in the main bundle).
AC2 Gate: WebCodecs path only when isConfigSupported is true AND the browser is Chromium (incl. Android WebView) or Safari ≥26.
    Firefox and everything else keep today's MediaRecorder path unchanged (decision D-022: Firefox H.264 bug 2031056).
    Any WebCodecs error mid-export → fall back to MediaRecorder once, no user-facing error.
AC3 Output check: 4 s and 8 s story videos and a carousel swipe video have exactly duration×30 frames, constant 33.3 ms PTS, no duplicate PTS,
    H.264 MP4 1080×1920 (ffprobe; add the check to qa/exports.mjs or a new qa/video.mjs, and to CI if ffprobe is available there).
AC4 Speed: an 8 s 6-photo export in desktop Chromium is not slower than today's real-time path (today ≈ clip length + overhead); report times.
    Progress bar = frames encoded / total frames.
AC5 Memory: frames are closed immediately after encode; peak JS heap during an 8 s export reported (panel already tracks heap).
AC6 Panel (src/platform/measure.ts noteRecording only): add the encoder path (webcodecs | mediarecorder) and encode fps; keep the existing fields.
AC7 Web unchanged otherwise: qa/exports (5 templates image + MP4, 0 console errors), qa/safezones pass; Firefox (Playwright firefox if installed)
    still saves a playable file via MediaRecorder. CI android.yml green; APK artifact link in report.

## Files owned
src/engine/export.ts, src/ui/ExportSheet.tsx (progress only), package.json/package-lock.json (mediabunny only), qa/exports.mjs or new qa/video.mjs,
.github/workflows/android.yml (ffprobe step only), src/platform/measure.ts (noteRecording fields only; P1a builder also edits this file: keep your change tiny, rebase on main before reporting).

## Defaults for open questions (proceed; flag in report)
Q1 Audio: none today → none.
Q2 OffscreenCanvas vs DOM canvas → whichever the existing draw() accepts with least change; worker not required.
Q3 Bitrate → 12 Mbps; report file size vs today.

## QA steps
qa.md gate (build, exports, safezones, screenshots of the save sheet at 390/1280 incl. Hindi, simplify + code-review + security-review since it adds a dependency).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting. Never edit docs/team INDEX/NOW/decisions; never merge to main.

## DA outcome
From the P1 Plan DA: M4 taken as written (gating, fallback, ffprobe check, lazy import). Firefox stays on MediaRecorder (D-022).

## Built
VideoEncoder avc1.640028 1080×1920 12 Mbps, keyframe every 60 frames, frame i at round(i·1e6/30) µs, backpressure encodeQueueSize>4, 5 s no-output watchdog,
Mediabunny 1.66.5 (exact, MPL-2.0) lazy chunk ~129 kB, fast-start MP4. Gate: isConfigSupported && (Chromium/WebView || Safari ≥26), probe starts when the Save sheet opens.
Any fault → one console.warn → MediaRecorder file. qa/video.mjs (ffprobe frame count, PTS step, stuck-encoder cases) + `video` job in android.yml; NO_WEBCODECS=1 forces the old path in qa/exports.mjs.
Headless times: recap 8 s 8.2 → 4.7 s; bento 4.3 → ~3.8 s; cover 7 s 7.2 → 8.1 s (raster-bound, accepted). Files ~50% bigger (bento 0.87 → 1.36 MB).
Last frame t=dur−33 ms. Not tested: real phone hardware encoder, real Firefox/WebKit, WhatsApp/IG playback.
## Review DA findings + resolution
2026-12-14 Review DA (archived): no blockers. 6 injected faults + offline chunk all fall back to a playable MP4; UA gate correct; colour tags identical.
S1 watchdog for stalled encoder → fix round 1. S2 cover 8.1 s vs 7.2 s real time (frame-by-frame draws every frame): accepted, smooth beats fast; yield 8 frames + quick profile.
N3/N2 probe at sheet open + label update → fix round 1. N4 qa/** paths → fix round 1. N1 last frame t=dur-33 ms: accepted. N5 chunk cached on first Save only; first offline save falls back (fine); licences line later.
## Decisions
D-019, D-022.
