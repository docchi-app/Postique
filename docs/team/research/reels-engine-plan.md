# Reels engine plan: music that drives the edit, for any song

Status: Plan DA (independent), 2026-12-19, for lead #13. Branch `da/reels-engine`. PLAN ONLY: no app code.
Inputs: START/INDEX, features/music.md, music-r1.md, music-w3.md, b048-beat-hits.md, b050-auto-hits.md, business.md, research/shovel-da.md (§9.2, §9.4, §9.7),
study B (`origin/study/reels-design`), study C (`origin/study/music-engine` 1cb1a58), app code read-only: `src/music/*`, `src/engine/beat/*`, `scripts/hits-eval.mjs`.
Marks: **(V)** = verified (primary source, licence file, or my own measurement in this study). **(I)** = inference or estimate.

## TL;DR
1. **Our beat finder fails on real songs.** I ran it on 24 real CC-licensed songs (vocals, trap, dub, blues, acoustic, Indian folk percussion, plus a tempo change, a bad-quality copy and a 12 s clip). It agreed with Beat This! (MIT) only **0.46 F** on average, against 0.87 for Beat This! small. librosa, an unrelated tracker, also sided with Beat This! (0.68) over us (0.41). On our own 8 synth tracks we look fine (beat F 0.71–1.00), which is why this never showed up. Its confidence number does not predict when it is wrong (a confidence of 5.6 came with F 0.29). (V, spike §2)
2. **Adopt Beat This! small as the beat and downbeat engine.** It is MIT, code and weights (V). It is 2 M parameters, 10.3 MB as ONNX and **4.5 MB as int8 (2.0 MB gzipped)**. int8 agrees with the full model at 0.99 F (V). Under onnxruntime-web WASM on one 2.3 GHz Xeon core it needs **3.2 s per 30 s of audio** (V). On a ₹12K phone I expect about 8–12 s per 30 s (I), so it analyses the chosen window, not the whole song.
3. **Keep our DSP as the instant first pass and the fallback.** It takes 0.15 s for 4 min in Node (V). It gives the waveform, energy, a first guess and the hits code (B-050). The model refines the result in the background, and the result is cached per song.
4. **Reject:** Essentia/Essentia.js (AGPL, and its models are CC BY-NC-ND), madmom models (CC BY-NC-SA), aubio (GPL), GSAP (Webflow's terms can be revoked, and there is a no-code-animation competitor clause), and Theatre.js studio (AGPL). All (V). all-in-one (MIT) is too heavy for a phone; use it only offline, to pre-label truth.
5. **The missing piece is a decision layer, not more analysis.** It is one pure function, `editPlan(SongMap, recipe, length, photos, energy)`, which returns cuts, holds, accents, the drop moment, the loop point and a transition per cut. Templates read it through a richer `BeatClock` (study B's grammar) and stop hand-coding timing. It degrades by confidence: full arc, then beat grid, then a calm bar grid.
6. **Animation: write our own small move library** (about 300–500 lines over `draw.ts` easings) plus `bezier-easing` (MIT, 0.5 KB gzipped). No timeline library: none is smaller than what we need, and frame-exact seeking is already ours.
7. **MUST (5):** test set and gate → SongMap v2 → beat model in a Worker → decision layer and clock → best-window pick plus the 3 Business Reels on the plan. About 2 L + 3 M in all.
8. **Owner:** allow a one-time download of about 6 MB, cached, for smart sync on My songs. Lend 15–20 of your own songs (Bollywood, devotional, Punjabi) for a local test that is never committed.

---

## 1. What "works with ANY music" means for us

### 1.1 The promise, per source
| Source | Today | Promise we can keep | Why |
|---|---|---|---|
| Postique beats (`music/v1`, 8 tracks) | exact maps (beats, sections, drop, hits) | **exact**: every arc lands | we made the audio (V) |
| My songs (any file) | DSP beats, B-050 hits | **"right or calm, never wrong"**: cuts on real beats and the drop when we are sure; a steady, deliberate calm edit when we are not | spike §2: the DSP is wrong on about half of real songs (V); the model is right on most (I, GTZAN 88.8 F for small (V, paper)) |
| Trending (later, D-049) | – | tempo-only, approximate | Apple terms: no sync, no analysis (V, music.md) |

The trap to avoid is a confident wrong cut. A cut that lands half a beat off reads as broken; a calm cut every bar reads as a style. So "works with any music" = (a) right on the large majority, (b) **knows when it is unsure** and picks a simpler edit, (c) never stalls the editor.

### 1.2 The hard cases and what we do with each
| Case | What happens in analysis | What the edit does |
|---|---|---|
| Steady pop/EDM/trap/Punjabi | model beats + downbeats, reliable (V spike) | full arc: build, drop, loop |
| Bollywood with a rubato intro (alaap, no pulse) | model activation weak in the intro, strong once the rhythm enters (I; Beat This! works frame by frame, with no fixed-tempo assumption (V, paper: no DBN)) | free span = Drift + Holds, first cut on the first confident downbeat; the default window starts after the rubato |
| Tempo change, accelerando (garba, qawwali, live) | model follows it (V spike: 0.91 F on our tempo-change file); our DSP does not (one global tempo, 0.30 F) (V) | beat list is followed as given (plan.ts already does; `beatTime` uses the list) |
| Devotional, speech over music, katha | weak and irregular beats | speech-heavy → bar grid at most, or "calm" recipe; SHOULD: YAMNet `Speech`/`Singing`/`Chant`/`Mantra` classes (V, class map) to detect it |
| Lo-fi, ambient, no drums | low activation | calm recipe (cuts on bars or phrases), no hits |
| Very short clips (< 15 s) | DSP fails (F 0.06 on a 12 s clip) (V); model fine (1.00) (V) | model path, Short only |
| Bad quality (8 kHz, noisy, low bitrate) | both survived our degraded file (DSP 0.99, model 1.00 vs the reference) (V, one file only) | normal |
| Acapella / no beat at all | all trackers disagree (V) | low confidence → calm recipe |
| Indian folk percussion (irregular metre) | all three trackers disagree (Karnataka file, F 0.18–0.48) (V) | low confidence → calm recipe; this is the class we must measure on the owner's songs (Q2) |

### 1.3 Time budget per song (cheap Android phone)
| Step | Where | Budget | Basis |
|---|---|---|---|
| Decode + DSP envelope + hits (today) | Worker | ≤ 2 s for 4 min | 0.15 s in Node per 4 min (V); a phone is maybe 5–10× slower, plus decode (I) |
| Beat This! small int8 on the chosen 30–60 s | Worker, WASM, 1 thread | ≤ 25 s, in the background, while the user adds photos | 3.2 s per 30 s chunk on a Xeon core (V); a phone ≈ 2.5–4× slower (I) |
| Whole song with the model (for the "best window" pick) | – | no: a 4 min song = 8 chunks ≈ 60–100 s on a cheap phone (I) | the pick uses the cheap DSP features over the whole song; the model only confirms the top 1–2 windows |
| Native (ONNX Runtime Android, multi-thread) | APK | SHOULD; expect 3–5× faster than 1-thread WASM (I) | needs NATIVE_API bump |

WASM threads need `crossOriginIsolated` (COOP/COEP headers). GitHub Pages cannot set them, and the Capacitor WebView may not either (I), so **plan for one thread**.

---

## 2. Spike: what I measured (scratch only, nothing committed)
Setup: Beat This! v1 (pip `beat-this`), PyTorch CPU, onnxruntime 1.x (Python), onnxruntime-web 1.31.1 in Node, librosa, mir_eval. The app's own analysis was run through `src/music/analyse.ts`, bundled exactly as `scripts/hits-eval.mjs` does. The real songs are 21 ccMixter tracks (CC BY 3.0, downloaded to scratch only) plus 3 variants made with ffmpeg: a tempo change (+18 % at 40 s), a bad-quality copy (8 kHz, 24 kbps, pink noise) and a 12 s clip. Only the first 240 s were used. There is no human ground truth for the real songs, so the reference is **Beat This! final (78 MB)**, and **librosa** is an independent cross-check. Treat the real-song numbers as agreement, not accuracy.

**A. Our 8 library tracks vs their exact maps (true ground truth) (V)**
| Track | DSP beat F / downbeat F | Beat This! small beat F / downbeat F |
|---|---|---|
| Desi Swag 104 | 0.96 / 0.96 | 0.99 / 0.96 |
| Dhol Bounce 124 | 0.99 / 0.97 | 0.99 / 0.97 |
| Chai Break 90 | 0.80 / 0.96 | 0.99 / 0.96 |
| Monsoon Window 92 | 0.85 / 1.00 | 0.97 / 0.88 |
| Rooftop Tabla 94 | 0.98 / 1.00 | 0.99 / 0.96 |
| Baraat Trap 145 | 0.94 / 0.81 | **0.66** / 0.80 (half tempo: 72.5) |
| Neon Drop 126 | **0.71** / 0.82 | 0.99 / 0.97 |
| Kirtan Rush 112 | 1.00 / 1.00 | 0.99 / 0.97 |

Read: on clean synth tracks both work, and the model has a half-time error on trap (a metrical-level choice that a tempo prior fixes; see MUST 3). This set is too easy to choose an engine with. That is the core QA lesson.

**B. 24 real songs: agreement with Beat This! final (V)**
| | DSP (ours) | Beat This! small | librosa |
|---|---|---|---|
| mean beat F vs reference (23 songs, without the acapella) | **0.46** | 0.87 (inflated: same model family as the reference) | 0.68 (vs reference), 0.41 (vs DSP), 24 songs |
| AMLt (any metrical level, continuity) | 0.41 | 0.78 | – |
| downbeat F | 0.21 | – | – |
| songs with F < 0.6 | 17 of 24 | 3 of 24 (acapella, Karnataka folk percussion, a 68-BPM hip-hop track) | – |
| tempo-change file | 0.30 (stays at 102 BPM) | 0.91 | 0.42 |
| 12 s clip | 0.06 | 1.00 | 1.00 |
| DSP `conf` vs correctness | no link: conf 5.59 → F 0.29; 2.78 → 0.29; 1.21 → 0.61 | – | – |

The DSP mostly fails by **tempo ratio** (3:2, 4:3, 2:1: e.g. 150 read as 102, 136 as 92) and by **phase drift** later in long songs. It has one global tempo and a 115 BPM prior. Tuning it would mean re-inventing what the model already does.

**C. Model size and speed (V)**
| Variant | File | gzip | 30 s chunk, 1 thread |
|---|---|---|---|
| Beat This! small fp32 ONNX (opset 17, dynamic T) | 10.3 MB | 8.0 MB | 1.08 s ORT native; **3.20 s ORT-web WASM** |
| small int8 (dynamic quantisation) | **4.5 MB** | **2.0 MB** | 3.49 s WASM (no speed gain) |
| int8 vs fp32 beats, 8 real songs | – | – | 0.987 mean F (0.96–1.00) |
| ORT-web runtime `ort-wasm-simd-threaded.wasm` | 14.8 MB | 3.8 MB | – |
| PyTorch export → ONNX vs PyTorch | exact (F 1.00 on 8 songs) | | |

The model input is a 128-band log-mel spectrogram at 22.05 kHz, hop 441 (50 fps), 30 s chunks (V, paper). We compute it in the Worker; an FFT of 1024 at 50 fps is cheap (I).

---

## 3. Music understanding pipeline (what, which library, licence)

### 3.1 Candidates evaluated
| Library / model | Does | Licence (code / weights) | Size, speed | Verdict |
|---|---|---|---|---|
| **Beat This!** (CPJKU, ISMIR 2024) | beats + downbeats, no DBN, any tempo | **MIT / MIT** (V, LICENSE + README "code and the published model weights"); README warns that some *training* data is copyrighted, "up to the user to assess" (V) | small: 2 M params, 8.1 MB ckpt; GTZAN beat F 88.8, downbeat 77.2 (V, paper Table 2) | **ADOPT (small, int8, ONNX)** |
| Our DSP (`detect.ts`, `hits.ts`) | envelope, tempo, beats, hits | ours | 0.15 s / 4 min | **KEEP** as pass 1, fallback, energy, hits; demote its beats |
| all-in-one (mir-aidj, `allin1`) | beats, downbeats, functional sections (intro/verse/chorus…) | MIT (V, LICENSE) | needs Demucs source separation + NATTEN; 10 songs (33 min) in 73 s on an RTX 4090 (V) | **offline only**: pre-label test truth and library sections. Not on the phone |
| BeatNet (2021) | online beats/downbeats/metre | CC BY 4.0 (V, LICENSE) | older, below Beat This! (I) | no (no gain, odd licence for code) |
| madmom | classic beat/downbeat (DBN) | code BSD, **models CC BY-NC-SA 4.0** (V, LICENSE) | – | **reject** (non-commercial models) |
| Essentia / Essentia.js | everything (RhythmExtractor, TempoCNN…) | **AGPL-3.0** or paid; **models CC BY-NC-ND 4.0** (V, essentia.upf.edu) | – | **reject** (or buy a licence: not worth it) |
| aubio | onsets, tempo | **GPL-3.0+** (V) | – | **reject** |
| web-audio-beat-detector | tempo guess | MIT (V) | tiny | no (tempo only; same weakness as our DSP) (I) |
| Meyda | JS features (RMS, flux, chroma, MFCC) | MIT (V, npm) | ~small | optional; we can also write the 3 features we need in ~100 lines |
| librosa (Python) | features, beat_track, segmentation | ISC (I) | – | dev tools and offline truth only |
| YAMNet via MediaPipe Audio Classifier | 521 AudioSet classes incl. Speech, Singing, Chant, Mantra, Rapping, Music (V, class map) | Apache-2.0 (V, model card) | 4.1 MB tflite (V) | **SHOULD**: vocal/speech presence |
| TF.js / LiteRT | runtimes | Apache-2.0 (I) | – | ORT-web is enough; LiteRT for YAMNet only |
| ONNX Runtime (web + Android) | runtime | MIT (I) | web wasm 3.8 MB gz (V) | **ADOPT** |

### 3.2 The pipeline: SongMap v2, one record per song, one schema for library and My songs
```
pass 1 (DSP, instant, whole song)     pass 2 (model, background, window)      decide (pure)
decode → envelope e/low/hi ─────────► mel 128 @50 fps → Beat This! small ──► beats, downbeats (window)
        → bar energy, onsets, hits      (30–60 s around top candidate)       → tempo curve, confidence
        → chroma per bar (new)                                               → sections, drop(s), hits re-run
        → candidate windows                                                  → best Short/Long windows
```
| Layer | Method | Source | Confidence signal |
|---|---|---|---|
| beats / downbeats | Beat This! small int8, peak picking (its "minimal" post-processor) | model | mean peak activation + regularity of beat gaps (CV) over the window; calibrate on the test set (I) |
| tempo / metrical level | median gap, then fold into **70–150 BPM by default** with a per-recipe preference (a trap edit may want 145; a cut every beat at 145 is 0.41 s, so the recipe should choose "half") | derived | agreement between the DSP and the model at some ratio (1, 2, 3/2) is a cheap extra check (I) |
| onsets / hits (roll, drop) | keep B-050 `hits.ts`, but feed it **model beats/downbeats**: its drop rules work on downbeats, and today the downbeats are wrong on most real songs (downbeat F 0.21) | ours | existing rules; MIN_CONF is replaced by model confidence |
| energy curve | bar-level loudness from the existing envelope (low band + broadband) | ours | – |
| sections | bar-synchronous features (energy, low-band, chroma) → novelty (Foote checkerboard on the self-similarity matrix) → boundaries snapped to 4/8-bar phrases → role by energy rank and jump: intro, build, drop/chorus, break, outro | new, about 150 lines (I) | boundary novelty height |
| chorus / hook | the most-repeated 8–16-bar block in the chroma self-similarity (thumbnailing) | new | repeat score |
| vocal presence | SHOULD: YAMNet frames (0.96 s) → Speech / Singing ratios per bar | MediaPipe | class score |
| best Short/Long window | score every downbeat start: drop at +2–5 s (Short) or a build into the drop (Long), energy, model confidence (pass 2 confirms the top 1–2), no window that starts in rubato | new | score margin |

Kept from our code: decode and streaming (`section.ts`, `beat.worker.ts`), the envelope, `hits.ts`, `hookOf` (replaced by the window score), the IndexedDB queue and migration pattern (`mine.ts`, hitsV). Replaced: `detect()`'s beat/phase/downbeat as the source of truth (it stays the instant guess and the fallback). Library tracks: their maps stay the truth; SongMap v2 for them is built offline from the map (sections exist), so phones never analyse them.

Caching: key = file content hash (first 1 MB + size + duration) + `analyserV`. Store SongMap v2 (about 10–30 KB) in IndexedDB beside the My-song record. Bumping `analyserV` re-analyses lazily at idle, one song at a time (the B-050 pattern).

---

## 4. Decision layer ("knows where to cut and what to animate")

### 4.1 Shape
```ts
editPlan(song: SongMap | null, recipe: Recipe, len: ReelLen, photos: number, energy: 'calm'|'normal'|'wild') → EditPlan
EditPlan = { tier: 'arc'|'grid'|'calm', frames, beatFrames, parts: Part[] /* hook, build, hold, drop, break, outro */,
             cuts: {f, kind: 'grid'|'roll'|'drop'|'phrase', shot}[], accents: {f, kind}[], holds: [f0,f1][], dropF?, loopF,
             transitions: Concrete[] /* per cut, by part */ }
```
It is pure, deterministic and memoised (like `planFor`). It compiles down to today's `BeatTiming` plus parts, so `beatClock` keeps working, and study B's additions (`part`, `energy`, `hit`, `bar`, `phrase`, `toNext`) come from it.

### 4.2 Rules (data, small, tested)
1. **Tier by confidence.** `arc` needs beats and a drop with confidence ≥ T1. `grid` has sure beats but no drop: build by position (study B's no-music arc). `calm` has unsure beats: cut every bar or every 2 s, with no hits, Drift plus Holds, and a soft transition policy. Thresholds T1 and T2 come from the test set (MUST 1).
2. **Cut density follows energy.** Per part: intro or break → bars; build → beats (or half bars at > 130 BPM); roll → hits (B-048, thinned to ≥ 9 frames); drop → the recipe's density step. Cap: 1 major event per beat and 1 big event per bar (study B §2.2).
3. **The drop is sacred.** `dropF` = the song's drop inside the window, else the arc position. The recipe names its drop bundle; nothing else in the Reel uses that bundle.
4. **Hold before the drop.** 1 beat (Short) or 2 (Long) with Drift only, if the song has a lull there (energy dip) or a roll (it then becomes a Stutter span).
5. **Hook in frame 0.** The window starts on a downbeat; frame 0 is the recipe's hook shot (already moving). The window never starts in a rubato or calm part when a better one exists.
6. **Loop.** The window length is whole bars. `loopF` = the last bar, where the recipe mirrors frame 0. The audio ends on a bar line with the existing 300 ms fade.
7. **Accents ≠ cuts.** Snare or onset accents inside a held shot drive Punch and Type, never extra cuts.
8. **Transitions by part, not by index.** This replaces `autoFor`'s `(ci×7+3)%4`: intro {fade, slide, cut}, build {cut, zoom}, roll {cut, glitch}, drop = signature, break {fade}. Energy (calm/normal/wild) shifts the policy by one step (study B's owner question 2).

A **Recipe** is about 20 lines of data per template (parts per length, densities, drop bundle, transition policy, loop rule). It is the "music" part of study A's TemplateDoc later (D-064), but it is needed now for the 3 Business Reels.

### 4.3 Open-source auto-edit to adopt?
I found no open-source library that turns a beat/section analysis into edit decisions for templates (I). Editors leave "which beat matters" to a human (study B §2.1). auto-editor cuts silence, which does not apply here (I). Remotion is a video framework and has its own company licence terms (I; check before any use). So: **write the small rules layer**. It is the product's core, it is small (about 300–400 lines plus tests), and it must be deterministic for golden tests. Borrow the *ideas*: Foote novelty for sections, thumbnailing for the hook, B-048 thinning.

### 4.4 Tests
- Unit tests: `editPlan` over synthetic SongMaps (no drop, drop at 1 s, drop at the window end, tempo 60/180, rubato head, calm tier). They check invariants: ≥ 9-frame segments, exactly one drop bundle, nothing after `loopF` except the seam, frame 0 not static, cuts on beat frames ±0, the same input giving the same output.
- Golden plans: the 8 library tracks × 3 Business recipes × Short/Long, as committed JSON. A diff fails qa, and changes go through review.
- Golden renders: 6-frame strips per golden plan (`design/*` branch, D-057).

---

## 5. Animation layer
| Option | Licence | Size (full pkg, min / gz, bundlephobia) | Frame-exact seek | Verdict |
|---|---|---|---|---|
| Own move library over `draw.ts` easings (`easeOut`, `easeBack`, `easeInOut` exist) | ours | about 300–500 lines (I) | yes: pure f(t) | **ADOPT** |
| bezier-easing | MIT (I) | 0.8 KB / 0.5 KB (V) | yes | **ADOPT** (CSS-style curves for designers) |
| GSAP 3.15 | Webflow "Standard No Charge" licence: free and commercial, but Webflow may revoke or modify it, and it bars products that let users "create visual animations without code" in competition with Webflow (V, licence text via mirrors + Webflow blog) | 70.6 / 27.4 KB (V) | seekable timelines, but global-ticker design | **reject** (licence risk for a template app; not needed) |
| anime.js | MIT (V) | 130.7 / 45.6 KB (V) | seekable | no: DOM-first, large for what we use |
| Motion (motion.dev) | MIT (I) | 205 / 72 KB (V) | DOM/React-first | no |
| popmotion | MIT (I) | 15.4 / 6.7 KB (V) | `interpolate`/easings are pure | optional; not needed |
| Theatre.js | core Apache-2.0, **studio AGPL-3.0** (V, npm) | core 100 / 31 KB (V) | yes | no |
| lottie-web | MIT (I) | 306 / 77 KB (V) | `goToAndStop(frame)`, canvas renderer | LATER, only as a designer asset format for overlays (stickers, sparkles); render cost on cheap phones must be measured |

Determinism rule (as today): every move is `f(clock, params) → draw`, computed from absolute frame time and never accumulated; no `ctx.filter`; same input → same pixels (qa/same-style check).

---

## 6. Architecture and phasing

### 6.1 What runs where
| Piece | Web (OTA) | Native (APK) |
|---|---|---|
| decode | Mediabunny + AudioDecoder (today) | same (WebView) |
| DSP pass 1 + hits | Worker (today) | same |
| Beat This! small | Worker + onnxruntime-web WASM, 1 thread, lazy chunk; model + runtime fetched on first My song (≈ 2.0 + 3.8 MB gz), cached by the service worker (not in the OTA bundle) | SHOULD: ONNX Runtime Android plugin (NATIVE_API bump), same model file |
| YAMNet (SHOULD) | MediaPipe Tasks audio (web) | same |
| editPlan, clock, moves | main thread, pure | same |
| library SongMap v2 | built offline from maps (`scripts/`), shipped in `music/v1` maps | – |

**Fallback ladder:** model not downloaded yet, offline, or failed → DSP beats → **calm tier** unless DSP and model agree (B-050's "when unsure, no hits" rule, now with a real confidence). The editor never waits: it shows the DSP plan at once and swaps in the model plan when ready, but **only before the user's first preview play of that song** (no jumping cuts mid-edit, the B-050 S3 rule). Saved drafts keep their plan version.

### 6.2 QA: the gate that decides everything
- **Test set A (committed, public-safe):** the 8 library tracks (exact truth), B-050 negatives (`qa/fixtures/hits`), and about 15 CC BY / CC0 real songs (ccMixter, FMA; attribution in a CREDITS file; pick ones that allow redistribution and keep the total under about 25 MB, or commit only labels plus a fetch script). Truth: Beat This! final + librosa pre-labels, **hand-corrected** in a click-track listening page. Drops and sections are labelled by hand (all-in-one pre-labels offline).
- **Test set B (owner's songs, never committed):** 15–20 real Indian songs (Bollywood with alaap, Punjabi, devotional/aarti, garba (tempo change), lo-fi Hindi, a katha with music). It runs locally with `node scripts/reels-eval.mjs <dir>` (the `hits-eval` pattern). Labels are stored as JSON with a song fingerprint only.
- **Metrics:** beat F (±70 ms), AMLt, downbeat F; drop hit rate (within 1 beat); window pick: "drop within 2–5 s of a Short start"; **wrong-confident rate** = arc or grid tier chosen while beat F < 0.8 (the metric that matters most, **target ≤ 5 %**); time per song on the owner's phone.
- **Gate (proposed):** set A beat F ≥ 0.85 and wrong-confident ≤ 5 %; set B reported to the owner song by song; golden plans and renders unchanged unless a change is reviewed.

### 6.3 Scope: MUST (≤ 5), SHOULD, LATER
Order: R1 serves the 3 Business Reels first. They use Postique beats (commercial-safe, exact maps), so MUST 3–5 deliver them without waiting for MUST 2. Personal Reels and My songs follow.

**MUST**
1. **Test set + eval harness + listening/labelling page (M).** Sets A/B, metrics above, `scripts/reels-eval.mjs` running the phone's exact code (like hits-eval), and a committed baseline report of today's DSP. This decides T1/T2 and proves the swap.
2. **Beat model in the Worker (M).** Beat This! small int8 ONNX + onnxruntime-web (lazy, cached), mel in the Worker, windowed analysis, tempo folding, confidence; hits.ts fed by model downbeats; DSP kept as pass 1 and fallback; `analyserV` migration at idle. Acceptance: set A gate, under 25 s on the owner's phone for a 60 s window, no editor stall.
3. **SongMap v2 + sections + best window (M).** One schema for library and My songs; offline builder for `music/v1`; bar energy, novelty sections, hook, Short/Long window scores; replaces `hookOf` as the default section start (study B MUST 2).
4. **Decision layer + clock (L).** `editPlan` with tiers, parts, holds, drop, loop, transition policy by part; `BeatClock` gains part, energy, hit, bar, phrase and toNext; unit and golden tests. `autoFor` is replaced; old templates compile to identical frames when given the "legacy" recipe (byte-for-byte qa).
5. **Move library v1 + the 3 Business Reels on recipes (L).** Drift (velocity), Punch, Reframe, Flashframe, Hold, Reveal (wipe), Type-on-beat, Drop bundle, Loop seam, plus `bezier-easing`. Product Reel (§9.2), Before/after (wipe on the bar-2 downbeat, §9.7) and Offer (roll-up on the first downbeat, sheen on the drop or 1.2 s, §9.4) consume `editPlan`. Lints: hook, ≤ 1.5 s without an event, one drop, loop seam diff.

**SHOULD**
- ONNX Runtime Android native analysis (APK, NATIVE_API 4) if phone timings miss the budget (M).
- YAMNet speech/singing per bar → "speech-over-music" calm recipe and vocal-entry accents (B-051 item) (S/M).
- Energy control (Calm | Normal | Wild) replacing the Transitions row (study B owner question 2) (S).
- Port beatdump, flashcut, countdown (countdown's reveal on the drop) and Season-1 Reels to recipes (S each).
- Section picker shows cut ticks, the drop and the "best" box (S).
- Whole-song model pass at idle on Wi-Fi + charging, so the window pick is model-confirmed (S).

**LATER**
- Clip moves (study B Part C), Lottie overlays, a per-song "cuts on hits" toggle, trending tempo-only, a learned window picker from usage, chord/key-aware colour.

Rough total: MUST ≈ 2 L + 3 M. MUST 1 and 3 can run in parallel; MUST 4 and 5 build on 3 (library maps first), and MUST 2 slots in for My songs.

---

## 7. Pre-mortem: "June 2027: Reels still feel like slideshows, and cuts land wrong on half of My songs"
| Why it happened | Fix now |
|---|---|
| We tuned on our own 8 synth tracks, which every tracker passes (spike A) | MUST 1 first. Set B (owner's Indian songs) is reported song by song before any claim |
| The model shipped, but its confidence was never calibrated, so wrong songs still got full arcs | wrong-confident rate is the headline metric (≤ 5 %); the calm tier is the default when unsure |
| Half-time or double-time picks (trap at 72, a ballad at 160) made cuts feel slow or frantic | tempo folding + a per-recipe preferred range; DSP/model ratio check |
| The model download failed on 2G/3G or was blocked, so users silently got the old DSP | fallback = **calm** tier, not DSP-confident arcs; show "Smart sync ready" only when it is; prefetch on Wi-Fi |
| Analysis took 90 s on cheap phones, so people left before it finished | window-only analysis, instant DSP plan, never block; native path as SHOULD with a measured trigger |
| The decision layer existed, but templates kept hand-coding timing in `draw()` | recipes are mandatory for new Reels; lint "no frame arithmetic in draw()" in review; golden plans |
| Every Reel used the same bundle and pace, so they still felt templated | recipes differ in parts, density, drop bundle and look; study B's "own look per Reel" |
| The drop fell outside the user's window | best-window scoring + the picker shows the drop |
| Bollywood alaap/rubato starts made the first 3 s chaotic | the window never starts in a low-confidence span; calm span rules |
| Business owners used Bollywood songs and got muted (copyright) | Business Reels default to Postique beats; My songs show a one-line warning on Business |
| A licence surprise (training data, GPL in a transitive dep) | a THIRD-PARTY licences file for vendored models and runtimes (like `.claude/skills/README`); legal note on Beat This! training data in the owner questions |
| Mid-edit re-analysis changed cuts under the user | swap plans only before the first play; drafts store the plan version |

---

## 8. Owner questions (≤ 4, each with a recommendation)
1. **A one-time download of about 6 MB (model 2 MB + runtime 3.8 MB, gzipped) for "smart sync" on My songs, cached for good?** Without it, cuts on real songs are wrong about half the time (spike). **Recommend: yes.** Fetch it on the first My song (or on Wi-Fi in the background), and use the calm edit until it is ready.
2. **Will you lend 15–20 of your own songs for a local test that is never uploaded or committed?** (Bollywood with an alaap intro, Punjabi, aarti/bhajan, garba, Hindi lo-fi, a katha with music.) Public test music has no Indian film songs, and this is the case we cannot measure without you. **Recommend: yes**, run with `node scripts/reels-eval.mjs`.
3. **When the app is unsure about a song, is a calm, steady edit (a cut every bar, no drop effects) OK instead of guessing?** **Recommend: yes.** A wrong cut looks broken; a calm cut looks intended.
4. **Beat This! code and weights are MIT, but the authors note that some training data is copyrighted ("up to the user to assess").** Do we accept that, as most apps shipping open models do? **Recommend: yes**, with a one-line credit in About, and the lead asks a lawyer during the pre-launch legal pass (the same pass as the AAC/LGPL note from S2).

---

## Sources
- Beat This!: [README + licence](https://github.com/CPJKU/beat_this) (MIT, code and weights; model sizes; training-data note) · [paper, Table 2, input spec](https://arxiv.org/html/2407.21658v1) · [community ONNX export notes](https://huggingface.co/musetric/beat-this-onnx) (WASM ≈ 12× WebGPU wall clock)
- all-in-one: [repo, LICENSE MIT, speed](https://github.com/mir-aidj/all-in-one) · [paper](https://arxiv.org/pdf/2307.16425v1.pdf)
- madmom: [LICENSE (code BSD, models CC BY-NC-SA 4.0)](https://github.com/CPJKU/madmom)
- Essentia: [licensing (AGPL or commercial)](https://essentia.upf.edu/licensing_information.html) · [models licence (CC BY-NC-ND 4.0, TempoCNN AGPL-derived)](https://essentia.upf.edu/models/LICENSE)
- aubio: [aubio.org (GPL)](https://aubio.org/) · [vamp plugins note "not MIT or BSD"](https://aubio.org/vamp-aubio-plugins/)
- BeatNet: [repo LICENSE CC BY 4.0](https://github.com/mjhydri/BeatNet)
- web-audio-beat-detector: [LICENSE MIT](https://github.com/chrisguttandin/web-audio-beat-detector)
- YAMNet / MediaPipe: [model card, Apache-2.0, 4.13 MB](https://huggingface.co/litert-community/MediaPipe-AudioClassifier-YAMNet) · [audio classifier guide](https://developers.google.com/edge/mediapipe/solutions/audio/audio_classifier) · [class map](https://github.com/tensorflow/models/blob/master/research/audioset/yamnet/yamnet_class_map.csv)
- ONNX Runtime Web: [deploy guide](https://onnxruntime.ai/docs/tutorials/web/deploy.html); wasm sizes measured from npm onnxruntime-web 1.31.1
- GSAP: [standard licence](https://gsap.com/community/standard-license/) · [Webflow: GSAP free](https://webflow.com/blog/gsap-becomes-free) · [licence text mirror](https://scancode-licensedb.aboutcode.org/gsap-standard-no-charge-2025.html)
- Bundle sizes: bundlephobia API (gsap 3.15.1, animejs 5.1.0, motion 15.0.3, popmotion 11.0.5, bezier-easing 3.2.0, lottie-web 5.13.0, @theatre/core 0.7.2); licences from the npm registry (@theatre/core Apache-2.0, @theatre/studio AGPL-3.0-only, meyda MIT) and [anime LICENSE](https://github.com/juliangarnier/anime)
- Test audio for the spike: ccMixter API, CC BY 3.0 tracks (scratch only, not committed)
- Method refs (ideas only): Foote 2000 novelty (self-similarity checkerboard); chorus thumbnailing (Goto 2003 RefraiD; Bartsch & Wakefield 2005) (I: from memory, not re-checked)

## Appendix: reproduce the spike
Scratch only. Python venv: `torch` (CPU), `beat-this`, `onnx`, `onnxruntime`, `librosa`, `mir_eval`. Then:
1. Convert to 22.05 kHz mono WAV with ffmpeg.
2. Run `File2Beats(checkpoint_path='small0'|'final0', device='cpu', dbn=False)`.
3. Export with `torch.onnx.export` (opset 17, dynamic T; a wrapper returns `beat`, `downbeat`), then `quantize_dynamic` (QInt8).
4. Time it with onnxruntime-web in Node (`numThreads = 1`).
5. For our side, bundle `src/music/analyse.ts` with esbuild as `scripts/hits-eval.mjs` does, feed 48 kHz PCM in 1 s chunks, and score with `mir_eval.beat.f_measure` / `continuity`.
