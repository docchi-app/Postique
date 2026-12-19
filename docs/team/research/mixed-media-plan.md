# Mixed media plan: photos AND video clips in every template

Status: Plan DA (independent), 2026-12-19, for lead #13. Branch `da/mixed-media`. PLAN ONLY: no app code.
Inputs: START/INDEX, architecture.md, features/webcodecs-export.md, b042-slow-path.md, music.md, reels-v1.md (Part C), business.md, research/shovel-da.md §8,
the Reels engine plan (`da/reels-engine` 232a37a), study B §3.6/§5.1 (`study/reels-design`). Code read-only: `src/engine/export.ts` (recordFrames), `src/engine/beat/*`,
`src/engine/types.ts` (Img), `src/engine/render.ts` (RenderInput), `src/ui/Editor.tsx` (file inputs), `src/drafts/db.ts`, `android/.../VideoTranscodePlugin.java`.
Marks: **(V)** = verified (primary source, type declarations, or my own measurement in this study). **(I)** = inference or estimate.

## TL;DR
1. **"Handled properly" = one rule: a slot holds a *shot*, and a shot is a photo or a clip.** Templates keep layout, motion, type and beat timing; a clip only changes what is drawn in the slot. The output format follows the content: any clip makes the piece a video (a static post becomes a short video; a carousel slide with a clip becomes an MP4 slide in a mixed carousel; IG allows up to 20 photos/videos mixed, ≤60 s per video slide (V)).
2. **Mediabunny (already shipped, MPL-2.0) is enough to decode, seek, trim and normalise on the web. No ffmpeg.wasm.** Spike: frame-exact on every H.264 case I threw at it (portrait, rotated landscape 60 fps, 4K rotated, long GOP 250, VFR, 60 s file): **0 wrong frames** in 90-frame 30 fps windows and 6 random seeks each (V). HEVC does not decode in desktop Linux Chrome (V); on Android it is hardware-only (V, Chromium).
3. **The trap is not decoding, it is the worst phone clips.** Under a 4× CPU throttle (a rough stand-in for a cheap phone, (I)) a 1080p30 clip decodes+draws at 56 fps, but a 60 fps rotated clip at 13 fps, a 4K clip at 7 fps and a 10-bit HDR clip at 2.2 fps (V). So **every clip is normalised once on import** into a "proxy": the chosen window + margin, ≤1080×1920, 30 fps, SDR, H.264, key frame every 1 s, rotation baked in. After that, export cost no longer depends on what the phone recorded.
4. **On the Android app the proxy is made natively with Media3 Transformer, which we already ship** (1.10.1, Apache-2.0, B-042b): trim, scale, rotate, HDR→SDR tone-map (OpenGL path from API 29) on the phone's hardware codecs (V, Media3 docs). One new plugin method, NATIVE_API 4. The website makes proxies with Mediabunny `Conversion` (trim, resize, frameRate, rotate, keyFrameInterval: (V) d.ts): 0.3–2.4× real time per clip second unthrottled, 1.3–10× throttled (V); website = SDR H.264 clips only in v1.
5. **The export loop needs one real change:** today `draw(t)` is synchronous; a clip frame is async. `recordFrames` gains an awaited `prepare(t)` that fills each clip slot with the exact `VideoFrame` for that output frame (a VideoFrame is a `CanvasImageSource`, so templates and `Img.el` keep working). Same in preview, at proxy speed.
6. **Decision layer:** a clip is a shot kind in `editPlan` (`kind: 'clip'`, `in/out`, `speed`, `peak`). Clips get a minimum shot length (≥ 1 beat and ≥ 0.6 s), prefer held parts and the drop, and their trim window is slid so the clip's motion peak lands on the cut or the drop. Best moment = cheap signals we already own or can write in ~150 lines (motion energy, sharpness from `quality.ts`, faces from our MediaPipe BlazeFace, clip-audio loudness), not a new model.
7. **MUST (5):** real-clip test set + gates (S) → import + proxy (native + web) + drafts (L) → clip shot in render/preview/export (L) → clips in `editPlan` + best moment (M) → clip sheet + clip audio/ducking (M). Business R1 can take one clip slot on Product Reel and Before/after **only if** MUST 1–3 land in time; recommend R1 ships photo-only and clips arrive as R1.1 for both Business and Personal.

---

