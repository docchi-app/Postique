# Music in Postique: end-to-end plan (D-047, D-048)

Status: PLAN. Release 1 = Postique beats + My songs (D-049); trending later. Spikes S2/S3 running. Mockup: https://claude.ai/artifact/Kbkv6A7kYbvMRBzKkhQh7q (files on branch design/music-flow).
Goes with features/reels-v1.md (Reels templates, Short/Long length, beat-plan model).

## What the user gets
- **Two ways in:**
  - a Music tab (song first → templates for this song);
  - "Add music" inside every Reel template (template first).
  - A bottom tab bar on Home: Templates | Music.
- **Three music sources:**

  | Source | Hear it in the app | Beat timing | Saved video |
  |---|---|---|---|
  | Postique beats (our own songs) | full song | exact (we made it) | WITH sound |
  | My songs (a file from the phone) | full song | found on the phone | WITH sound |
  | Trending (from public charts) | 30 s clip, in the app | from the clip | silent + "add in Instagram at m:ss" card |

- **Editor:**
  - music bar: song, Change, Short 8–10 s | Long 15–20 s, a section picker (drag a box on the waveform), "Synced to beat", volume;
  - **Transitions** row: Auto (default), Cut, Flash, Zoom punch, Slide, Whip, Glitch, Fade, applied to the whole Reel, peaking on the beat.
- **Preview** plays the song with the cuts (every source, trending included).
- **Save/share:**
  - with sound → Instagram Reels / WhatsApp Status / More;
  - trending → silent file, plus a card: song name with Copy, start time, 3 steps.
- **Look:** the mockup's look becomes the app's look, step by step (Home + tab bar first, then editor, then settings).

## How it is built
1. **Beat plan (engine).**
   - Templates describe cuts and accents in beats, not seconds; frame = beat × 60/BPM × 30.
   - The Short/Long length snaps to whole bars.
   - Without music, a fixed 0.8 s grid.
   - Owner: features/reels-v1.md Part B.
2. **Transitions (engine).** Eight effects as pure draw functions (t, beatPhase) around each cut, 120–250 ms, peaking on the beat. Auto picks by the song's energy and BPM.
3. **Audio in the export.**
   - Decode the song, take the chosen section, fade the last 300 ms, and encode AAC with WebCodecs AudioEncoder.
   - Mux the AAC with Mediabunny next to the H.264 track.
   - Fallback: MediaRecorder with a mixed audio track.
   - The ≤15 MB guard counts the audio (+128 kbps).
4. **Beat detection.** Done on the phone in a Web Worker, as in the beat mockup (onset envelope → tempo 70–180 → phase → peaks → downbeat). Cached per song.
5. **Postique beats library.**
   - 16–24 tracks across 4 vibes (Bollywood/Punjabi pop, Lo-fi/chill, EDM/hype, Devotional/festive), 30–60 s each, loopable.
   - Made by us: a generator script plus CC0 sample packs (dhol, tabla, 808, bells), rendered to AAC at about 300–600 KB each.
   - Each track has an exact beat map in JSON.
   - Hosted on Pages under music/v1/ and downloaded on first use, not in the OTA bundle.
   - The owner approves them on a listening page first.
