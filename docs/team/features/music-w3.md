# Music R1, W3: songs in the app, saved WITH sound (build spec)
Status: SPEC from Plan DA, waiting for lead approval · Tier: T2 · Date: 2026-12-16
Branches: integration `feat/music-w3`, packages `feat/music-w3a` and `feat/music-w3b` (both cut from `feat/music-w3`)
Report to: session_01DKV8rijNRxuo9iTK1T4AXY (lead #7). Builders: use this id with send_message, not "@parent", unless your own brief names a different lead.
Sources:
- features/music.md (incl. the S2 result), features/music-r1.md (W1/W2 specs, W3 outline), D-044..D-050, qa.md "UI polish";
- spike/audio-export @ 8f7bf0d (spike-notes/S2.md, `src/engine/audioExport.ts`, the export.ts diff, `qa/audio-sync.mjs`);
- spike/beats-gen @ f0b693c (spike-notes/S3.md, `music-gen/`, `music-gen/out/*.json`);
- design/music-flow/index.html, round 3, owner-approved (opened headless; A2, A4, A6, B3, C1, A9, D4 checked).

The lead moves this into `docs/team/features/` (builders never edit INDEX/NOW/decisions).

Release 1 music (D-049) = **Postique beats + My songs**, both saved WITH sound and beat-synced exactly. No trending anywhere in W3: no segment, no rows, no "Add in Instagram" card, no Apple attribution.

---

## 0. Plan DA verdict (read first)

The plan holds. The spike numbers back it up: S2 shows sync within frame rounding, and S3 shows exact maps that survive AAC. There are five weak spots, each fixed below (MUST):

1. **A second IndexedDB version would break drafts on a rollback.**
   - "Songs in IndexedDB next to drafts" sounds like a new store in `postique-drafts`. That means `DB_VERSION` 2.
   - Any older bundle (failed OTA, rollback, old web tab) then calls `indexedDB.open('postique-drafts', 1)` and gets a `VersionError`. Every draft is gone for that build.
   - → Songs get their **own database, `postique-music`**: same device, same quota, no version coupling. `src/drafts/db.ts` is not touched. (AC-B6)
2. **A My song file must never be decoded whole.**
   - `decodeAudioData` on a 4 min song holds 92 MB of float PCM. The mockup's `addMine` does exactly that, and then beat detection runs over it on the main thread.
   - On a 3 GB phone that is a tab kill. It loses the draft being edited, because the autosave queue may not have flushed.
   - → Beat detection **streams** in a Worker: demux + `AudioDecoder` in chunks, downmix, build the onset envelope, then throw the PCM away. The peak is about 2 MB.
   - The preview and the export decode **only the section + 1 s margin**.
   - The whole-file `decodeAudioData` path exists only as a fallback for phones without WebCodecs `AudioDecoder`, and it is capped at 12 MB of file. (AC-B2, AC-B3)
3. **The library must not live in `public/`.**
   - `public/` ships inside the OTA zip, and the owner rule is "never in the OTA bundle".
   - Rendering in CI on every deploy is also a problem. ffmpeg bytes differ by runner version, so file hashes churn and every user downloads everything again.
   - → Rendered tracks are **committed once** under the repo-root folder `music/v1/` with content-hashed names, append-only. pages.yml copies that folder into `dist/music/v1/` after the build. The OTA zip is built from `dist-native` and never contains it. (AC-A1)
   - The app caches tracks in `postique-music`, not through the service worker: the native app has no SW, and one cache is easier to reason about.
4. **Preview with sound must run on the audio clock, not on `performance.now()`.**
   - A canvas loop on its own timer drifts from the song by tens of ms a minute, and Bluetooth adds 150–250 ms of output latency.
   - Then the preview cuts look late, even though the exported file is exact. The owner would judge sync on the preview.
   - → While music plays, the preview's time = `audioCtx.currentTime − t0 − outputLatency`, wrapped to the loop. The audio loops sample-accurately with `AudioBufferSourceNode.loopStart/loopEnd` on the decoded section. (AC-B4)
5. **Never call a silent file "with music".** S2 found three silent paths:
   - no WebCodecs H.264 → real-time MediaRecorder;
   - the AAC encoder fails;
   - an own track not cached while offline.

   → The save sheet states the outcome **before** encoding ("with music" or "without music, because …"), and the share screen states what the file actually holds (`Exported.audio`). There is no "Saved with music" unless the MP4 has an AAC track. (AC-B7)

Plus a packaging fix:
- The task list's example split ("W3a library + Music tab UI, W3b audio + editor + My songs") makes the two packages depend on each other: the tab needs the player and My songs; the editor needs the library and the song list.
- → A small **contract commit** (§2, copied verbatim by the lead) goes first. Each package then delivers a **M1 core** early (W3a: library + player; W3b: My songs store + detection + section decode), and the lead merges each M1 into `feat/music-w3`. Until then each side builds against the stubs.

**MUST summary.**
- W3a:
  - library on Pages, cached, offline-safe;
  - one global player;
  - Music tab (segments, vibe chips, search, preview, mini player, song sheet);
  - Templates for this song;
  - Add music sheet;
  - Home section + flag flip.
- W3b:
  - real-phone check first;
  - My songs (file input, streaming worker detection, store);
  - editor music bar with section picker;
  - preview with audio on the audio clock;
  - export with AAC (native or lazy WASM) + LGPL notice + honest silent fallback;
  - draft `reel.music`.

OTA-only, as W1/W2: no Capacitor plugin, no `NATIVE_API` bump, no `android/` change.
- Exception: W3b's task 0 may *build* a debug APK with the existing scripts. It does not change `android/`.
- A builder who believes it needs a native change stops and asks the lead.

---

## 1. Preconditions and order

1. **W1 (feat/look-home) and W2 (feat/beat-engine) are merged to main**, plus the lead's T0 after both:
   - homeSplit marks the beat templates `kind: 'reel'`;
   - `reels/strings.ts` is folded into i18n.
   - W3 needs from W1: `TabBar`, the `MusicTab` placeholder, `shellFlags.musicTab()`, the `{tab:'music'}` history entry and the back table.
   - W3 needs from W2:
     - `BeatSource` / `RenderInput.reel.music`;
     - `inputSeconds()`;
     - `LengthSplit` / `TransitionRow`;
     - `reel` in the draft codec;
     - the `videoBitrate(seconds, audioBps)` SHOULD. If W2 skipped it, W3b adds it.
2. **S3 round 2** (11 tracks, more energy, CC0 recorded one-shots) is running. Shipping needs the owner's keep list.
   - W3 builds and tests against the 8 round-1 tracks as fixtures.
   - **W3 does not merge to main until `music/v1/` holds owner-approved tracks** (§5.1 step 4). The builders do not wait for this.
3. The lead cuts `feat/music-w3` from main, commits §2 verbatim (T0), then spawns W3a and W3b in parallel from it.
4. **M1 handoff:**
   - Each builder tells the lead when its M1 is pushed (W3a: §3 M1; W3b: §4 M1).
   - The lead merges that commit into `feat/music-w3`, and both builders merge `feat/music-w3` back into their branches. Merge, never rebase: the branches are shared.
5. Both packages are done → the lead merges both into `feat/music-w3` → one Review DA on the integration branch → owner shots + owner phone test (APK) → merge to main.

---

## 2. Contract commit (lead copies verbatim to feat/music-w3; T0)

**`src/music/types.ts`** (final; changes only through the lead):
```ts
export type Vibe = 'desi' | 'lofi' | 'edm' | 'dev';            // Bollywood & Punjabi · Lo-fi & chill · EDM & hype · Devotional & festive
export type SongSrc = 'own' | 'mine';                           // Postique beat · My song
export type Section = { name: string; kind: string; startBar: number; bars: number; start: number; end: number; energy: number };
/** Beat map, the same shape as music-gen/out/<id>.json. Times in seconds from the start of the file. */
export type BeatMap = { bpm: number; offset: number; bars: number; length: number; loop: boolean;
  beats: number[]; downbeats: number[]; sections: Section[] };
/** One row of music/v1/index.json. */
export type TrackEntry = { id: string; title: string; titleHi?: string; vibe: Vibe; bpm: number; length: number; bars: number;
  file: string; bytes: number; map: string; hook: number; tags: string[]; hidden?: boolean; isNew?: boolean };
export type LibraryIndex = { schema: 1; rev: number; updated: string; tracks: TrackEntry[] };
/** A song as every screen sees it. */
export type Song = { src: SongSrc; id: string; title: string; sub: string; vibe?: Vibe; bpm: number; length: number;
  status: 'ready' | 'remote' | 'finding' | 'error'; err?: 'short' | 'decode' | 'big' | 'quota';
  beats?: number[]; downbeats?: number[]; hook: number; peaks?: Float32Array; energy?: number; conf?: number };
/** What a Reel stores about its song (draft `reel.music`). */
export type ReelMusic = { src: SongSrc; id: string; start: number; sync: boolean; vol: number };
/** The decoded part of a song: [from, from + buffer.duration). */
export type Decoded = { buffer: AudioBuffer; from: number };
export type PlayTag = 'prev' | 'reel';
export type PlayerState = { id: string | null; tag: PlayTag | null; playing: boolean; loading: boolean; pos: number; from: number; to: number };
```

**`src/music/handoff.ts`** (final). Starting a Reel from a song without App passing new props to Editor:
```ts
import type { ReelLen } from '../engine/beat/types';
import type { ReelMusic } from './types';
let pending: { tplId: string; len: ReelLen; music: ReelMusic } | null = null;
export const setPendingReel = (p: typeof pending) => void (pending = p);
/** The editor calls this once when it creates a NEW draft for tplId; a draft that is being reopened ignores it. */
export const takePendingReel = (tplId: string) => { const p = pending; pending = null; return p && p.tplId === tplId ? p : null; };
```

**Stubs** (each compiles; the named package owns the file from then on and replaces the body):
- `src/music/library.ts` (W3a):
  - `loadIndex(): Promise<TrackEntry[]>`;
  - `ownSongs(): Song[]`;
  - `trackBytes(id): Promise<ArrayBuffer>`;
  - `trackMap(id): Promise<BeatMap>`;
  - `isCached(id): Promise<boolean>`;
  - `onLibrary(cb): () => void`.
  - Stub: empty list; the others reject `new Error('w3a')`.
- `src/music/player.ts` (W3a):
  - `play(song: Song, o: { tag: PlayTag; from: number; to: number; loop?: boolean; at?: number; gain?: number; decoded?: Decoded }): Promise<void>`;
  - `pause()`, `stop()`;
  - `state(): PlayerState`;
  - `onPlayer(cb): () => void`;
  - `clock(): number | null`: the song time now, latency-compensated; null when not playing;
  - `setGain(v)`;
  - `unlock()`: resume the AudioContext from inside a tap.
  - Stub: no-ops, `clock()` → null.
- `src/music/mine.ts` (W3b):
  - `listMine(): Promise<Song[]>`;
  - `addMine(file: File): Promise<Song>`: resolves at once with status 'finding', then updates;
  - `removeMine(id)`;
  - `onMine(cb): () => void`;
  - `mineBytes(id): Promise<Blob>`.
  - Stub: empty list; `addMine` rejects.
- `src/music/section.ts` (W3b):
  - `decodeRange(src: Blob | ArrayBuffer, from: number, seconds: number): Promise<Decoded>`: 48 kHz stereo; never decodes the whole file when `AudioDecoder` exists.
  - Stub: rejects.
- `src/music/songs.ts` (W3a): `getSong(src, id): Promise<Song | null>`, `songBytes(src, id): Promise<Blob | ArrayBuffer>`. Both route to the library or to mine.
- `src/music/ui/SongList.tsx` + `src/music/ui/AddMusicSheet.tsx` (W3a):
  - `<AddMusicSheet open onClose onUse={(song: Song) => void} suggest?: Vibe[] />`;
  - stub renders nothing.

---

## 3. Package W3a: library + Music tab UI (`feat/music-w3a`)

### File ownership (W3a only; anything else → ask the lead)
- **Music:**
  - `src/music/library.ts`, `player.ts`, `songs.ts`;
  - new `src/music/db.ts` (the `postique-music` database: open/upgrade, stores below);
  - new `src/music/vibes.ts`;
  - new `src/music/strings.ts` (en + hi; the lead folds it into i18n later);
  - new `src/music/music.css`.
- **UI:** new `src/music/ui/*`: `MusicTab.tsx` (replaces W1's placeholder in `src/ui/MusicTab.tsx`; W3a owns that file too), `SongList.tsx`, `SongRow.tsx`, `SongSheet.tsx`, `MiniPlayer.tsx`, `AddMusicSheet.tsx`, `SongTemplates.tsx`, `Covers.tsx`.
- **Shell:**
  - `src/ui/shellFlags.ts` (flip the default);
  - `src/App.tsx`: the Songs → Templates-for-song route + back rows only, as new branches of `requestLeave`/`onPop`; no restructure;
  - `src/ui/Home.tsx` (the "Reels with music" section + real hero covers);
  - `src/ui/TabBar.tsx` (only if needed for the mini player's offset).
- **Hosting:**
  - new folder `music/v1/` (index + fixtures until the owner list lands);
  - new `scripts/music-index.mjs`;
  - `.github/workflows/pages.yml` (one copy step + one check step, nothing else).
- **QA:** new `qa/music-lib.mjs`, `qa/music-tab.mjs`, `qa/music-home.mjs`, `qa/music-back.mjs`; `qa/back.mjs` and `qa/audit-ui.mjs` (additive).

### M1 (push within the first ~third of the work and tell the lead)
`library.ts`, `db.ts`, `player.ts` and `songs.ts` (the own half; `mine` comes from W3b) working, with `qa/music-lib.mjs` green.

### 3.1 Song library hosting (MUST)
- **Folder:** `music/v1/` at the repo root (NOT `public/`).
  - Files: `<id>.<hash8>.m4a`, `<id>.<hash8>.json` (the beat map, S3 format), `index.json`.
  - `hash8` = the first 8 hex digits of the file's SHA-256.
- **Append-only within v1:**
  - a published file is never changed or deleted;
  - a dropped track gets `"hidden": true` in the index, so old drafts still find it;
  - a re-rendered track gets a new hash, and the index points at the new file.
- **`scripts/music-index.mjs`:**
  - reads a source folder (`--from music-gen/out`) and a meta file (`music/v1/meta.json`: id → title, titleHi, vibe, tags, isNew, hidden);
  - copies new or changed files under their hashed names;
  - writes `index.json`: `schema: 1`, `rev` + 1 when anything changed, `updated` (date), tracks sorted by vibe then title;
  - `hook` = the start of the highest-energy section that has ≥ 16 beats after it (the drop), else 0;
  - `--check` mode (used in CI) fails if any index entry's file is missing, a hash mismatches, a map is not whole bars, or a map's `beats` are not ascending.
- **pages.yml:**
  - after the web build: `cp -r music/v1 dist/music/v1` + `node scripts/music-index.mjs --check --dir dist/music/v1`;
  - no other change;
  - the OTA pack step must not see it (it packs `dist-native`). AC-A1 proves it.
- **URL:**
  - native: `SITE_BASE + 'music/v1/'` (the same pinned origin as trending; CORS on Pages is already proven by the trending fetch);
  - web: relative to `document.baseURI`.
- **Fixtures until the owner list:** commit the 8 round-1 tracks from `spike/beats-gen:music-gen/out/` through the script, as `music/v1/`. They carry `hidden: true` only if the owner drops them later.
  - About 5 MB. Acceptable once; the round-2 set adds only new hashes.

### 3.2 Library client (`library.ts`, `db.ts`; MUST)
- **`postique-music` DB, version 1, stores:**
  - `tracks` `{ id, hash, bytes: ArrayBuffer, map: BeatMap, peaks: Float32Array, used: number }`;
  - `mine` (W3b writes it; W3a creates it in the same upgrade so there is one version);
  - `meta` `{ key, value }` holding `index` (the last good LibraryIndex) and `indexAt`.
- **Index fetch:**
  - when the Music tab, the Add music sheet or Home's music section first shows: at most once per 6 h per session;
  - `fetch(url, { cache: 'no-cache' })`, 8 s timeout;
  - on success, validate: `schema === 1` and every entry has its fields; skip bad entries, never crash;
  - store as the last good index.
  - **Failure** (offline, timeout, bad JSON, `schema` > 1) → use the last good index. With none, the list shows the offline state (§3.4).
  - Unknown fields are ignored. `hidden` entries are not listed, but `getSong` still resolves them for drafts.
- **Track download (first use):**
  - the first ▶ preview, Use, or a draft opening with that song;
  - fetch the `.m4a` and the `.json`, verify the byte length, decode once on the main thread to compute `peaks` (480 values; own tracks are ≤ 60 s, so about 23 MB of PCM transiently);
  - store `{bytes, map, peaks}` in `tracks`.
  - At most 2 downloads at a time. A progress ring on the ▶ while loading.
- **Cache policy:**
  - LRU on `used`, cap 40 MB of track bytes. Evict the oldest track that no draft uses;
  - pinned set = song ids referenced by any draft record. Read `reel.music` through `src/drafts/store.ts`'s list API, read-only; never write a draft.
  - `QuotaExceededError` → the same toast as drafts' quota message, and the song still plays from memory this session.
- **Offline:**
  - a cached track works fully;
  - an uncached track's row shows a "Needs internet" tag, its ▶ is disabled, and Use is disabled with the tooltip line in the sheet.
- `onLibrary(cb)` fires when the index or the cached set changes.

### 3.3 Player (`player.ts`; MUST)
- **One sound at a time** for the whole app: a single `AudioContext` plus a gain node.
  - `unlock()` must be called inside the first tap that can lead to sound (row ▶, Use, editor play). The WebView needs a gesture.
- **`play()` source:**
  - `own`: decodes the whole track once and keeps an LRU of 2 decoded tracks;
  - `mine`: uses `o.decoded` (W3b's section decode) and never decodes a whole My song.
- **Loop:** `AudioBufferSourceNode.loop = true` with `loopStart/loopEnd` = the section inside the buffer, which is sample-accurate (S3: never `<audio loop>`).
- **`clock()`:**
  - `from + ((ctx.currentTime − t0 − latency) mod (to − from))`, where `latency = ctx.outputLatency || ctx.baseLatency || 0`;
  - null when paused.
  - The editor and preview draw at this time (W3b).
- **Preview tag `prev`:**
  - range `[hook, min(hook + 30, length)]`, no loop, gain 0.9;
  - pause and resume within the range;
  - ended → paused at `from`.
- **Stops:**
  - `visibilitychange` to hidden pauses everything (Android: no music in the background);
  - leaving the Music tab or closing the Add music sheet stops `prev`;
  - leaving the editor or preview stops `reel` (W3b calls `stop()`).
- No `navigator.audioSession` dependency (Android only in R1; harmless where present).

### 3.4 Music tab (`MusicTab.tsx` + `SongList`; MUST). Mockup A2/C1/D1–D3 minus trending
- **Header:** "Music", h1 26/600, the same header as Home (opaque `--bg`, divider once scrolled).
- **Sticky control block** (opaque, divider once scrolled):
  - **search field** 48 px, radius 14, icon left, ✕ clear (44 px hit), `enterkeyhint="search"`, placeholder "Search songs or vibes";
  - **segments:** Postique beats | My songs. The existing split component, 44 px buttons, pill on `--spring`. The default segment is Postique beats;
  - **vibe chips** (Postique beats only, hidden while searching): All · Bollywood & Punjabi · Lo-fi & chill · EDM & hype · Devotional & festive, in a horizontal scroller (qa.md scroller rules);
  - **info line** (muted 13/18, ⓘ):
    - beats: "Made for Postique with exact beats. Saved with the music in your video.";
    - mine: "Songs from your phone. The beat is found on your phone; nothing is uploaded."
- **Rows** (`SongRow`, ≥ 64 px):
  - cover 48 px r10: own tracks show the vibe glyph on the vibe gradient (mockup `cov`); mine show a note glyph, or animated bars while finding;
  - title 15/600, one line, ellipsis;
  - sub 13 muted: "Postique beats · 0:44", or "Your song · 3:12";
  - tags:
    - own: "Exact beats", plus lime "Saves with music";
    - mine: "N BPM found" + lime "Saves with music";
    - "New" if `isNew`; "Needs internet" when offline and uncached;
  - right side: the ▶ preview button, 44 px with a 36 px progress ring.
  - Tapping the row body opens the **song sheet**. While playing, the title gets the 3-bar eq glyph.
- **My songs segment** (UI by W3a; data from W3b's `mine.ts`):
  - **empty state:** note icon, "Use a song from your phone", one line "Postique finds the beat on your phone. The file is never uploaded.", a primary "Pick a song file" `<label>` wrapping `<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac">`.
    - No "demo file" button: it was a mockup affordance, and it would show fake data.
  - **with songs:** a first row "Add a song" (+, sub "MP3, M4A or WAV from your phone"), then the songs, newest first.
  - **finding** row: sub "Finding the beat…" + an indeterminate bar. No ▶ until ready.
  - **error** row: sub = the error copy (§4.2) + "Remove".
  - Each ready row has a ⋯ menu (ActionSheet, existing): Remove from Postique.
    - If a draft uses the song, a confirm dialog: "Used in N drafts. They'll open without music." [Remove] [Cancel]. This is destructive, so it is a centred dialog.
  - A successful find → toast "Beat found: 104 BPM".
- **Search:**
  - local and instant, across own titles, titleHi, tags and vibe names, plus mine titles;
  - normalised (lowercase, a–z0–9 and Devanagari kept);
  - the result header "N results for "q"" (left, muted);
  - no result → empty state "No songs for "q"", "Try a vibe like "lo-fi" or "dhol", or use a song from your phone.", [Clear search] [Use my own song].
- **Loading:**
  - index not yet loaded → 7 skeleton rows (shimmer as elsewhere);
  - offline with no index → icon, "Songs need the internet the first time", "Your own songs work offline.", [Try again] [My songs].
- **Mini player** (`MiniPlayer`): shows when a `prev` sound is loaded and its row is not fully visible, or after a segment, vibe or search change.
  - Pinned above the tab bar: `bottom = 60 + safe`, 64 px, radius 16, 8 px side margins, opaque `--raised`.
  - Contents: cover, title/sub, "Use" (primary sm), ▶/❚❚ with the ring, and a 2 px progress line.
  - Tap → song sheet. The list gets `scroll-padding-bottom: 80px` and bottom padding so the last row clears it.
- **Song sheet** (`SongSheet`; bottom sheet, scrim, page locked, Back closes, height fits content):
  - cover 64, title, "artist · m:ss · N BPM", tags;
  - a play row: ▶ + a waveform of the preview range (from `peaks`) + the time left;
  - two facts:
    - own: "Exact beats: made in Postique, so every cut lands on the beat." / "Saved with the music: the song is inside your video, ready for Reels and Status.";
    - mine: "Beat found on your phone: N BPM" / "Saved with your song: Instagram may mute well-known songs; you can also save a silent copy.";
  - primary wide "Use this song";
  - footer: "Postique beat", or "From your phone".
- **Use this song:**
  - with no pending template (opened from the tab) → push **Templates for this song** (§3.5);
  - inside AddMusicSheet → `onUse(song)`.

### 3.5 Templates for this song (`SongTemplates.tsx`; MUST). Mockup A4/D4
- A full screen pushed from the Music tab: history entry `{tab:'music', song:<src:id>}`; Back → Music with its scroll and segment kept.
- **Header:** back + title "Templates for this song".
- **Song bar:** cover, title, "Postique beats · N BPM", and a ▶/❚❚ that plays the song's `reel` section loop (Short at `hook`).
- **LengthSplit** (W2's component, imported, not edited):
  - Short/Long with "9.2 s · 16 beats" computed by W2's `plan.ts` for this song (`BeatSource` from the map);
  - Long is disabled with "Song too short" when no Long plan fits, plus the note "This song is 0:14 long, so only Short works. Long needs at least 15 s of song."
- Hint 13 muted: "Every template cuts on this song's beats. Tap one to add your photos."
- **Grid:** every Home template with `kind: 'reel'` and a `beat` spec, at 9:16, 2 columns, gutter 12.
  - Cards render with `LiveCanvas` and `RenderInput.reel = { len, tr: 'auto', music: BeatSource }`. They are muted and loop on their own timer; the song bar sound is not synced to the cards.
  - Badge "On the beat" with the beat glyph.
  - Only visible cards draw (existing IntersectionObserver).
- **Tap a card:**
  1. `setPendingReel({ tplId, len, music: { src, id, start: <section start>, sync: true, vol: 0.8 } })`;
  2. stop the song;
  3. open the editor exactly as a Home card does (samples, then the user's photos in the editor).
  - Back from the editor → this screen.
  - There is no separate "Add photos" screen: the mockup's photo grid is the editor's existing Photos tool.

### 3.6 Add music sheet (`AddMusicSheet.tsx`; MUST). Template-first flow, mockup B3 → picker
- A tall-detent bottom sheet: scrim, page locked, Back closes, scrim tap closes, a grab handle with drag-down to close.
- Title "Add music" + ✕. The same search, segments, chips and list as the tab.
- **Tap a row:**
  - expands it in place: ▶ plays the preview, and a primary sm "Use" appears on the row (one expanded row at a time);
  - a My song row expands with nothing extra, because the section is chosen in the editor's picker.
- **Use** → `onUse(song)` → the sheet closes, `prev` stops, and the caller (W3b) sets the song.
- `suggest` vibes float matching tracks to the top under a "Suggested" subhead (max 3).

### 3.7 Home + flag (MUST)
- `shellFlags.musicTab()` default → **true**. The override `localStorage['postique.dev.music'] = '0'` turns it off for QA.
- **Hero covers:** the first 3 own tracks of the index (vibe glyph covers). No index → W1's neutral tiles (no fake data).
- **"Reels with music" section** above the section head on the Personal side, flag on, ≥ 1 beat template:
  - `.sechead` "Reels with music" + lime "New";
  - a horizontal scroller of the beat templates' cards: 9:16, width 132, with the W1 Reel badge now showing ♪ "Reel" (we save sound now);
  - tap → the editor, as any card.
  - Creator side: same section. If the owner later prefers otherwise, it is a one-line change.

### 3.8 Back and history additions (MUST; extends W1's table)
| From | Back goes to |
|---|---|
| Song sheet / Add music sheet / ⋯ menu / remove dialog | closes it (the overlay rule) |
| Templates for this song | Music tab, its scroll + segment + search kept |
| Editor opened from Templates for this song | Templates for this song |
| Music tab | Templates tab (W1) |
- A refresh on a `{song}` entry: if the song resolves, show the screen; if not, `history.back()`.
- `[postique] screen` logs `music-song` for the new screen.

### 3.9 W3a acceptance criteria (MUST)
- **AC-A1 hosting.**
  - `npm run build` clean.
  - `node scripts/music-index.mjs --check --dir music/v1` passes. Tampering with one byte of a fixture, or deleting a referenced file, makes it fail.
  - After a local run of the pages steps: `dist/music/v1/index.json` exists, and the OTA zip and `dist-native` contain **no** `.m4a` and no `music/` path (`qa/music-lib.mjs` unzips and greps).
- **AC-A2 library** (`qa/music-lib.mjs`, a served build with a route-mocked network):
  - the first Music open fetches the index once; a second open within 6 h does not;
  - a ▶ downloads exactly 1 m4a + 1 json, and a second ▶ downloads nothing;
  - offline (route abort) after one download: the index comes from the cache, the cached track plays, and an uncached row shows "Needs internet" with ▶ disabled;
  - offline with an empty DB: the offline empty state;
  - an index with `schema: 2` → the last good index is used, no error;
  - a `hidden` track is not listed, but `getSong('own', id)` resolves;
  - the LRU at a test cap of 2 MB evicts the oldest unpinned track and never a pinned one;
  - `indexedDB.databases()` shows `postique-drafts` still at version 1.
- **AC-A3 player:**
  - only one source plays (starting B stops A);
  - `clock()` advances within ±1 frame of `currentTime − latency` over a 30 s loop (sampled every 250 ms);
  - `visibilitychange` hidden → paused;
  - leaving the Music tab stops `prev`.
- **AC-A4 Music tab** (`qa/music-tab.mjs`, 390×844 + 360×800, en + hi):
  - segments switch; chips filter; search finds by title, by tag ("dhol") and by a Hindi title, and shows the no-result state;
  - the ▶ ring moves; the mini player shows after the playing row is scrolled away and sits fully above the bar (rect check);
  - the song sheet opens and locks the page (wheel + touch on the scrim do not scroll the list);
  - Use → Templates for this song;
  - the My songs empty state has a file input with `accept` containing `audio/*`;
  - no trending text anywhere: none of the strings "Trending", "Add in Instagram", "iTunes" or "Sample" appear in the DOM.
- **AC-A5 Templates for this song:**
  - LengthSplit labels equal `plan.ts` for the fixture (e.g. Dhol Bounce 100 BPM: Short "9.6 s · 16 beats");
  - a 14 s fixture track → Long disabled + the note;
  - tapping a card opens the editor, and `takePendingReel` returns the song with `start` = the section start on a downbeat;
  - Back returns here, then to Music.
- **AC-A6 back** (`qa/music-back.mjs` + `qa/back.mjs` additive): every row of §3.8; tab hopping still leaves `history.length` unchanged (W1 AC3c); Android back simulated as in W1.
- **AC-A7 Home:**
  - flag default on: the bar, the hero with 3 real covers (no index → neutral tiles), and "Reels with music" listing exactly the beat templates;
  - override '0' → W1's flag-off Home;
  - `qa/feed.mjs` p95 within main + 10%; `qa/same.mjs` 0 diffs for non-beat templates.
- **AC-A8 UI polish** (`qa/audit-ui.mjs`, qa.md, every new screen and sheet at every detent):
  - rings and pills ≥ 2 px clear, including the first and last chip;
  - scrollers padded 16 with a peek;
  - targets ≥ 44;
  - hi at 360 has no cut words;
  - sheets fit their content, with no empty band;
  - the sticky search block is opaque;
  - 0 console errors.

---

## 4. Package W3b: audio pipeline + editor music bar + My songs (`feat/music-w3b`)

### File ownership (W3b only; anything else → ask the lead)
- **Music:**
  - `src/music/mine.ts`, `section.ts`;
  - new `src/music/beat.worker.ts`, `src/music/detect.ts` (pure), `src/music/suggest.ts` (template id → vibes);
  - new `src/music/strings-reel.ts` (en + hi).
- **Engine:**
  - new `src/engine/audioExport.ts` (port from S2);
  - `src/engine/export.ts`, `src/engine/videoBudget.ts`;
  - `vite.config.ts` (only to keep the AAC encoder its own chunk; see §4.6).
- **Editor:**
  - `src/ui/Editor.tsx` (the Music tool + wiring), `src/ui/LiveCanvas.tsx` (the audio-clock time source), `src/ui/Preview.tsx`, `src/ui/ExportSheet.tsx`, `src/ui/draftEdits.ts`;
  - `src/ui/reels/*` (new `MusicPanel.tsx`, `SectionPicker.tsx`; LengthSplit gains the beats label), `src/ui/reels/reels.css`, `src/ui/editor-v2.css` (only new rules).
- **Drafts:** `src/drafts/codec.ts` (`reel.music`).
- **Settings:** `src/ui/Settings.tsx` (the About licences row + sheet only).
- **Dev:** `src/platform/MeasureSheet.tsx` (the dev-only "Audio check" row), new `src/platform/audioCheck.ts`.
- **Deps:** `package.json` / lock: `@mediabunny/aac-encoder`, pinned to the exact version that matches `mediabunny` (S2: 1.66.5 with mediabunny 1.66.x).
- **QA:**
  - new `qa/audio-sync.mjs` (port from S2), `qa/beatdetect.mjs`, `qa/music-mine.mjs`, `qa/music-editor.mjs`, `qa/drafts-music.mjs`, `qa/licence.mjs`;
  - `qa/video.mjs`, `qa/bitrate.mjs`, `qa/harness.ts`/`harness.html` (additive);
  - fixtures under `qa/fixtures/audio/` (generated by a script: click tracks, a tempo-drift synth, the S3 tracks transcoded to MP3/WAV). No commercial songs, ever.

### Task 0: real-phone check (FIRST, before other code; about 1–2 h)
S2 never ran on a real phone (no native AAC, no WebCodecs H.264 in the emulator). This decides speed, chunk loading and how common the silent path is.
1. **Build "Audio check"**: a dev-only row in MeasureSheet (behind the existing measure unlock), `audioCheck.ts`. It runs and shows a result card with a Copy button:
   - (a) `VideoEncoder.isConfigSupported` for avc 1080×1920 @30 (the export config);
   - (b) native `AudioEncoder` AAC-LC 48 kHz stereo 128k;
   - (c) the WASM chunk load time + 20 s encode time;
   - (d) a 10 s 128 BPM click-track Reel exported through the real path and saved to the gallery;
   - (e) streaming decode of a picked file: time + peak JS heap (`performance.memory` where present);
   - (f) `AudioContext` `baseLatency`/`outputLatency`, on the speaker and on Bluetooth if present;
   - (g) the `<input accept="audio/*">` chooser opens and returns a File with a name and size;
   - (h) the WebView version (UA).
2. The lead builds the debug APK (existing workflow) and the owner runs the check. The owner:
   - plays the gallery video and judges sync by ear and eye;
   - pastes the card into chat.
3. Builder records the results in its report. **Decisions:**
   - (a) false on the owner's phone → tell the lead at once. It means music would be silent on that phone class. Owner question OQ-W3-2 then becomes urgent.
   - (b) false is fine: the WASM path is used.
   - (g) fails → stop and ask the lead; it would need a native file chooser change, which is out of scope.
- Do not wait for the owner: continue with M1 while the APK is out.

### M1 (push early and tell the lead)
`detect.ts` + `beat.worker.ts` + `mine.ts` + `section.ts` working, with `qa/beatdetect.mjs` and the unit part of `qa/music-mine.mjs` green.

### 4.1 Beat detection (`detect.ts`, `beat.worker.ts`; MUST)
- **Port the mockup's `detect()`** as a pure function over an envelope:
  - `envelope(chunkL, chunkR, state)` (streaming, hop 512 at 48 kHz): per hop `e = log(1e-6 + Σx²) + 1.5·log(1e-6 + Σlp²)`, with a one-pole low-pass coefficient 0.06 (as the mockup);
  - `detect(env, fps) → { bpm, beats: number[], down: 0..3, conf }`:
    - onset = positive diff minus the mean;
    - tempo by autocorrelation over 70–180 BPM with the log-Gaussian prior around 115 (σ 0.9 octave);
    - phase by comb sum;
    - each beat snapped to the max onset within ±12% of a beat;
    - downbeat = the phase (mod 4) with the most low-band energy.
  - **New:** `conf` = best autocorrelation score / the median score over the tempo range (used for copy only).
  - Analyse up to the first 240 s, as the mockup does. Beats then continue at the found tempo to the end of the song (constant extrapolation), so a section after 4:00 still has a grid.
- **Worker pipeline:**
  - Mediabunny `Input` (BlobSource) → the first audio track → `AudioSampleSink` iterated in order → downmix to mono and resample to 48 kHz (linear is fine for the envelope);
  - feed the envelope; the PCM chunks are dropped as they are consumed;
  - also builds `peaks[480]` (RMS per bucket, `^0.8` as the mockup) and `energy` per 1 s.
  - Posts progress (0..1).
- **Fallback** when `AudioDecoder` is missing or rejects the codec:
  - main-thread `decodeAudioData` on files ≤ 12 MB only, then the same pure functions;
  - files > 12 MB → error 'big'.
- **Budget:** a 4 min MP3 finishes in ≤ 4 s on desktop at 4× CPU throttle. The worker's peak memory stays bounded (no whole-song Float32Array: the code never allocates `length × channels`).

### 4.2 My songs (`mine.ts`; MUST)
- **`addMine(file)`:**
  - rejects non-audio files by sniffing the first bytes (ID3/MPEG sync, `ftyp`, `RIFF/WAVE`, `OggS`, `fLaC`), not only the MIME type;
  - a cap of 60 MB of file;
  - stores `{ id: 'm' + time + rand, name (no extension), type, size, blob, added }` in `postique-music.mine` first, then runs the worker and adds `{ length, bpm, beats, downbeats (from down), peaks, energy, conf, hook }`.
  - The `hook` (default section start) = the downbeat that starts the loudest 16-beat window between 15% and 70% of the song.
- **Errors** (row copy, en + hi):
  - short (< 8.5 s): "Too short: a Reel needs at least 8 s of song.";
  - decode: "Couldn't read this file. Try an MP3 or M4A.";
  - big: "This file is too big. Try an MP3.";
  - quota: "Your phone is out of space for songs."
- **Kill safety:** a record without a beat result is re-analysed on the next `listMine()`. The status `finding` never sticks across launches.
- **`removeMine(id)`:** deletes the record. Drafts that reference it open without music (§4.4).
- **`mineBytes(id)`** returns the Blob for `section.ts` and export.
- **Privacy:** nothing about My songs leaves the device. Assert it: no request is made during add/detect (AC-B2).

### 4.3 Section decode (`section.ts`; MUST; S2 risk 3)
- **`decodeRange(src, from, seconds)`:**
  - Mediabunny `AudioBufferSink` (or `AudioSampleSink`) for `[from − 1, from + seconds + 1]` clipped to the song;
  - resampled to 48 kHz stereo (mono doubled, > 2 channels → the first two);
  - returns `{ buffer, from: actualFrom }`.
  - Without `AudioDecoder`: the capped fallback (≤ 12 MB file) with `decodeAudioData` + slice.
- Used by:
  - the editor preview, re-decoded 150 ms after a section drag ends;
  - export, where the margin is trimmed, plus the S2 fade of the last 300 ms + volume gain.
- Postique beats use the same function on the cached bytes, so there is one path.

### 4.4 Draft (`codec.ts`; MUST)
- **Stored:** `reel: { v: 1, len, tr, music?: { src, id, start, sync, vol } }`. Additive, `reel.v` stays 1.
- **Read:**
  - `music` with an unknown `src`, a non-finite `start`/`vol`, or a missing `id` → dropped (no music), never `CantOpen`;
  - `vol` is clamped to 0..1;
  - `start` is clamped ≥ 0.
- **Opening a draft whose song is missing** (a My song removed, an own track hidden and uncached offline):
  - the Reel opens with the fixed 0.8 s grid;
  - the Music panel shows a banner: "This song isn't on this phone any more." [Change];
  - `reel.music` is kept until the user changes it, so the song comes back if it reappears (e.g. online again).
- The editor creates a new draft for `tplId` → `takePendingReel(tplId)` → it starts with that music and length.
- `draftEdits.sameEdits` includes `reel.music`, so a song, section, sync or volume change autosaves.
- An older (W2) build drops `music` on its next save. Accepted: the same trade-off W2 accepted.

### 4.5 Editor music bar (`MusicPanel.tsx`, `SectionPicker.tsx`, Editor wiring; MUST). Mockup A6/B3
- **Dock:** a **Music** tool (note icon) in the editor-v2 dock, only for templates with `beat`. Order: Photos · Music · Look · Words · (the existing others).
  - LengthSplit moves from Look into Music. TransitionRow stays in Look (mockup A7).
  - Opening the editor from Templates-for-song → the Music tool is selected first.
- **No song** (mockup B3):
  - a big "Add music" button (52 px, note icon) → `AddMusicSheet` with `suggest = suggest.ts[tplId]`;
  - "Suggested for <template>": 3 quick tiles (cover + title), the first 3 matching own tracks; tap = use;
  - hint 12 muted: "Without music, photos change on a fixed 0.8 s timer.";
  - LengthSplit still shows, with the fixed-grid labels "9.6 s · fixed cuts".
- **With a song:**
  - **row:** cover, title, "Postique beat · 104 BPM" or "Your song · 104 BPM", and a secondary sm "Change" (→ AddMusicSheet);
  - **LengthSplit** with "9.2 s · 16 beats" (fixed: "· fixed cuts"). Long is disabled with "Song too short" when no plan fits; a red-amber hint line "This song is 0:14: only Short fits.";
  - **SectionPicker:**
    - a label row: "Starts at 0:05" (left), "9.2 s · 16 beats · on the bar" (right);
    - a 56 px track: the waveform canvas (from peaks, DPR ≤ 2) with a lime-bordered window box as wide as the plan (radius 10, 2 px border, inset ≥ 2 px from the track's clip edge) and a playhead inside the box while playing;
    - **drag** the box horizontally (pointer events, `touch-action: none`, `stopPropagation`, so the sheet's own drag and the page never move). On release the start **snaps to the nearest downbeat** where the whole plan fits; with sync off, the nearest 0.1 s.
    - A tap on the track centres the box there (then snaps).
    - Hint under it: "Drag the box to choose the part of the song."
    - Keyboard: ← → move one bar (a11y, `role="slider"`, `aria-valuetext` "Starts at 0:05").
  - **Synced to beat** switch (`role="switch"`, 44 px), default on. Off → `BeatSource` is omitted, so the fixed 0.8 s grid applies and the music still plays from `start`.
  - **Volume** slider 0..1 (default 0.8) with a speaker icon. 0 shows the mute icon, and the Reel will be saved without an audio track (§4.7).
- **Plan input:** `RenderInput.reel.music = { bpm, beats: songBeats in [start, start + plan] − start, energy }` (W2's BeatSource; W2 rounds each beat from absolute time). W3b adds no engine maths.
- A **song change** keeps the template, length and transition; length falls back to Short if Long no longer fits; a toast "Added <title>".

### 4.6 Preview with audio (MUST)
- **Editor stage:**
  - the canvas loop keeps running silent, as today;
  - a pill on the stage: "♪ Play with music" when a song is set;
  - tapping the stage (or the pill) calls `player.unlock()`, then plays the section loop (`tag 'reel'`, `decoded` from `section.ts`, `gain = vol`);
  - the pill turns into "♪ Playing with <title>", and a tap pauses.
  - Changing the section, length or sync → re-decode/replan, then continue playing from the section start.
- **Preview screen:**
  - auto-plays with music (the tap on Preview is the gesture);
  - the label at the bottom: "Playing with <title>", or "No music";
  - Close stops the sound.
- **Clock (DA fix 4):** while `player.clock()` is non-null, LiveCanvas/Preview draw at `t = clock() − start` instead of their own timer; when it turns null, they continue from the same t on their own timer (no jump).
  - The loop seam is the plan's end: the audio `loopEnd` = `start + frames/30`.
- Leaving the editor or preview, backgrounding, or opening Settings → `player.stop()`/pause.
- **Reduced motion:** unchanged (W2 rule); sound is unaffected.

### 4.7 Export with audio (MUST; port S2)
- **Port `audioExport.ts` and the `exportVideo(input, onProgress, music?)` changes from spike/audio-export @ 8f7bf0d**, then adapt:
  - `music = { src: Blob | ArrayBuffer, start, seconds = inputSeconds(input), vol }`;
  - the audio comes from `section.ts` (no whole-song decode), with the 300 ms fade + `vol` gain;
  - `vol === 0` → no audio track.
  - The audio track is added next to H.264 exactly as in S2 (not awaited before the frame loop).
  - The size guard uses `videoBitrate(seconds, AUDIO_BITRATE)`. The one size retry **reuses the encoded audio packets**, or at least the decoded section: no second decode.
- **The `Exported.audio` field: `'native' | 'wasm' | 'none'`**, plus `audioWhy?: 'no-h264' | 'encoder' | 'offline' | 'muted'`.
- **WASM AAC fallback (lazy chunk):**
  - `@mediabunny/aac-encoder` is imported only by `prepareAudio` when `nativeAac()` is false;
  - `vite.config.ts` keeps it its **own file** (it must not be inlined into the main chunk: an LGPL requirement);
  - the chunk is **prefetched** (`import()` at idle) when a song is first set in the editor, so an offline save still finds it:
    - native: it is in the OTA bundle (`dist-native/assets`);
    - web: the SW caches `assets/` cache-first once fetched.
- **No WebCodecs H.264** (`probeWebCodecs()` false) → OVERRIDDEN by D-051: the slow path still saves WITH music (see §7 OQ-W3-2). The old text follows: the existing real-time MediaRecorder path, **silent** (S2: the mixed MediaRecorder track breaks sync and gives WebM/Opus). `audio: 'none'`, `audioWhy: 'no-h264'`.
- **Own track not cached and offline** at save → the save sheet asks first: "<title> needs the internet once. [Save without music] [Cancel]".
- **Save sheet line** (decided before encoding, DA fix 5):
  - "1080 × 1920 · 9.2 s · with music";
  - or "… · without music: this phone can't add music to videos yet" (no-h264);
  - or "… · without music" (muted).
- **Share screen / ExportSheet result** (mockup A9 with-music variant):
  - a status row with a check: **"Saved with music"** only when `audio !== 'none'`; the sub line "Your Reel is in your gallery with <title> inside it.";
  - otherwise **"Saved without music"** + the reason line:
    - no-h264: "This phone can't put music into videos yet. Add the song in Instagram when you post.";
    - encoder: "Something went wrong adding the song." + a [Try again] button;
    - muted: no reason line.
  - The sound badge on the thumbnail: ♪ "With music" / 🔇 "No music".
  - Share buttons: the existing native share (Instagram Reels / WhatsApp Status / More…, D-045), unchanged.
  - **SHOULD** (My songs only): a text button "Also save a silent copy" with the fine print "Instagram may mute some well-known songs." It re-exports with `vol 0` and shows its own progress.

### 4.8 Licence notice (MUST)
- **Settings → About** gains a row "Open-source licences" → a bottom sheet listing:
  - **Mediabunny** (MPL-2.0) + a source link;
  - **@mediabunny/aac-encoder**: "AAC encoder from FFmpeg, licensed under the GNU LGPL v2.1 or later. Postique loads it as a separate file; you can replace it. Source: <FFmpeg + package source links>", plus a link to the LGPL 2.1 text;
  - the existing credits (photos, fonts), if not already listed there.
  - Links open in the system browser, the same as the privacy link.
- **About privacy addition** (W3b strings, shown under the existing body): "Postique beats download from our website the first time you play them. Your own songs never leave this phone."

### 4.9 W3b acceptance criteria (MUST)
- **AC-B1** `npm run build` clean. The task 0 result card is in the report (or "APK sent, waiting for the owner").
- **AC-B2 My songs** (`qa/music-mine.mjs`):
  - adding a fixture MP3/M4A/WAV gives a finding row, then a ready row with BPM;
  - a 6 s file → the short error; a PNG renamed `.mp3` → the decode error; a 70 MB file → the big error;
  - a reload mid-analysis → re-analysed, not stuck;
  - 0 network requests during add + detect (request log);
  - the record persists across reload;
  - remove with a draft referencing the song → the confirm dialog → the draft opens without music + the banner.
- **AC-B3 detection + memory** (`qa/beatdetect.mjs`):
  - on the 8 S3 tracks (as MP3 128k and WAV):
    - BPM within ±1.5% of the map, or an exact octave error on ≤ 1 of 8;
    - median beat-time error ≤ 25 ms on the non-octave tracks;
    - downbeat correct on ≥ 6 of 8;
  - on the S2 click tracks (120, 128): BPM ±0.5%, beat error ≤ 10 ms;
  - on a ±3% tempo-drift synth: beats follow the drift (median error ≤ 30 ms);
  - a 4 min 44.1 kHz WAV (40 MB) via the worker: done ≤ 4 s desktop at 4× throttle; the JS heap measured by CDP `Performance.getMetrics` (main + worker) stays < 40 MB above the baseline. The current whole-decode path would be > 90 MB, so this proves the streaming.
- **AC-B4 preview sync** (`qa/music-editor.mjs` + harness hook):
  - with a Postique beat playing in the editor, the drawn t versus `clock() − start` differs by ≤ 1 frame on every sampled frame over 20 s;
  - the drawn cut frames coincide with the plan's `cutFrames` at the audio time (± 1 frame);
  - the loop seam does not jump > 1 frame;
  - pausing continues silently from the same t.
- **AC-B5 editor music bar** (390/360, en + hi):
  - the Music tool only on beat templates; Add music opens the sheet;
  - Use sets the song and autosaves (record has `reel.music`);
  - dragging the box: the page and sheet do not move; the release snaps to a downbeat (`start ∈ downbeats`, and the label shows the right m:ss);
  - Long disabled for a 14 s song;
  - sync off → the fixed grid labels;
  - volume 0 → the mute icon;
  - the window ring is ≥ 2 px clear of the track edges at both ends;
  - UI polish checklist; 0 console errors.
- **AC-B6 drafts** (`qa/drafts-music.mjs`):
  - a round trip of `{long, glitch, music: {own, id, start 9.6, sync true, vol .5}}`;
  - bad `music` fields → dropped, no CantOpen; `vol` clamped;
  - the main-branch codec opens a W3-written record (as W2 AC9);
  - `takePendingReel` is used only for a new draft;
  - `indexedDB.databases()` → `postique-drafts` v1 and `postique-music` v1.
- **AC-B7 export** (`qa/video.mjs` extended + `qa/audio-sync.mjs` port, ffmpeg):
  - flashcut Short + Long and countdown Short with a Postique beat (fixtures 100 and 126 BPM) and with a My song fixture (MP3), on desktop CI Chrome (WASM path):
    - AAC-LC 48 kHz stereo is present;
    - audio length = video length ± 25 ms;
    - each click-track beat is within 17 ms of its flash frame (S2 method);
    - the last 50 ms level is ≤ 20% (fade);
    - size ≤ 15,000,000 bytes;
    - `Exported.audio === 'wasm'`;
  - `vol 0` → no audio stream;
  - a forced `probeWebCodecs() = false` → a silent WebM/MP4, `audio 'none'`, `audioWhy 'no-h264'`, and the share screen says "Saved without music" + the reason; it never says "with music";
  - an offline own-track save → the ask dialog;
  - `qa/bitrate.mjs` covers 8/10/15/20 s with 128 kbps (≤ 13.83 MB planned, as S2);
  - 3 back-to-back 20 s exports with music → heap growth ≤ 10%.
- **AC-B8 licence** (`qa/licence.mjs`):
  - `dist/assets` holds a separate chunk containing the AAC encoder, and the main chunk does not contain it (grep for an encoder symbol);
  - the chunk is not requested on a page load or an export where native AAC exists (mock `canEncodeAudio` true);
  - About → Open-source licences shows the LGPL line and the links (en + hi);
  - the about privacy line shows.

---

## 5. Integration, release and process

### 5.1 Order on the integration branch
1. Both packages merged into `feat/music-w3`. The lead's T0:
   - fold `src/music/strings.ts` + `strings-reel.ts` into i18n;
   - resolve any import nits.
2. **Joint ACs** (Review DA runs them on the integration branch):
   - **AC-J1 song-first flow:** Music → Postique beat ▶ → sheet → Use → Templates for this song (Long) → card → editor (Music tool open, song set, Long) → play with music → Preview → Save → "Saved with music", and the file has AAC;
   - **AC-J2 template-first flow:** Home "Reels with music" card → editor → Music → Add music → My songs → add a file → finding → Use → section drag → Save → AAC with the My song's section;
   - **AC-J3 back:** every row of W1's table + §3.8 + overlays inside the editor (AddMusicSheet over the editor: Back closes the sheet, not the editor);
   - **AC-J4 regressions:** `qa/same.mjs` 0 diffs for non-beat templates; `qa/exports.mjs`, `qa/safezones.mjs`, `qa/feed.mjs`, `qa/drafts*.mjs`, `qa/back.mjs` all pass; android/ci/smoke.sh still sees `screen home`.
3. **Owner review:**
   - an artifact page with phone-real shots (390/360, en + hi) of every screen and sheet detent: Music tab (both segments, search, empty, offline), mini player, song sheet, Templates for this song, editor Music (no song / with song / short song), Add music sheet, save sheet, share (with / without music), About licences;
   - plus 3 exported MP4s with sound.
   - Then a debug APK → owner phone test (sync by ear on Postique beats and on one own song).
4. **Library gate:**
   - the owner's keep list from S3 round 2 → `node scripts/music-index.mjs --from <round-2 out>` → `music/v1/` committed (the lead T0, or the S3 session);
   - round-1 fixtures that the owner did not keep get `hidden: true`.
   - **Only then merge to main** (that deploys and flips the flag for everyone).

### 5.2 Process notes for the lead
- **Run W3a and W3b in parallel. The file lists above are exhaustive and do not overlap.** The contract files are owned as stated in §2.
- **Hot spots:** W3b owns Editor/LiveCanvas/export/ExportSheet/codec; W3a owns App/Home/shellFlags. No other builder may touch them while W3 runs.
- **Status pings** every 15 min; builders report at 300K context.
- **Review DA focus:**
  - W3a: offline/cache/LRU and the back table;
  - W3b: memory (streaming decode), clock sync, honest silent paths, the licence chunk.
- **Sizes:** W3a ≈ L, W3b ≈ L (task 0 + port M, editor bar M, My songs M). If W3b runs long, "Also save a silent copy" (SHOULD) and the keyboard on the SectionPicker are the first to drop to LATER.

### 5.3 Out of scope (W3)
- Trending (segment, rows, Apple previews, the Instagram card) → LATER (D-049/D-050).
- Per-cut transitions, more photo slots for Long, video clips (reels-v1 Part C), new templates.
- The editor and settings restyle (Look steps 2–3), apart from the new Music panel itself, which follows the mockup.
- Remote flag switching, cloud sync of My songs, trimming or editing songs, tap-tempo or manual BPM correction (LATER: "×2 / ÷2" if octave errors show up on real songs).
- A separate "Add photos" screen (the editor's Photos tool covers it).
- MediaRecorder with mixed audio (S2: not recommended; it breaks sync).

---

## 6. Risks
1. **The owner's phone has no WebCodecs H.264.**
   - Then every Reel there saves silent, and the headline promise fails on that phone class.
   - The emulator has none; real mid-range phones usually do (hardware encoder), but this is unproven.
   - Mitigation: task 0 first, honest copy, and OQ-W3-2.
2. **Beat detection on real songs (vocals, rubato, Bollywood tempo changes)** is untested. The fixtures are clean electronic tracks.
   - Expected failures: octave errors (half/double tempo), plus phase on intros.
   - Mitigation: the `conf` value, start defaulting to the loudest window, owner phone test on 3 of their own songs. "×2/÷2" stays LATER unless the test fails.
3. **Memory/time on 3 GB phones:**
   - a streaming decode via Mediabunny in a Worker is new code, and the fallback `decodeAudioData` (≤ 12 MB) still peaks around 60–90 MB;
   - 600-frame exports plus audio on mid-range phones can take 30–40 s.
   - Mitigation: AC-B3 heap bound, the 12 MB cap, reusing packets in the size retry, the progress UI.
4. **AAC patent and LGPL licensing** of the WASM encoder is unchecked (S2 risk 5). The platform encoders are licensed by the OS vendor, and the WASM one is not. See OQ-W3-1.
5. **Library hosting:**
   - binary files in a public repo (≈ 5–15 MB per revision; append-only);
   - Pages bandwidth (fine at this size);
   - the first-use download on slow 4G (≈ 600 KB per track, 2–5 s): the ring shows progress.
   - The round-2 tracks are not yet approved, which gates the merge, not the build.
6. **Preview sync perception:** `outputLatency` is 0 or wrong on some WebViews with Bluetooth. The export is still exact; the preview may look late on BT headphones.
   - Mitigation: the measured value in task 0. If wrong, a fixed BT offset is LATER.
7. **Only 2–3 beat templates** (flashcut, countdown, beatdump if OQ2 shipped). "Templates for this song" and the Home section look thin until wave V1. This is a product risk, not a technical one.
8. **Instagram muting My songs** that match copyrighted recordings. This is outside our control; the copy says so, plus the silent-copy SHOULD.
9. **Hot-file contention:** Editor.tsx/export.ts were just changed by W2. W3b must start from a main that already has W2 and the lead's T0.

---

## 7. Owner questions (batched; builders proceed on the defaults)
- **OQ-W3-1. AAC encoder licence (patents + LGPL).** Phones without a native AAC encoder (S2 found none in CI Chrome or the emulator) use a WASM AAC encoder taken from FFmpeg (LGPL 2.1+). AAC encoding can need a patent licence, which the phone maker's built-in encoder already covers, but ours does not.
  - **Default:** ship the WASM AAC encoder as a separate lazy file, with the LGPL notice in About (§4.8). Flag it for a **licence review before the Play Store launch**. If the review says no: the WASM path is switched off and those phones save silent, with the honest copy that already exists.
- **OQ-W3-2. If the owner's phone (task 0) cannot encode H.264 in WebCodecs**, what should Save do?
  - **OWNER ANSWER (D-051): no silent save. A slow phone may be slow, but it still saves WITH music.** W3b task 0 picks the slow path after the real-phone check, then the lead decides:
    - (a) a native Android encoder (Media3 Transformer / MediaCodec). It is frame-exact, gives MP4 + AAC, and is usually fast. It needs a new APK (NATIVE_API 3).
    - (b) a WASM H.264 encoder, frame by frame. It is slow but OTA-only. Its licence needs checking: x264 is GPL; openh264 builds are not covered by Cisco's patent licence.
    - The progress copy shows the honest time, e.g. "This phone takes a little longer: about 1 min".
    - Silent export stays only as a last-resort error path; it is never the plan.
- **OQ-W3-3. Postique beats need the internet the first time each one is played** (≈ 600 KB each). Offline, only songs already played, and your own songs, work.
  - **Default:** yes, download on first use. Do not bundle any track in the app (keeps the OTA small, per the plan).
- **OQ-W3-4. "Reels with music" on Home: Personal and Creator sides, or Personal only?**
  - **Default:** both sides, above the section head. It is a one-line change later.

## Merged
dee5426 (2026-12-17, D-054). Review DA: 1 MUST fixed (musicFirst leak 69da2c9), 0 regressions vs main. Polish (fix/music-w3-polish 9f914c6): SHOULDs a-e. Merged with main 101bffd (95a08ea). CI run 49941607209 green. Shots design/music-w3-polish ef30329. Owner page 4Wsz7Jrc8uF9jbk2qvKJpM.