## 1. What "handled properly" means

### 1.1 Rules (one table the builder can test)
| Case | Rule | Why |
|---|---|---|
| Any slot | takes a photo **or** a clip; the picker shows both (`image/*,video/*`; Android Photo Picker supports images and videos, a duration filter, HDR transcoding and persistent access (V, Android docs)) | owner's words |
| Reel / Short / Status (beat templates) | photos and clips mix on the beat; a clip fills a shot of the plan, a photo fills the rest | Part C, study B §3.6 |
| Story / Status static template (3–8 s animation) | with a clip the export is a video of the template's length, or the clip window if longer, capped at 15 s; "Save picture" uses a poster frame | a static post that gains a clip becomes a video |
| Carousel slide | a slide with a clip exports as an MP4 slide (1080×1350, 4:5) next to the JPG slides; the share order is kept | IG: ≤20 items mixed, ≤60 s per video slide (V, MacRumors/Sprout) |
| Seamless carousel slot that crosses a seam | **photo only** (the picker shows only photos for that slot, with a one-line why) | IG plays each slide's video on its own when swiped (I); a clip split over two slides cannot stay in sync |
| Puzzle / profile grid | photo only | grid tiles are images |
| WhatsApp Status | video ≤90 s (V, shovel-da §8); our Reels are ≤20 s: no limit hit | – |
| YouTube Shorts | ≤3 min; photos and videos both allowed in-app (V, YouTube Help) | – |
| Clip sound | muted by default on music Reels; on by default on templates without music; one toggle "Clip sound" per clip; with music on, the music ducks under it | the song carries a beat Reel (study B) |
| Clip speed | 1× in MUST; 0.5× / 2× and Ramp in SHOULD | keep MUST small |
| A clip the phone cannot read | the slot keeps working: "This video can't be used on this phone. Pick another or a photo." (en + hi); on the website: "Use the app for this video" when the app can do it | graceful, never a broken export |

### 1.2 Which templates benefit (keep reels-v1 Part C's ranked list)
Day in my life, Trip recap, Photo dump with 1–2 live moments, GRWM/outfit transition, Before/after (process clip → after photo), Tile Vision grid (SHOULD: heavy), Product demo (Business), POV text-over-clip. Business: **Product Reel** (a 2–3 s "in use" clip), **Before/after** (mehendi/salon process clip) are the two that gain most (shovel-da §9.2, §9.7).

---