6. **My songs.**
   - A file input (audio/*); the file stays on the phone, in IndexedDB next to drafts.
   - Beats are found on the phone.
   - The draft stores the song reference plus its section.
7. **Trending.**
   - A daily job in pages.yml, like scripts/trending.mjs, reads a public India chart and writes trending/music-v1.json: id, title, artist, cover, preview URL, BPM, beat map, start hint.
   - Beat maps are computed in CI from the 30 s clip.
   - The app streams the clip to play it; it is never saved into a video.
   - Source and terms: research running, to be confirmed before build.
8. **Owner rule kept:** no leaving the app to listen or choose. Only "Open Instagram" at the end leaves.

## Q1 result: preview + chart sources (lead research, 2026-12-16)
- **Charts:**
  - Apple's India Top Songs feed (rss.marketingtools.apple.com/api/v2/in/music/most-played/50/songs.json): live, free, metadata only (no published feed terms).
  - Optional cross-check: YouTube Data API mostPopular, music category, region IN.
- **Previews:** the iTunes Search/Lookup API previewUrl (country=IN), streamed from Apple only.
  - Required: "Provided courtesy of iTunes" plus an Apple Music badge linking to the song.
  - Forbidden: download, cache or save the clip; play it "synchronized with video"; use it "for entertainment" (it must promote store content).
  - → The clip plays only in the list and song sheet, to help pick. It stops in the editor and preview. No beat maps from previews: server-side analysis means a download, which is forbidden.
  - Before launch, ask Apple to confirm that a non-selling Reels app counts as "promoting".
- **Avoid:**
  - Deezer: non-commercial only; no copies or data mining.
  - Spotify: preview_url is gone, and analysis is explicitly banned.
  - JioSaavn/Gaana scrapers: unofficial.
- **Trending timing** must come from licensed BPM metadata (provider TBD), so trending cuts follow the song's tempo and are approximate. Exact sync stays for Postique beats and My songs.

## S2 result: audio in the export (spike/audio-export @ 8f7bf0d, spike-notes/S2.md): GO, estimate M
- **Sync is exact.** Each beat's click lands within frame rounding of its flash frame (worst 16.5 ms against a 33 ms limit); the audio itself is ≤ 0.4 ms off. Tested on 10 s and 20 s with WAV/MP3/M4A. Audio adds about 0.16 MB per 10 s, and videoBudget subtracts it.
- **No native AAC encoder** in CI Chrome or the emulator's WebView 113 (Opus only). The fallback is Mediabunny's WASM AAC encoder: a lazy-loaded 1.1 MB chunk (289 KB gzipped). It comes from FFmpeg under LGPL, which needs a licence notice and must stay a separately loaded file. AAC patent licensing has not been checked yet (owner call).
- **Without WebCodecs H.264** (the emulator, older phones) the video is saved silent; a MediaRecorder fallback breaks sync. The first W3 task is a real-phone check.
- **Memory:** decodeAudioData holds the whole song as PCM (about 92 MB for a 4 min song). For My songs, decode only the chosen section plus margin, or cap the input length.
- **Players that ignore the MP4 edit list** play the audio 21 ms late, which is below what people notice.

## Open questions (answer before build)
- **Q1. Preview + chart source terms** (Apple / Deezer / other): may we stream, analyse and cache? What attribution is required? → research report.
- **Q2. Trending alignment.** Does a beat map from the 30 s clip line up with the song in Instagram when started at our start time? → spike S1.
- **Q3. AAC encoding** on Android WebView (AudioEncoder support) and file size. → spike S2.
- **Q4. Postique beats quality.** Can a generator plus CC0 samples sound good enough? → spike S3, with an owner listening page.

## Order (each step: Plan DA → spec → builder → Review DA → owner shots/phone test)
0. **Now:** finish R2 polish → APK → owner re-test → merge R2.
1. **Spikes, in parallel** (no merges, about 1–2 h each): S1 trending alignment, S2 audio export, S3 beats generator.
   - Research Q1 is already running.
   - The mockup round 2 (transitions, copy) is in progress.
2. **Look step 1:** Home in the new look plus the Templates | Music tab bar (OTA).
3. **Engine:**
   - beat plan + Short/Long + transitions + audio mux (OTA);
   - qa/video.mjs checks the frame grid, the audio track, A/V sync ≤ 1 frame and ≤ 15 MB.
4. **Music tab + picker + editor music bar + My songs + Postique beats library v1** (OTA). Owner phone test.
5. **Reels wave V1 templates** (6–8) on the beat plan.
6. **Trending music:** LATER (D-049). Tempo-only sync from licensed BPM data; the clip plays only in the picker.
7. **Look steps 2–3:** editor, then settings.

Part C of reels-v1 (video clips in templates) stays a separate spike after step 4.
