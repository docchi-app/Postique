# B-042 Reels with music on phones without our H.264 setting (D-051 slow path)
Status: Part A LIVE (merge 211218a, 2026-12-17); Part B next · Tier: T2 · Branch: feat/b042a-ladder (part A); feat/b042b-transcode (part B, after owner OK)
Report to: session_01DKV8rguuscbqu4KEessMUJ   (use this id with send_message, not "@parent")

## Goal (2 lines)
A phone that fails today's single WebCodecs H.264 probe must still save a Reel as MP4 (H.264 + AAC) WITH music, frame-exact and beat-synced.
Slow is fine (honest progress); silent is a last-resort error, never the plan (D-051).

## Plan (Plan DA session_01DKV8rh1tJQXzMFgVLKFPpe, 2026-12-17, accepted)
- **Part A (OTA only, NATIVE_API 2, ships FIRST):** a config ladder instead of one probe. Today we probe only `avc1.640028` 1080×1920 portrait;
  cheap MediaTek/Unisoc encoders often reject High profile or portrait sizes. Same `recordFrames`, same AAC, same sync (PTS = i/30).
- **Part B (new APK, NATIVE_API 3, needs owner OK):** WebCodecs VP8 (Chrome's own libvpx, present wherever WebCodecs is) → WebM video-only intermediate,
  frame-exact → native Media3 Transformer plugin encodes H.264 + AAC on the platform encoders → MP4 → gallery. Frames never cross the bridge.
  Also fixes today's live bug: no-H.264 phones save WebM, which WhatsApp/IG reject.
- **Rejected:** MediaRecorder + remux (same hardware encoder as WebCodecs so it rescues ~nobody; real-time start offset 16–80 ms, unmeasurable → no 1-frame sync);
  WASM x264 (GPL); WASM openh264 (Cisco patent cover is only for Cisco-built native binaries); JPEG frames / raw frames over the bridge (too slow/big).
- **LATER:** rung C (no WebCodecs at all, WebView <94, ≈<1%): keep honest silent copy; MediaRecorder + native transcode only if data shows need.

## Non-goals
Website-only music on no-H.264 phones (honest "without music" copy stays, pending owner Q4); iOS; any change to the fast path's output on phones that pass rung 1; WASM H.264.

## Context to read
docs/team/START.md, qa.md, features/music-w3.md (§4.6 export, §7 OQ-W3-2), features/webcodecs-export.md, features/ota-updates.md (NATIVE_API rules).
Code: src/engine/export.ts (probeWebCodecs, encoderConfig, recordFrames, recordClip), src/engine/audioExport.ts, src/engine/videoBudget.ts,
src/platform/audioCheck.ts, src/platform/MeasurePanel.tsx, src/ui/ExportSheet.tsx, src/music/ui/hooks.ts (probe consumer), qa/video.mjs, qa/music-export*.mjs.

## Part A: acceptance criteria (B-042a)
AC1 Ladder: `probeWebCodecs()` tries, in order, and keeps the first supported rung (one `isConfigSupported` per rung, cached; total probe ≤ 300 ms on desktop Chromium):
  1. `avc1.640028` 1080×1920 (today) · 2. `avc1.4D0028` (Main) 1080×1920 · 3. `avc1.42E028` (Baseline) 1080×1920 ·
  4. the first of 1–3 that passes at **1920×1080 landscape**: frames are drawn rotated 90° onto a 1920×1080 canvas and the MP4 carries rotation=90
     (Mediabunny track rotation) so players show 1080×1920 portrait · 5. 720×1280 portrait with the first profile that passes (bitrate scaled from videoBudget by pixel ratio).
  The result is an object `{rung, codec, width, height, rotated}`; existing boolean callers (hooks.ts, audioCheck, audioTest) keep working (keep a boolean wrapper).
AC2 Every rung outputs MP4 H.264 + AAC-LC 48 kHz stereo, exactly round(dur×30) video frames, constant 33.3 ms PTS, audio starting at 0 (ffprobe in qa).
AC3 Rotated rung: the saved file plays as portrait 1080×1920 in Chrome `<video>` (videoWidth/videoHeight after rotation) and ffprobe shows the rotation side data; the picture is not mirrored or upside down (pixel check on a corner marker).
AC4 Sync: 10 s 128 BPM click track + a template/test scene that flashes white on every beat: audio onset vs flash frame within 33 ms on every beat, first and last included, for rungs 1, 3, 4 and 5 (forced).
AC5 Forcing: a dev/test switch forces a rung (`?vrung=1..5|none`, dev builds + test hook only; never active in production without the param). `none` reproduces today's no-H.264 behaviour and honest copy.
AC6 Honest UI: the Save sheet's "with music" gating uses the ladder result; rung 5 adds no new copy (720p is silent to the user unless owner Q3 says otherwise); share screen still states what the file holds (`Exported.audio`).
AC7 Telemetry: the measure panel and audioCheck log which rung was taken and the `supported` answer for every rung tried (no network, local only).
AC8 Size guard/size retry still works on every rung (smaller bitrate re-encode); no regression in qa/exports, qa/video, qa/music-export*, qa/audio-sync, qa/nativesave (or whatever covers native save on web), drafts-export.
AC6b (owner Q4, D-055) Website only (not the app), when the save is without music for no-h264: the honest note gets one extra line "Get the app for music" (i18n en + hi; link to the Play listing if a constant exists, else plain text, flag it). Never shown inside the app.
AC9 No NATIVE_API bump, no android/ change, no new dependency.

## Part B: outline (B-042b, starts after owner OK on Q1 and after Part A is merged + live)
Plugin `VideoTranscode.transcode({webmPath, wavPath, bitrate, outPath})` → `{uri, width, height, rotation, encoderName}` with progress events and cancel;
JS feature-detect via `Capacitor.isPluginAvailable('VideoTranscode')` + a NativeInfo version field (never NATIVE_API alone); web build never imports it.
VP8 WebCodecs WebM intermediate staged via the existing Filesystem chunks; PCM WAV audio; platform AAC (no WASM AAC on APK phones).
Progress: frames 0–60 %, transcode 60–100 %, ETA line ("This phone takes a little longer"). Size retry re-transcodes the intermediate (no re-render).
Fault injection (plugin throws, disk full, cancel) → playable file + right audioWhy + no orphans. Today's WebM-saved bug routed through the plugin (no audio).
NativeInfo lists MediaCodec encoders for telemetry. About licences: Media3 (Apache-2.0). CI emulator (no Chrome H.264) = rung-B test bed; a v2 build = no-plugin test.
Full spec section written by the lead before B-042b starts.

## Files owned (Part A)
src/engine/export.ts, src/engine/videoBudget.ts (if needed), src/platform/audioCheck.ts, src/platform/MeasurePanel.tsx / measure*.ts (telemetry line only),
src/engine/audioTest.ts, src/platform/testHook.ts, qa/video.mjs / new qa/vrung.mjs, qa/audio-sync.mjs. Others (ExportSheet.tsx, music/ui/hooks.ts): ask first, adapt call sites only.

## Defaults for open questions (proceed on these; flag in report)
Q1 Rotation rung uses Mediabunny's track rotation metadata → default yes; if Mediabunny can't, stop and report (don't hand-patch the MP4).
Q2 Rung 5 bitrate → default videoBudget × (1280·720)/(1920·1080), floor 3 Mbps.
Q3 Probe order cost → default probe lazily as today (Save sheet open), cache per session.
Q4 Headless Chromium may pass every rung; force rungs via AC5 and use `isConfigSupported` stubs in the test hook to prove the fall-through order.

## QA steps
qa.md gate (build, tsc, lint, the export/music scripts listed in AC8). New qa/vrung.mjs: AC1–AC5 per forced rung with ffprobe checks. qa/audio-sync.mjs extended for AC4.
No UI change expected; if any copy changes, the qa.md "UI polish" checklist applies. simplify + code-review skills on the diff. Report AC by AC with evidence + "not tested" (real cheap phones: owner/device-farm test after merge).

## Check-ins
Reply to the lead's status ping in ≤3 lines (done / doing / blocked). Message the lead unasked, minimally, when done, blocked or waiting. Never wait for a "go".
Report and hand off at 250K context. Don't poll CI in a loop; only you dispatch CI on your branch.

## DA outcome
MUST taken: M1 ladder + telemetry (A now; encoder list in B), M2 plugin (B), M3 drop MediaRecorder + fix WebM bug via plugin (B), M4 honest progress (B), M5 A ships before the NATIVE_API bump + owner phone test on ≥2 cheap phones.
SHOULD taken: VP8 intermediate reused for size retry (B), intermediates cleaned (B), force-tier dev flags (A: AC5). Rejected: none. LATER → B-045 rung C.

## Built (lead pastes from builder report at merge)
Part A (feat/b042a-ladder → main 211218a): config ladder in src/engine/export.ts (probeLadder; rungs 1–3 1080×1920 High/Main/Baseline, 4 = 1920×1080 drawn turned 90° with MP4 rotation=90, 5 = 720×1280), first supported kept and cached; stage canvas for rotated/scaled frames (no smoothing on the 90° copy); rung bitrate via videoBudget.rungBitrate.
Runtime fall-through: an encoder failure (CodecError) demotes to the next rung, ≤2 per save (one budget shared with the size retry), bad configs kept for the session and in localStorage pq-bad-h264 (build id + UA) from the 2nd strike; background/QuotaExceeded failures are transient (same-rung retry once, never marked bad); configure() refusals always count.
Honest copy: Save sheet re-reads the ladder each open; 'no-h264' only when no rung is left, else 'encoder' (Try again). Size retry keeps the take within 15 MB, else the smaller.
?vrung=1..5|none dev/test switch (not in dist). Website "Get the app for music" behind APP_MUSIC_SLOW_PATH=false (src/music/appMusic.ts), Android web only; turn on when Part B ships.
QA: qa/vrung.mjs (new), audio-sync RUNGS=, music-save rung-4 + fall-through cases, video.mjs stuck cases. Sync ±16.5 ms on rungs 1,3,4,5. OTA bundle +~4 KB. No native change.
Not tested: real cheap phones (D-055), Safari/iOS.
## Review DA findings + resolution
Round 2 (session_01DKV8rg4XmEmCqTtgsRfajX on 0b2940d): 2 MUST (backgrounding marked rungs bad; stale music promise/wrong reason after fall-through) + 3 SHOULD, all fixed in 792fb54/731dcc4; lead added size-pick rule (779b429).
Round 1 (session_01DKV8rjYWMChkbW3m4m1Z2H on 5bb8dbc): 2 MUST, 4 SHOULD. Taken → fix builder session_01DKV8rgmkkBT5jiEaE2Hoyc:
M1 runtime fall-through to the next rung on encoder failure (badConfigs, ≤2 demotions, persisted by UA+build); M2 "Get the app for music" only on Android web AND behind APP_MUSIC_SLOW_PATH=false until Part B ships (else a false promise);
S1 rotated stage without smoothing, rung-5 'medium' quality; S2 size retry at 0.8× actual rung bitrate; S4 log the real bitrate.
S3 → owner: check a rung-4 (rotated) file in Gallery, WhatsApp and an IG Reel upload before merge. LATER: re-probe when the cached result was none; localStorage probe cache.
Verified: vrung all pass; sync ±16.5 ms on rungs 1,3,4,5; music-save/music-export/exports/video green; nativesave failures pre-existing (main 3–6 flaky); no vrung in dist; OTA +3.7 KB.
## Decisions (→ D-ids)
D-055: Part B approved after Part A is live; test on the owner's S24 only (cheap phones unproven, accepted); 720p last rung OK; website gets "Get the app for music".
## Incidents / Later
