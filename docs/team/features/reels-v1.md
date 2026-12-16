# Reels v1 + photos/video clips (program plan, owner-approved 2026-12-16)
Status: planned (after R2 + polish) · Tier: T2 program · Beat mockup: https://claude.ai/artifact/4ju9rCmc26Y8iRxaJmHDTU


## Context
The owner wants more Reels/Shorts templates and a full plan for putting both photos and video clips into templates (owner answers 2026-12-16):
- Wave V1 starts as soon as the notifications and polish work is done.
- Reels need a length choice: short 8–10 s or long 15–20 s. Not every Reel should be long.
- Don't design around cheap phones. Target mid-range and up, with a graceful fallback.
- They want to understand how beat-timed video works before we pick an approach for music.

Today's engine only animates photos into 3–8 s MP4s: the `duration:` field in src/templates/*.ts, exported by src/engine/export.ts over WebCodecs + Mediabunny (features/webcodecs-export.md). Research (research/market-2026-12.md, trends-2026-12.md) shows Reels/Shorts have the largest reach in India. Most video trends need real clips, which we can't do yet.

## Part A: finish in-flight work first (already running, no change)
- Size guard: fix/status-size @ 193b485. CI 49815423690 → merge → check the OTA manifest sha → archive.
- UI polish A2 (feat/draft-nudges) → re-shoot shade/lock → review page → new APK to owner → merge R2 after owner OK.
- Record owner answers as D-046 (Reels wave next; length choice; mid-range+ target; beat-timing explainer).

## First deliverable: interactive beat-sync mockup (owner ask, before any build)
The owner's point: a person can't judge a song's beat or BPM, so "pick a song with ~110 BPM" won't work. The beat must be found by the app.
I'll publish one interactive artifact page (built by me, no app code) that shows it working:
- **Phone-frame preview** of a Reels template (photo dump) playing in the browser: sample photos cut and flash in time with the music.
- **Music:**
  - built-in demo beats synthesized in the page with Web Audio (no copyright): Chill, Pop and Hype tempos;
  - **"Try your own song"**: pick an audio file from your phone or computer, and the page detects its beats live (decode, energy/onset peaks, tempo estimate) and re-times the cuts to them.
- **Controls:**
  - Length Short 8–10 s | Long 15–20 s;
  - "Cut every 1 / 2 / 4 beats";
  - a **"Fixed timing vs Synced to beat"** switch, so the difference can be felt;
  - a beat-marker timeline under the preview, showing detected beats and where each photo change lands.
- **Honest notes on the page:**
  - what happens when the user adds a different song later in Instagram: cuts won't line up;
  - why in-app sync with the user's own song or our bundled tracks is the reliable way.

The owner tries it on their phone. Their verdict picks the music approach below before Part B is specced.

## How beat-timed video works (explainer for the owner, and the design)
Revised after owner feedback: users can't judge tempo, so the app must find the beat. The options below (silent tempo presets, then "Sync to my song") are re-ranked after the mockup. The likely answer is in-app sync: the user's own song with automatic beat detection, and/or a few bundled royalty-free tracks with pre-made beat maps, with the audio included in the export.
- Every song has a tempo in beats per minute (BPM). At 120 BPM a beat falls every 0.5 s.
- A template is built on a beat grid, not on seconds: "change photo every 2 beats", "text pops on beat 1 of each bar", "flash on every 4th beat". The engine converts beats to frames: frame = beat × (60 / BPM) × 30 fps.
- Step 1: silent export, tempo presets.
  - Each template ships with 3 tempo presets (Chill 90, Pop 110, Hype 128 BPM) chosen by vibe.
  - The video is saved silent. In Instagram the user adds a song whose tempo matches (the editor shows a hint, "works with ~110 BPM songs, e.g. most Bollywood pop"), and Instagram starts the song from the chosen point.
  - The cuts line up if the tempos match; it's a close fit, not exact (honest limit).
  - No music rights needed.
- Step 2 (later): "Sync to my song".
  - The user picks an audio file from their phone.
  - On the phone, we detect its beats with the Web Audio API: decode the audio, onset/energy peaks, then a tempo estimate.
  - We snap the template's cuts to the real beats, and the user picks the 10 s or 20 s section to use.
  - The export includes the audio (Mediabunny AAC track). The rights are the user's own song choice; Instagram may still mute copyrighted audio, so we'd also offer a silent export. Exact sync.
- Recommendation: Step 1 now, Step 2 after wave V1.

## Part B: wave V1, photo Reels with length choice (OTA, no new APK)
1. Length choice in the editor: a "Length: Short 8–10 s | Long 15–20 s" toggle on Reels templates.
   - The template defines a short and a long beat plan; e.g. at 110 BPM, 16 beats ≈ 8.7 s and 32 beats ≈ 17.5 s.
   - Long reveals more photos or holds each one longer (repeatable body slides, reusing the variable-slides model in features/variable-slides.md).
   - The chosen length is saved in the draft (src/drafts codec, versioned).