## 2. Spike: what I measured (scratch only, nothing committed)
Setup: Mediabunny 1.66.5 (the app's exact pin), Playwright Chromium 158 headless on a 4-core 2.3 GHz Xeon, no GPU; a disk-backed `File` from `<input type=file>` (as in the app); WebCodecs needs a secure origin, so the page was served on an `https://` route. Clips made with ffmpeg: a moving test pattern plus a centre box whose grey level encodes `frame mod 16`, so every decoded frame can be checked against the frame it should be. "4×" = `Emulation.setCPUThrottlingRate 4` (renders the page 4× slower; decoders may not be throttled the same way, so read it as a rough cheap-phone proxy, **(I)**). HDR clips are tagged HLG/BT.2020 but are not real camera HDR.

**A. Decode, seek, export-style window (3 s window → 90 frames at 30 fps, each drawn cover-fit into 1080×1920) (V)**
| Clip | Coded → display | Thumb (180 px) | 6 random seeks (ms) | Window fps 1× / 4× | Wrong frames | + H.264 encode fps 1× / 4× |
|---|---|---|---|---|---|---|
| p30: 1080×1920 30 fps H.264 High, GOP 30 | 1080×1920 | 31 ms | 15–67 | 175 / 56 | 0 | 120 / 56 |
| rot60: 1920×1080 60 fps + rotation (phone held upright) | → 1080×1920, rotation 270 read | 25 ms | 15–86 | 56 / 13 | 0 | 49 / 13 |
| vfr: jittered timestamps (22–47 fps) | 1080×1920 | 112 ms | 18–73 | 155 / 45 | not checked | – |
| gop250: key frame every 8.3 s | 1080×1920 | 95 ms | 35–**426** | 92 / 36 | 0 | – |
| long60: 60 s, 91 MB | 1080×1920 | 19 ms | 11–35 | 195 / 44 | 0 | – |
| rot4k: 3840×2160 + rotation, 102 MB | → 2160×3840 | 121 ms | 26–91 | 27 / **7** | 0 | 25 / 7 |
| H.264 High 10, HLG tagged | 1080×1920, HDR = true | 128 ms | 43–464 | 10 / **2.2** | – (colour) | – |
| HEVC Main 10, HLG | `canDecode` = **false** | – | – | – | – | – |

Also measured (V): two sinks interleaved on one file (a cut-heavy Reel alternating two clips): 90 frames in 476 ms (1×) / 1.5 s (4×). `HTMLVideoElement` seek: 50–120 ms, 150–475 ms on GOP 250 (and not frame-exact by contract), so it is only a preview option. JS heap during a window: 14–39 MB (decoder memory is outside the JS heap and was not measured).

**B. Normalising on the web (Mediabunny `Conversion`, 5 s window → H.264, 30 fps, key every 1 s, audio dropped) (V)**
| Clip | → 720×1280, 1× / 4× (× real time) | → 1080×1920 forced, 1× / 4× | Proxy size (5 s) |
|---|---|---|---|
| p30 | 0.30 / 1.25 | (same format: copied, 0.25) | 3.1 MB (720p) / 6.2 MB (1080p) |
| rot60 | 0.78 / 3.48 | 1.29 / 5.42 (rotation baked, 30 fps) | 3.1 / 6.3 MB |
| gop250 | 0.39 / 1.33 | – | 3.1 MB |
| rot4k | 2.44 / **10.1** | 1.38 / – | 3.0 / 6.1 MB |
| H.264 10-bit HLG | 1.64 / 6.95 | **passed through unchanged** even with `forceTranscode` (still 10 fps to decode) | – |

Read: (1) frame-exact seeking is solved by the library we already ship; (2) a 1080p30 SDR clip needs no normalising at all (trim = packet copy), but 60 fps, 4K, rotation and HDR are 4–25× costlier to use every frame, so normalise them once; (3) web normalising of 4K/HDR on a cheap phone is too slow (≈50 s per 5 s window at 4×) and HDR did not convert in my run (maybe my misuse, unproven): **HDR and 4K normalising belong to the native path**; (4) upscaling a 720p proxy to the 1080 canvas cost more than drawing a 1080 proxy in this GPU-less container (proxy decode+draw 110 fps vs 200 fps), so the export proxy is **1080×1920 portrait max** (I: on a phone GPU canvas the scale is cheap).

**Not measured:** any real phone, hardware decoders, HEVC, real HDR10/HLG/Dolby Vision camera files, Samsung slow-mo files, audio tracks, Media3 proxy speed. That is MUST 1.

---

## 3. Engine

### 3.1 Decode and the frame source
| Path | Use | Status |
|---|---|---|
| **WebCodecs VideoDecoder via Mediabunny** (`VideoSampleSink.getSample`, `samplesAtTimestamps`, `CanvasSink` for thumbs) | export (exact), scrub, thumbnails, best-moment scan | ADOPT (shipped dep, (V) spike) |
| `HTMLVideoElement` + `requestVideoFrameCallback` | preview playback only if WebCodecs preview stutters on a phone | fallback (I) |
| **Media3 Transformer** (native) | import proxy: trim, scale, rotate, tone-map, 30 fps | ADOPT for the app (shipped dep) |
| ffmpeg.wasm | – | **REJECT**: x264 builds are GPL (V, FFmpeg licence notes); multithread needs SharedArrayBuffer/COOP-COEP that Pages can't set; ~25–30 MB wasm (I); shipping our own H.264/HEVC decoder also brings codec patent exposure that platform decoders don't (I) |

**FrameSource** (new, ~200 lines): `open(proxy)`, `frameAt(srcT) → VideoFrame` (cached, closes the previous), `close()`. Export: for output frame i, each visible clip slot asks for `srcT = in + (i/30 − shotStart) × speed`; the frame is the one with the largest timestamp ≤ srcT (Mediabunny's rule, (V)), and the box test proves it. Preview: the same API, a forward iterator while playing, `getSample` when scrubbing; at most **2 decoders open** (current + next shot, for transitions); others closed. Tile grids with 4 clips at once are SHOULD and decode 360p proxies.

**The one export change:** `recordFrames(..., draw)` becomes `draw(t): void | Promise<void>`; the loop awaits it before `new VideoFrame(canvas)`. Clip slots are `Img` objects whose `el` is swapped to the current `VideoFrame` (`CanvasImageSource`, so `photo.ts`/crop/draw code is unchanged); frames are closed right after the canvas frame is encoded. Backpressure as today (`encodeQueueSize > 4`). The rung B slow path (VP8 → Media3) is unchanged: it consumes canvas frames, so clips work there too.

### 3.2 Import → proxy (the heart of "handled properly")
1. **Pick** (app: Photo Picker `PickMultipleVisualMedia(ImageAndVideo)`, which can filter by duration and transcode HDR to SDR itself on supported Android versions (V, Android docs), and grants persistable access (V); web: `<input accept="image/*,video/*">`). Capacitor 8's WebView file chooser behaviour for video is unverified (I): MUST 2 checks it, else a tiny `pickMedia` plugin.
2. **Probe** with Mediabunny (cheap, metadata only; ≤10 ms per file in the spike (V)): codec, `canDecode`, display size, rotation, HDR, frame-rate metrics, duration, audio track.
3. **Thumbnail** (≤130 ms per clip on desktop, (V)) and a 10-frame filmstrip for the clip sheet, from key frames only.
4. **Best moment** (3.4) picks the default window; the user can move it.
5. **Proxy** of the window + 0.5 s margin each side (≤ 8 s), so small trim changes don't re-import:
   - App: new `VideoTranscode.normalize({uri, startMs, endMs, maxW: 1080, maxH: 1920, fps: 30, sdr: true, keepAudio})` → Media3: `ClippingConfiguration`, `Presentation`, `setHdrMode(HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)` (API 29+; MediaCodec tone-map from API 31 on some devices, and it throws instead of falling back (V)), H.264 + AAC. 1080p30 SDR H.264 inputs transmux (Media3 switches to copy when the format matches (V)). Frame-rate reduction for 60 fps sources: confirm the Media3 1.10 API in MUST 2 (I); if missing, keep 60 fps in the proxy and let the sampler skip frames.
   - Web: Mediabunny `Conversion` (trim, width/height/fit, rotate, frameRate 30, keyFrameInterval 1) for SDR H.264/VP9/AV1; HEVC or HDR → the honest message (website v1).
6. **Store** the proxy (≈ 1.2 MB/s at 1080p, (V) 6.2 MB per 5 s) in a new IndexedDB `media` store beside `photos` (same draft-id prefix, same sweep), plus `{in, out, speed, sound, poster}` in the draft record. The app also keeps the persisted content URI, so a lost proxy can be rebuilt (I: verify the grant survives reboots).

### 3.3 Phone reality: rotation, HDR, VFR, slow-mo, long files
| Problem | Handling | Proof |
|---|---|---|
| Rotation metadata (phones store landscape + a rotation) | baked into the proxy; Mediabunny reports it (`rotation 270` read correctly) and `drawWithFit` honours it (V) | spike: 0 wrong frames, correct portrait |
| HDR10 / HLG / Dolby Vision (S24, Pixel, iPhone-forwarded) | app: Media3 tone-map to SDR at import; web v1: refuse with the message; never draw HDR frames into an sRGB canvas un-mapped | MUST 1 with real files; owner eye check vs Gallery |
| VFR (low light, under load) | the sampler picks by timestamp, never by frame count; proxy at constant 30 | spike: VFR decoded, timestamps 22–47 fps (V) |
| 60/120/240 fps, Samsung slow-mo | proxy at 30 fps; slow-mo flattening is a SHOULD (Media3 has slow-motion handling (I)) | test set |
| Long GOP (WhatsApp-forwarded, screen recordings) | random seek up to 426 ms (V) → only the import and best-moment scan pay it; proxies have 1 s GOP | spike |
| Long source (3 min, 1 GB) | never read whole: Mediabunny reads by range from the `File` (V: 102 MB file opened in 3 ms); scan uses key frames | spike |
| Odd sizes (screen recording 1080×2400, 848×480 WhatsApp) | cover-fit into the slot like photos; amber "may look soft" dot reused if the clip is < 0.5× the slot's pixels | quality.ts rule |
| No audio track / mono / 44.1 kHz | resampled to 48 kHz stereo in the mix (OfflineAudioContext) | MUST 5 |

### 3.4 Best moment (no new model)
Score each candidate window (length = the shot's need) on signals sampled at ~4 fps from a 96 px wide decode:
- **motion energy**: mean abs luma difference between consecutive samples (ours, ~30 lines);
- **sharpness**: Laplacian variance (`quality.ts` already has it);
- **faces**: our MediaPipe BlazeFace worker (Apache-2.0, already lazy-loaded) on 3 frames per candidate;
- **exposure**: mean luma not too dark/clipped;
- **clip audio peaks**: RMS onsets (cheers, laughter) from Mediabunny `AudioBufferSink`;
- skip the first and last 0.4 s of the file (shaky start/stop, (I)).
Score = weighted sum, weights tuned on the test set (MUST 1). Output: window start + the **motion peak** time inside it (used in 4.2). Libraries checked: OpenCV.js (Apache-2.0) is ~8 MB for what is 150 lines here (I) → no; MediaPipe Image Embedder/Object detector (Apache-2.0) → LATER if the owner wants "find the product".

### 3.5 Audio: clip sound vs music
All in Web Audio `OfflineAudioContext` (built in, no library) → the existing `PreparedAudio` → AAC (`audioExport.ts`, unchanged).
- Clip sound on: music gain ramps to −12 dB over 150 ms before the shot and back after (ducking by shot, not by speech detection); clip peak-normalised to −3 dBFS.
- Clip sound off (default on music Reels): nothing to mix.
- No music + clip sound: clip audio only, silence between clips with 30 ms fades.
- Speech-aware ducking with YAMNet (reels-engine plan SHOULD) is shared later.
- Sync: clip audio is sliced by the same `in/out/speed`; 1× only for sound (at 0.5×/2× clip sound is muted, (I) simplest honest rule).

### 3.6 Memory, time and limits on a ₹12K Android (targets, to be proven in MUST 1)
| Item | Target / limit | Basis |
|---|---|---|
| Clips per template | ≤ 6 (≤ 4 when `navigator.deviceMemory ≤ 4`) | reels-v1 Part C; decoders are per shot, max 2 open |
| Used per clip | 0.6–5 s (shot length), source any length | Part C |
| Proxy | ≤ 1080×1920, 30 fps, ≤ 8 s, ~10 Mbps (≈ 1.2 MB/s) | spike B |
| Import time per clip (app, native) | ≤ 1.5× the window length (≤ 12 s for 8 s) | (I) hardware codecs; measure |
| Export, 20 s Reel, 4 clips + 4 photos | ≤ 2× length on S24, ≤ 4× on ₹12K | spike: a 1080p30 SDR clip (= proxy format) decode+draw+encode 56 fps at 4× (V) → ~11 s for 600 frames (I for a phone) |
| Peak memory | PSS ≤ 600 MB on a 4 GB phone; frames closed at once | B-042b saw 519 MB PSS on a 30 s Reel (V, feature doc) |
| Draft size | ≤ 6 × 8 MB ≈ 48 MB per draft; storage check before import | spike sizes (V) |
| Output | 1080×1920 (Reel/Story), 1080×1350 (carousel slide); never 4K | export.ts today |

### 3.7 Fallback ladder
1. App, native proxy works → full path.
2. App, native normalise fails (codec, disk) → web `Conversion` if SDR; else the slot message.
3. Website, SDR H.264/VP9/AV1 → web proxy; HEVC/HDR → "Use the app for this video" (Android web) / "Pick another or a photo" (others).
4. Export: clip frames come from proxies, so the H.264 ladder and rung B behave as today; a decode error mid-export retries that shot once from the proxy, then draws the poster frame for the rest of the shot and logs it (no silent black frames).
5. Firefox (MediaRecorder path, D-022): **no clips** (it has no frame-exact path); clip slots show the message. iOS: out of scope (no app).

---

## 4. Clips in the decision layer (`editPlan`, reels-engine plan §4)
- **Shot kinds:** `{kind: 'photo', slot, move}` | `{kind: 'clip', slot, in, out, speed, peak?, sound}`. `editPlan(song, recipe, len, shots, energy)` takes the shot list instead of a photo count; each clip carries `dur` (usable seconds) and `peak`.
- **Minimum shot length:** clip shots ≥ max(1 beat, 0.6 s, 18 frames); photos keep `MIN_SEG_FRAMES = 9`. A roll (B-048) never cuts *inside* a clip: rolls on a clip become Stutter/Freeze moves (SHOULD) or are skipped; accents inside a clip drive type/punch only ("accents ≠ cuts", rule 7).
- **Placement:** recipes mark slots `prefers: 'clip' | 'photo' | 'any'` (study B §5.1). Default policy: clips go to the **drop** and to **held** parts (hold before the drop, outro); photos take fast build cuts. With more clips than clip-preferring slots, clips take the longest shots first.
- **Length fit:** if a clip is shorter than its shot, the plan shortens the shot to the clip (merging the remainder into the next shot) or holds the last frame with Drift (≤ 0.3 s); never loops a clip silently in MUST.
- **Motion peak → beat:** the trim window is slid so `peak` lands on the shot's anchor (the cut for most shots, the drop frame for the drop shot): `in = peak − (anchorF − shotStartF)/30 × speed`, clamped inside the proxy. The user's manual trim wins and turns this off for that clip.
- **Tiers:** in the `calm` tier (unsure beats) clips simply play from their best window, cut on bars.
- **Moves that work on clips in MUST:** Cut, Punch, Reveal, Type-on-beat, Drift (slow zoom on the playing clip), transitions (all are draws over the slot). Clip-only moves (Ramp, Freeze, Rewind, Loop-a-moment) are SHOULD/LATER.
- **Tests:** add to the golden-plan set: 2 clips + 4 photos, clip shorter than shot, clip-only Reel, clip on the drop; invariants: clip shots ≥ 18 frames, no cut inside a clip, peak on anchor ±0 frames.

---

## 5. Phasing

### 5.1 MUST (≤ 5)
1. **Real-clip test set + gates + phone spike (S).** Set below (5.3), a `qa/clips.mjs` harness (the spike's box test on generated clips, committed; real clips local only, like reels-eval set B), and a one-hour phone run on the owner's S24 and one ₹10–15K phone: decode fps, import time, export time, PSS. Decides the deviceMemory clip cap and whether the web path is good enough for the website.
2. **Import + proxy + drafts (L).** Picker (image+video), probe, thumbnails/filmstrip, best-moment default window, native `normalize` (Media3, NATIVE_API 4, feature-detected like rung B), web `Conversion`, `media` store, sweep, storage check, honest messages, About licences unchanged (Media3/Mediabunny already listed).
3. **Clip shot in render, preview and export (L).** `FrameSource`, async `prepare` in `recordFrames` and the swipe/slide exporters, preview playback (≤ 2 decoders), static templates with a clip → video, carousel clip slide → MP4 slide in the share set, poster frame for "Save picture", Firefox gating. Gate: box test 0 wrong frames on every test clip, all of today's qa (exports, video, vrung, music-export, same.mjs 0 diffs for photo-only templates).
4. **Clips in `editPlan` + best moment (M).** Shot kinds, min length, placement by `prefers`, peak-to-anchor, golden plans. Depends on reels-engine MUST 4 (decision layer); until then a thin adapter on today's `compilePlan` (clip shots = cut segments ≥ 18 frames).
5. **Clip sheet + clip audio (M).** One bottom sheet per clip: filmstrip with the window box (snapped to the shot length), "Best moment" reset, Clip sound on/off, poster pick; mix + ducking (3.5); qa.md UI polish checklist; en + hi.

Sizes: 2 L + 2 M + 1 S. Order: 1 → 2 → 3 → (4, 5 in parallel). MUST 2's native part is the only new APK.

### 5.2 SHOULD / LATER
- SHOULD: speed 0.5×/2× and Ramp (time remap is one function in FrameSource) (S); Freeze on the drop/hit (S); Tile grid of ≤ 4 clips at 360p (M); Samsung slow-mo flattening (S); YAMNet speech-aware ducking (shared with reels-engine SHOULD) (S); clips on the website for HEVC where `canDecode` is true (S); persisted-URI drafts without the proxy copy (S).
- LATER: Rewind and Loop-a-moment (need backward decode or a frame cache); per-frame face tracking reframe; clips crossing carousel seams; background removal on video; 4K output; Firefox/iOS.

### 5.3 What ships when
| Release | Business | Personal |
|---|---|---|
| Business R1 (mockups now) | **photo-only** as planned (shovel-da lists "Reels made from video clips" as LATER); the Product Reel and Before/after recipes already mark one slot `prefers: 'clip'` so R1.1 needs no template rework | – |
| R1.1 (after MUST 1–3 + 5, with a thin MUST 4) | clip slot live on Product Reel ("in use" clip) and Before/after (process clip) | Reels wave V1 slots accept clips; Story/Status statics accept a clip |
| R1.2 | Offer and New in accept a clip | carousel clip slides; full `editPlan` placement and peak alignment |

### 5.4 Test set (real phone clips; local only unless CC-licensed) and pass gates
Clips (≥ 14): S24 1080p30 H.264 portrait · S24 4K60 HEVC HDR10+ · Pixel HLG HEVC · an iPhone clip received on WhatsApp (SDR H.264, re-encoded) and one sent as a document (HEVC, Dolby Vision) · ₹12K MediaTek phone 1080p30 · landscape clip · front camera · 60 fps · Samsung slow-mo (120/240) · low-light VFR · 3-min 1 GB clip · screen recording 1080×2400 · WhatsApp-forwarded 848×480 low bitrate · clip with no audio · a 1.5 s clip shorter than its shot. Plus the committed generated set from the spike (box-coded).
Gates:
- **Frame-exact:** 0 wrong frames on the box-coded set (CFR); ≤ 1 frame on VFR. Every export: exactly round(dur×30) frames, constant PTS (existing qa/video).
- **Orientation:** every real clip shows upright and unmirrored (corner marker or eye check).
- **HDR:** each HDR clip in the app proxy is not washed out or dark next to the phone Gallery's own SDR share (owner eye check + mean-luma within 15 % (I)).
- **A/V:** clip sound vs its picture within 1 frame; beats as today (±1 frame).
- **Time/memory:** 3.6 targets on S24 and the cheap phone; no OOM, no ANR; import never blocks the editor (spinner on the slot only).
- **Size:** ≤ 15 MB guard holds with clips (bitrate from videoBudget).
- **Regression:** photo-only templates byte-identical (same.mjs), all existing qa green, OTA bundle growth ≤ 30 KB (the decoder code is Mediabunny, already lazy).

---

## 6. Pre-mortem: "July 2027: clips are in, but people say video 'hangs' and Reels look broken"
| Why it happened | Fix now |
|---|---|
| We tested on synthetic and S24 clips; real ₹12K MediaTek files (HEVC, odd GOPs) stalled | MUST 1 test set with cheap-phone clips; native proxy so every clip is uniform before use |
| HDR clips looked grey/washed in the Reel and in IG | tone-map at import (Media3); web refuses HDR in v1; owner eye gate |
| Sideways videos | rotation baked into the proxy; orientation gate on every clip |
| Export took minutes with 4K/60 fps sources | proxies ≤1080p30; never decode the original during export |
| Drafts ate the phone's storage | proxies ≤ 8 s, ≤ 6 per draft, storage check, sweep; app keeps the URI |
| Too many decoders open → black frames or a crash on cheap phones | ≤ 2 decoders; Tile grid is SHOULD at 360p; deviceMemory cap |
| A cut landed in the middle of a clip's action | min clip shot length, no cuts inside clips, peak-to-anchor |
| Clip sound fought the song | muted by default on music Reels; ducking by shot when on |
| Preview played smoothly but export showed different frames | one FrameSource for both; exact box test in CI |
| The "upgrade a static post to a video" surprised people ("I wanted a picture") | the Save sheet says "Saves as a video (has a clip)" and offers "Save picture" with the poster frame |
| A carousel seam clip broke on IG | seam-crossing slots are photo-only by rule |
| Someone added ffmpeg.wasm "to handle more formats" and took on GPL | the licence decision is written here; review lint: no GPL deps (THIRD-PARTY list) |
| Clips shipped before the decision layer, so templates hand-coded clip timing | clip timing only via the plan adapter (MUST 4); "no frame arithmetic in draw()" lint (reels-engine plan) |

---

## 7. Owner questions (≤ 4, each with a recommendation)
1. **Business R1 ships photo-only, and clips arrive in R1.1 for Business and Personal together?** Clips need a new APK (native proxy) and two L-size packages; holding R1 for them delays the shop launch. **Recommend: yes**; R1's Product Reel and Before/after are designed with one clip-ready slot so R1.1 is a switch-on.
2. **Clip sound: muted by default in music Reels, on by default without music, one toggle per clip, music ducks when a clip speaks?** **Recommend: yes.**
3. **Drafts keep a trimmed copy of each clip (about 1 MB per second used, ≤ 8 s per clip, ≤ 6 clips: up to ~50 MB per draft)?** The app also remembers the original so the copy can be rebuilt; the website must keep the copy. **Recommend: yes**, with a storage check and a Settings line showing what drafts use.
4. **Website: clips only for standard (SDR H.264) videos, with "Use the app for this video" for HDR/HEVC ones; the app handles every phone video?** Web normalising of 4K/HDR is too slow or unproven (spike). **Recommend: yes.**

---

## Sources
- Spike (V): scratch harness, Mediabunny 1.66.5 `VideoSampleSink`/`CanvasSink`/`Conversion`, Playwright Chromium 158 headless; raw JSON kept in the DA scratchpad, not committed. API facts from `mediabunny/dist/mediabunny.d.ts` 1.66.5 (`hasHighDynamicRange`, `computeFrameRateMetrics`, `drawWithFit`, `Conversion` trim/width/height/fit/rotate/frameRate/keyFrameInterval/forceTranscode).
- Instagram carousels, 20 mixed items, ≤60 s per video: [MacRumors 2024-08](https://www.macrumors.com/2024/08/08/instagram-20-photos-carousel-posts/) · [Sprout Social mixed-media help](https://support.sproutsocial.com/hc/en-us/articles/42017616974349-Instagram-Mixed-Media-Posts) · [Storrito](https://storrito.com/resources/how-instagrams-20-slide-carousels-work-and-what-the-new-limits-are/)
- YouTube Shorts up to 3 min, photos allowed: [YouTube Help 15424877](https://support.google.com/youtube/answer/15424877?hl=en) · [Create Shorts 10343433](https://support.google.com/youtube/answer/10343433?hl=en)
- WhatsApp Status 90 s: research/shovel-da.md §8 (V there).
- Media3 Transformer trim, transmux on matching format, Presentation scale, rotation: [Transformations](https://developer.android.com/media/media3/transformer/transformations) · HDR→SDR tone-map (OpenGL API 29+, MediaCodec API 31+, throws if unsupported): [Tone mapping](https://developer.android.com/media/media3/transformer/tone-mapping)
- Android Photo Picker (images + videos, duration filter, HDR video transcoding, persistent access, backport to API 19): [Photo picker](https://developer.android.com/training/data-storage/shared/photo-picker)
- HEVC in Chrome/WebCodecs is hardware-only on Android: [blink-dev HEVC thread](https://mail-archive.com/blink-dev@chromium.org/msg12975.html) · [Intent to Ship H26x](https://groups.google.com/a/chromium.org/g/blink-dev/c/YJ1QijNiHeM)
- FFmpeg licensing (x264 ⇒ `--enable-gpl`): [FFmpeg LICENSE](https://ffmpeg.org/doxygen/8.0/md_LICENSE.html) · [FFmpeg general](https://www.ffmpeg.org/general.html)
- WebView file chooser contract: [WebChromeClient.FileChooserParams](https://developer.android.com/reference/android/webkit/WebChromeClient.FileChooserParams)
- In-repo: features/webcodecs-export.md (Mediabunny MPL-2.0 pin), b042-slow-path.md (Media3 1.10.1 Apache-2.0, 519 MB PSS), reels-v1.md Part C, music.md, reels-engine plan 232a37a §4, study B §3.6/§5.1.

## Appendix: reproduce the spike
Scratch only. `npm i mediabunny@1.66.5`; clips from ffmpeg: `testsrc2` overlaid with a 160 px centre box `geq=lum=16+mod(N\,16)*14` (frame mod 16), H.264/HEVC/High10 variants, `-display_rotation 90` for phone-style rotation, a `setpts` jitter for VFR. Serve a page on an `https://` Playwright route (WebCodecs needs a secure context; on `http://` `VideoDecoder` is undefined and Mediabunny reports `canDecode=false`), load the clip with `setInputFiles`, decode with `VideoSampleSink.samplesAtTimestamps`, draw with `drawWithFit`, read the box's grey level back, compare with `floor(t × fps) mod 16`. Throttle with CDP `Emulation.setCPUThrottlingRate`.