2. Engine:
   - A beat-plan model (`beats: {bpm presets, cuts[], accents[]}` per template), compiled to frame times.
   - 8–20 s exports at 30 fps (240–600 frames).
   - Reuse the ≤15 MB size guard from fix/status-size: the bitrate adapts with length, and 20 s gives about 5.5 Mbps, which is fine for 1080×1920 photo motion.
   - Safe zones for Reels/Status from src/engine/safezones.ts.
3. Templates (6–8, picked by a short trend refresh). Starting list:
   - fast-cut photo dump;
   - trip recap;
   - month recap;
   - "Top 5" countdown;
   - before/after;
   - kinetic Hinglish type;
   - flash/digicam.

   They go in src/templates/wave2/ (pattern: wave1/), registered in src/templates/index.ts, with ids added to qa/notify-known-ids.json.
4. Process (START.md):
   1. trend refresh;
   2. Plan DA;
   3. design session with real draw code in the qa harness;
   4. the owner approves rendered webm on an artifact page;
   5. builder;
   6. Review DA, plus the qa.md UI polish checklist;
   7. owner shots;
   8. merge.

## Part C: photos AND video clips in one template (bigger, new APK)
What the user gets: any slot can hold a photo or a clip. For a clip, the user trims the part to use (a 1–5 s window), keeps or mutes its sound, and picks the speed (0.5×/1×/2×). The template still controls the layout, motion, type and beat timing.

How we'd build it:
1. Input:
   - Pick photos and videos together: input accept image/*,video/*; on Android, the Photo Picker via a small native addition. NATIVE_API 3, new APK.
   - Read clips without copying whole files where possible. Drafts store the clip plus the trim, like photos today (src/drafts db: photos store → media store).
2. Decode: the Mediabunny demuxer (already a dependency for output) plus a WebCodecs VideoDecoder.
   - Frame-accurate seek to the trimmed window.
   - Decoded frames are drawn into the slot on the existing canvas (same path as photos).
   - Preview uses lower-res decoding; export decodes at full res, frame by frame, in sync with the output timestamps.
3. Audio: optionally mix the clip's own sound (Web Audio OfflineAudioContext → AAC track). Default muted for beat templates.
4. Limits: up to 6 clips per template, each ≤5 s used, source up to 4K HEVC/H.264. If decode isn't supported on a phone, the slot says "this phone can't use video here, add a photo" (graceful fallback).
5. Feasibility spike first:
   - One Sonnet session on spike/video-clips, never merged.
   - It decodes two 1080p phone clips, draws them in a 2-slot template, and exports 10 s.
   - It reports export time, memory peak, sync accuracy and the native changes needed on a mid-range emulator profile.
   - Output: go/no-go plus an S/M/L estimate. About 1–2 h; runs in parallel with wave V1.

Templates where mixing photos and clips is useful (ranked by fit with trends and research):
1. Day in my life: clips plus time stamps ("7:30 chai ☕"), with photos for still moments.
2. Trip recap Reel: 2–3 short clips (waves, road, food) between photos, with a map/route title.
3. Photo dump Reel with 1–2 "live" moments: mostly photos, with clips as the highlight beats.
4. GRWM / outfit transition: clip, then a beat flash, then the final look (photo or clip).
5. Before/after: a clip of the process, then the after photo (creators, food, makeovers).
6. Tile Vision grid: 4–6 clips playing in a grid, revealed on the beat (a trend the research marked video-only).
7. Creator product demo: clip of use, then photo of the product, then CTA card.
8. POV / text-over-clip: one clip, kinetic Hinglish captions on the beat.

## Critical files
- Templates: src/templates/*.ts, the new src/templates/wave2/, src/templates/index.ts.
- Engine: src/engine/export.ts (exportVideo, exportSwipeVideo, size guard), src/engine/safezones.ts.
- App: src/ui/Editor.tsx (Length toggle, clip trim sheet), src/drafts/{db,codec}.ts (length, media store).
- Android (Part C only): native picker and NATIVE_API in native-api.json.
- QA: qa/video.mjs, qa/exports.mjs.
- Specs: docs/team/features/reels-v1.md (Part B), features/video-clips.md (Part C, after the spike).

## Verification
- qa/video.mjs: each template, at Short and Long × each tempo preset, has exactly duration×30 frames, constant PTS, H.264 1080×1920, ≤15 MB, and cuts on the beat-grid frame indices.
- Part C spike: export time, memory and A/V sync numbers on a mid-range profile; a go/no-go written to research/video-clips-spike.md.
- Existing suites unchanged (same.mjs 0 render diffs, drafts, back); both CI workflows green; OTA manifest sha updated after each merge.
- Owner:
  - approves rendered webm (Short and Long) on an artifact page;
  - phone test: save a Reel, add a song in Instagram at the hinted tempo, check the cuts feel on beat, and share to Reels and WhatsApp Status.

## Order
Finish Part A, then trend refresh → Part B wave V1, with the Part C spike running in parallel. Part C build only after the spike says go and the owner approves its mockups. Step 2 "Sync to my song" comes after wave V1.
