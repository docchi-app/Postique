# Study: music as an engine (engine 4, beside the scout and the template factory)

Status: design study (Plan DA), 2026-12-18. Read-only on app code. No audio rendered for this study.
Inputs: features/music.md, music-w3.md, b048-beat-hits.md, b050-auto-hits.md, trend-scout.md, D-047..D-059,
`src/music/*`, `src/engine/beat/*`, `music/v1/` (index, maps, CREDITS), branch `spike/beats-gen` (`music-gen/`, `spike-notes/S3.md`), web checks on licences (sources at the end).
Sibling: study A (template factory) owns the core template schema. Section 4 lists what music needs from it.

---

## 0. The short version

1. **What we have works, but it is small and one-note.** 8 instrumental tracks, 30–40 s, all made by our code. The plumbing is strong: exact beat maps, exact A/V sync, hits, drop starts. The music itself is the weak part. The owner only really liked the 2 EDM tracks. Creators mostly post with songs that have vocals and a hook people know. We have no vocals and no songs people know.
2. **A monthly music factory is possible with the generator, for some genres only.** Synth-native genres (EDM, trap, phonk-like, jersey club, amapiano-like, lo-fi, house) are in reach. Acoustic Indian timbres (shehnai, real dhol), vocals and chants, K-pop and Bollywood songs are not. The factory needs a fixed recipe: scout brief → candidates → objective gate → owner listening gate → publish.
3. **For the "hero" moments (Holi, Diwali, wedding season, Eid) buy a few tracks from human producers, on a full buyout.** This is the cheapest way to get vocals, chants and real instruments with low legal risk.
4. **Do not use royalty-free libraries or AI music services for the shipped library yet.** Our library is public (public repo, public Pages folder, plain-file downloads). Most library licences forbid exactly that ("standalone redistribution"). AI service terms are still moving, and some ban Content ID registration, so we could not protect a track if someone claims it.
5. **Trending songs stay "later".** No licence-safe path lets us play a trending song in sync before launch. The honest pre-launch option is a silent save plus "add this song in Instagram at m:ss", without our own preview audio. Real trending music needs a label deal or Meta's Audio API, both after launch.
6. **Templates must state their music as data.** Today the link is a hard-coded table (`suggest.ts`) and a closed list of 4 vibes. A new genre (say amapiano) is silently dropped by today's app. Study A's schema needs a `music` block (section 4).

---

## 1. Where we are (honest state)

### 1.1 Library
- 8 tracks in `music/v1/`, index `rev 4`: Desi 2 (Dhol Bounce, Desi Swag), Lo-fi 3 (Chai Break, Monsoon Window, Rooftop Tabla), Devotional 1 (Kirtan Rush), EDM 2 (Neon Drop, Baraat Trap).
- Each is 35–40 s, about 600–640 KB AAC, −14 LUFS, a whole number of bars, loops cleanly.
- Each has an exact beat map (beats, downbeats, sections with energy, the drop) and, since B-048, a `hits` list. Only 3 tracks have rolls (Baraat 37 hits, Neon 42, Dhol 20). The other 5 have none.
- Hosting: committed once, append-only, content-hashed names, copied into Pages under `music/v1/`. Downloaded on first use, cached in IndexedDB. Not in the OTA bundle. About 5 MB in total.
- Credits: all synthesized by our code, plus 19 CC0 Freesound one-shots (tabla, dholak, harmonium, bells). We own the result outright. This is the strongest legal position we will ever have.

### 1.2 Generator (`spike/beats-gen`, never merged)
- Pure Node, no npm deps, deterministic from a seed. Instruments: about 470 lines of synth voices; a shared "Reels-first" arranger (`lib/reels.mjs`: hook in bar 1 over a roll, drop at 2–4 s, call-and-response switch, drop 2, 1-bar tail).
- One track = one 60–90 line file, written by an agent by hand: key, chords, grooves, roll/fill/answer patterns, mix.
- Gates already exist: `qa.mjs` (length 30–40 s, whole bars, −14 ±0.5 LUFS, decoded peak ≤ −1 dBFS, ≤ 660 KB, beat map exact, AAC lag 0 samples, clean loop seam) and `rank.mjs` (spectral movement and band balance vs the EDM references, share of dead bars).
- Render: about 20 s per track on 4 cores. Cheap.
- History of the owner's ear: round 1 "EDM good, the rest slow and okay-ish"; round 2 "I still mostly like the EDMs"; round 3 approved as "ok now" (D-052). 3 of 9 round-3 tracks were cut by `rank.mjs`, including both remaining devotional/festive ones.
- **The lesson:** the generator is good at energy, structure and sync. It is weak at "real" acoustic Indian sound and has no voice. The CC0 pool for Indian instruments is thin: no clean dhol one-shots, no shehnai, no manjira (S3 round 2).
- It lives on a spike branch. A factory cannot run from a spike branch.

### 1.3 Detection and hits (My songs)
- Beats are found on the phone in a Worker, streamed (≈ 2 MB peak). B-050 adds drops and rolls, also on the phone.
- Measured on our own tracks and our own negatives only. Real songs with vocals, tempo drift and Bollywood rubato are **untested** (B-050 "Known limits"; B-051: downbeat phase sometimes 2 beats off on clean pop). The owner can test locally with `node scripts/hits-eval.mjs`.
- Safe failure: when unsure, no hits, plain beat grid.

### 1.4 Editor flow
- Two ways in: Music tab (song first) and Add music inside a Reel template.
- Only 3 beat templates today (flashcut, countdown, w2-beatdump). `suggest.ts` maps them to vibes by hand.
- Short 8–10 s or Long 15–20 s, section picker, Synced to beat, 8 transitions, save WITH sound (fast path or B-042 slow path).
- Covers: one gradient per vibe. 8 tracks are fine; 40 tracks with 4 covers will look like one track.

### 1.5 Quality gap vs what creators use
| What creators use on Reels/Shorts in India | Do we have it? |
|---|---|
| A trending song with a known hook, often the exact 10–15 s that is trending | No (trending deferred, D-049) |
| Bollywood/Punjabi songs with vocals | No (no vocals) |
| Remixes, mashups, slowed + reverb, sped-up edits | No (and these are someone else's songs) |
| Beat-heavy instrumentals for transitions and photo dumps (phonk, EDM, trap, bass-boosted) | Yes, partly (2 EDM tracks, good) |
| Chill background for aesthetic posts (lo-fi, acoustic) | Yes (3 lo-fi), synth-sounding |
| Festival sound (dhol, shehnai, bells, aarti) | Weak (1 track; acoustic timbres are our weakest) |
| Original audio / voice-over | Not our job; users add it in Instagram |

Read: our library is a **beat bed**, not a song catalogue. That is fine for a template app if we are honest about it. Its job is: make the Reel look and feel cut to the beat, and save with sound so the post is finished. The user can still swap the sound in Instagram. Our edge is sync quality and zero legal risk, not the song.

---

## 2. A music factory

### 2.1 What "a track" must be (the bar)
A track is good enough when all of these hold:

**Objective gate (machine, every track; fail = not shown to the owner)**
1. Today's `qa.mjs` checks: 30–40 s, whole bars, −14 ±0.5 LUFS, decoded peak ≤ −1 dBFS, ≤ 660 KB, beat map exact, AAC lag 0, loop seam clean.
2. **Reels windows are all alive.** Every Short (8–10 s) and Long (15–20 s) window that starts on a downbeat has no dead bar (> 3 LU under the loudest bar). Today `rank.mjs` measures dead bars for the whole track only.
3. **Hook early.** The hook or drop is in the first 4 s, or the map's `drop` is where the default start goes (D-052 rule).
4. **Hits self-check.** `scripts/music-hits.mjs` runs and its max error stays ≤ 1 frame. Tracks with a build have ≥ 1 roll before the drop (the owner liked the Baraat roll; it is what makes cuts feel "edited").
5. **Phone-speaker check.** Most people hear a Reel on a phone speaker, which drops almost everything under about 150 Hz. Check that the 150 Hz–5 kHz band carries the groove (kick click, snare, hook), not only the 808. New check; cheap (one band-pass and a loudness ratio).
6. **Distinct from the library.** Not too close to an existing track: compare BPM, key, drop profile and a chroma fingerprint of the hook. Two near-twins waste a slot.
7. **Original.** Melodies are rule-made from seeds; no quotes of known songs. The brief may name a genre, never a specific song ("in the style of X" is a passing-off and copyright risk). One rule-based check: the hook's interval sequence must not match a small hand list of famous hooks for the occasion (e.g. well-known Holi or wedding songs). Cheap, imperfect, but it shows care.
8. Licence file: every sample used is CC0 or covered by a licence on file (section 2.4), listed in CREDITS.

**Owner listening gate (human, every track)**
- One review page per batch (the S3 listening page pattern): each card plays the track, a Short and a Long window from the default start, and a 6-frame strip of a beat template cut to it.
- Verdict per track: keep / fix (one line, specific: "dhol too thin") / drop. One fix round, then keep or drop.
- Listen on the phone speaker, not headphones. Say this on the page.

### 2.2 Which genres the generator can do (my estimate; owner ear decides)
| Genre / occasion | Generator fit | Why |
|---|---|---|
| EDM, big-room, trap, "baraat trap" | High | Already the owner's favourite. Synths are native. |
| Phonk (drift phonk, Brazilian funk-phonk) | High–mid | Cowbell, distorted 808, hard kicks are all synthesizable. The genre's vocal samples are not (and must not be lifted). |
| Jersey club | Mid–high | The kick pattern and chops are simple; our formant "vox" can do chops. Needs a new groove preset. |
| Amapiano | Mid | The log drum is a synth sound (pitched sine with a click). Shakers and piano are fine. Vocal hooks: no. |
| Lo-fi, chill house | Mid | Done already; sounds synthetic. Better with a CC0 or bought keys/guitar kit. |
| Afrobeats | Mid–low | Needs live-sounding percussion and guitar; synthesis sounds like a demo. |
| Bhangra / wedding dhol, Lohri | Mid–low | Rhythm is easy; a real dhol sound is the gap (no clean CC0 dhol). |
| Holi, Diwali, aarti, Eid (qawwali, nasheed feel) | Low | Needs shehnai, bells, chants, claps, or voices. Two festive tracks were already cut by rank. |
| K-pop, Bollywood songs | Very low | They are songs: vocals, lyrics, production. Out of scope for synthesis. |

### 2.3 Cadence and cost (generator)
- **Monthly, 4–6 candidates, aiming to keep 3–4.** More is pointless: the owner's ear is the bottleneck, and a large library of similar beds helps no one.
- One factory session per month (Opus or Sonnet, high): read the scout's music briefs, write 4–6 track files from genre presets, render, run the gates, build the listening page. Estimate: **S–M per month** once presets exist; the first month that adds a new genre preset is **M**.
- A year at that pace: about 40–50 tracks, about 30 MB in the public repo (append-only). GitHub and Pages handle that size; still, keep the 660 KB cap.
- The generator must leave the spike branch first (one-off **M**): move `music-gen/` into a tools folder on main (or a separate repo), keep it out of `public/` and out of the app bundle, add `qa.mjs` + `rank.mjs` + the new checks as one `music-gen/gate.mjs`.

### 2.4 Other sources: compare
Prices are rough (no quotes taken). Legal notes are from the licence pages listed at the end; a lawyer should check the ones we pick.

| Source | Cost | Quality | Legal risk for us | Fits our hosting? |
|---|---|---|---|---|
| **Our generator** (+ CC0 one-shots) | Agent time only | Good for synth genres; weak for acoustic Indian, no vocals | Lowest. We own it. | Yes |
| **Generator + a paid one-shot/sample pack** (dhol, shehnai, tabla, claps, chants) | One-off, about the price of a sample pack (tens of USD each) | Lifts the Indian timbres a lot; still no lead vocal | Low if the pack's licence allows use in compositions that are then distributed (most do) and we never ship the raw samples. Check each pack's text for "apps" and "redistribution". | Yes (only the mixed track ships) |
| **Commissioned producers** (Indian freelancers or a small studio), full buyout, work-for-hire, with stems | Roughly ₹5K–30K per track (estimate; vocals and live players cost more) | Highest: real dhol, shehnai, chants, short vocal hooks | Low with a written contract: copyright assigned to us, warranty of no uncleared samples or voices, no Content ID registration by the producer, stems delivered | Yes |
| **Royalty-free libraries, free** (e.g. Pixabay) | Free | Mixed | Medium–high. The licence allows use inside a larger work (an app), but bans "standalone" distribution. Our tracks are plain files on a public URL and in a public repo: that reads as standalone. Some tracks are in Content ID, so users' Reels can get claims. | **No**, not as hosted today |
| **Royalty-free libraries via partner API** (e.g. Epidemic Sound) | Partner agreement (enterprise pricing, not public) | High, large catalogue, safelisting against claims | Low once signed, but terms (caching, offline, sublicence to users) are in the contract, not public | Needs a backend and API keys; streaming, not our append-only files. A post-launch business deal. |
| **AI music API with a UGC sublicence** (e.g. Mubert) | Published plan with sublicensing about USD 499/month | Generic; good for beds | Medium. Sublicensing only on the top plan; their terms ban registering tracks in Content ID, so we could not defend a track | Partly (per-user credentials model; needs a backend) |
| **AI song makers** (Suno, Udio, Eleven Music) | Subscription | Can make vocals and full songs, the only cheap path to "songs" | Medium–high and moving. Suno and Udio settled with some labels in 2025–26 and are switching to new licensed models, with download and commercial-use limits that change by plan; Sony had not settled as of April 2026. Eleven Music claims commercial clearance (Merlin/Kobalt deals) but rights depend on the plan's table. Pure AI output may not be copyrightable, so we could not stop copies. Brand risk: "AI slop" is the exact thing the brand rejects. | Technically yes |

**Recommendation**
1. **Base engine = our generator**, made into a factory (MUST). Lift its weakest sounds with **one paid, licence-checked Indian one-shot pack** (SHOULD; owner question 2).
2. **Hero tracks = commissioned, 2–4 per year**, for the occasions that matter most in India (Holi, wedding season, Diwali; maybe Eid). Full buyout contract (SHOULD; owner question 1).
3. **No free royalty-free libraries, no AI song makers in the shipped library before launch.** Re-check AI terms each quarter (the scout's quarterly run can note changes). An AI tool may be used as a private sketch pad for ideas, never shipped (owner question 3).
4. **Partner APIs (Epidemic and similar) = after launch**, only if usage shows people want more and better music than we can make, and only with a backend.

### 2.5 The factory, step by step (monthly)
1. **Day 1, scout run** (engine 1) adds a short "music brief" per idea and per occasion: genre, BPM range, energy, mood, must-have sounds, occasion, dates. (A small edit to the Scout prompt; the lead owns it.)
2. **Days 2–5, owner reviews the scout** as today. Approved ideas carry their music brief.
3. **Days 5–8, factory session** (new scheduled task or spawned by the lead): writes 4–6 candidates for the approved briefs plus 1 "rising genre" track (from the scout's signals), renders, runs `gate.mjs`, builds the listening page. Output on branch `music/YYYY-MM`. Never main.
4. **Owner listening gate** (one page, with the template strip). One fix round.
5. **Publish**: lead merges kept tracks through `scripts/music-index.mjs` + `scripts/music-hits.mjs` (append-only, index `rev + 1`), with the occasion and window fields (section 4). Templates that use them merge in the same release.
6. **Season**: out-of-season tracks are not hidden (drafts need them). They sort lower outside their window. `hidden` stays only for dropped tracks.
7. **Twice a year**: drop or re-render the weakest tracks by usage, once engine 3 (usage ranking) exists. Re-render = new hash, old file kept.

Commissioned hero tracks enter at step 5 with the same objective gate (beat map from the producer's session BPM plus our detector to confirm it; stems let us build an exact map).

---

## 3. Trending, later

### 3.1 What we can't do (unchanged)
- Apple previews: no sync with video, no analysis, no caching (music.md Q1). Spotify analysis is banned and previews are gone. Deezer is non-commercial. Scraped Indian streaming APIs are unofficial.
- So no in-app trending audio in a saved or previewed Reel, before or after launch, without a licence.

### 3.2 Options
| Option | What the user gets | When | Notes |
|---|---|---|---|
| **A. "Add in Instagram" card, no audio from us** | A trending song name (from the Apple chart metadata or YouTube Data API), our Reel cut to that song's tempo (BPM from a licensed metadata source), saved silent with "add <song> in Instagram, start at m:ss" | At launch, if the owner wants it | Tempo-only sync: cuts drift against the real song unless the user starts it at the right point. Spike S1 (alignment) has no reported result in the KB; it must answer this first. Ships the D-048 card without the in-app clip. |
| **A+. Apple 30 s clip only in the picker** | As A, plus hearing the clip while choosing (never in the editor or preview) | At launch, after asking Apple whether a non-selling app counts as "promoting" | Needs "Provided courtesy of iTunes" + the badge. Owner rule "no leaving the app to listen" is met only in the picker. |
| **B. Instagram Audio API** | Pick an Instagram sound inside Postique; it is attached when publishing | After launch, maybe never | Business/Creator accounts only, Facebook Login, server-side publishing via the content API, only sounds cleared for third-party use, preview of a Reel with attached audio not supported. It breaks two product rules: no accounts, nothing uploaded. |
| **C. Label/publisher deal** (Indian labels have licensed catalogues to short-video apps before) | Real songs with sound, saved with the Reel | After launch, with traction and a budget | Minimum guarantees, reporting, takedown duties, a backend. D-047 says the licensing budget is decided after launch. |
| **D. "Trend-shaped" originals from the factory** | Our own tracks in the genre, tempo and energy of what is rising (e.g. a phonk or jersey-club bed when those rise in India) | Now (part of the factory) | Legal if we copy a genre, never a song. This is the "trend setter, not copier" line from D-059 applied to music. |

**Realistic plan**: D now (it is the factory). A or A+ at launch only if S1 shows acceptable alignment; otherwise leave trending out of launch. B and C after launch, decided on usage data.

---

## 4. Music ↔ templates

### 4.1 Today
- A beat template has `beat: BeatPlanSpec` (cutEvery, outro, accents, autoPref, stillBeat). Good: timing is in beats.
- Which songs suit which template lives in `src/music/suggest.ts`, a hand table of 3 templates → vibes.
- `Vibe` is a closed union of 4 (`desi | lofi | edm | dev`), and `library.ts goodEntry()` **drops any index row whose vibe is not one of the 4**. A new genre needs an app release first, or must be squeezed into one of the 4 chips.
- Tracks carry sections with energy, a drop and hits. Templates do not say what they want from them (e.g. "the reveal lands on the drop").

### 4.2 Schema needs for study A
Study A owns the schema. Music asks for these fields. Names are suggestions.

**On a template (`music` block, optional; only Reels/beat templates use it)**
| Field | Type | Meaning |
|---|---|---|
| `music.role` | `'beat' \| 'bed' \| 'none'` | beat = cuts follow the song (needs a beat map); bed = any song as background; none = silent template |
| `music.genres` | `string[]` | Open tags from a shared list (e.g. `edm`, `phonk`, `bhangra`, `lofi`, `amapiano`). Matched against track tags. Not the 4 UI chips. |
| `music.moods` | `string[]` | `hype`, `chill`, `romantic`, `devotional`, `funny`, `nostalgic` |
| `music.bpm` | `{ min, max }` | Usable tempo. Half or double time counts (a 70 BPM song works as 140). |
| `music.energy` | `'low' \| 'mid' \| 'high'` | Energy at the start window |
| `music.start` | `'drop' \| 'hook' \| 'bar1'` | Where the song section starts by default |
| `music.align` | list of `{ moment, to }` | Template moments that must land on song moments: e.g. `{ moment: 'reveal', to: 'drop' }`, `{ moment: 'cuts', to: 'hits' }`, `{ moment: 'end', to: 'phrase' }`. The plan compiler reads this instead of fixed rules. |
| `music.minBars` | `{ short, long }` | Bars the template needs; a track shorter than this is not suggested |
| `music.suggest` | `string[]` | Ordered track ids (first = default when the template opens). Filled by the factory when it makes a track for this template. |
| `occasions` | `string[]` | Shared with the scout calendar: `lohri`, `holi`, `eid`, `ipl`, `wedding`, `diwali`… (template-level, not music-only) |

**On a track (index row; index `schema: 2`, additive)**
| Field | Meaning |
|---|---|
| `vibe` | Stays: one of the UI chips (old apps keep working). New tracks always map to one of the 4 until the UI gets more chips. |
| `genres`, `moods`, `occasions` | Same shared lists as the template |
| `energy` | Start-window energy (from sections) |
| `window` | `{ from, to }` MM-DD: when it sorts high (festival seasons) |
| `source` | `{ kind: 'gen' \| 'commissioned' \| 'licensed', licence: '<id in CREDITS>' }` |
| `cover` | Per-track cover art id (the 4 gradients won't scale past ~15 tracks) |
| `forTemplates` | Template ids the track was made for (reverse of `music.suggest`) |

**Shared vocabulary file**: one `taxonomy.json` (genres, moods, occasions, with English + Hindi labels) used by templates, tracks and the scout. The scout writes briefs in it; the factory tags in it; the app filters with it.

**Matching rule (for "Templates for this song" and "Suggested music")**: a template and a track match when role is beat and the track has a map; BPM fits (with half/double); at least one genre or mood is shared; energy is within one step; the track has enough bars. Rank by `suggest` first, then occasion in window, then shared tags. This replaces `suggest.ts`.

**What study A must decide**: where the `music` block lives (in template data or in code), and how the plan compiler gets `align` (today `compilePlan` hard-codes drop and roll handling from B-048).

---

## 5. Phasing

### MUST (5)
| # | Item | Size | Why |
|---|---|---|---|
| M1 | **Generator off the spike branch** into a tools home on main (not `public/`, not in the bundle), with one `gate.mjs` = today's qa + rank + the new checks (Reels windows alive, hook early, hits, phone speaker, distinct) | M | A factory can't run from a spike. Gates make the owner's time count. |
| M2 | **Open genres in the app**: `genres`/`moods`/`occasions` on tracks, index `schema: 2` (additive), vibe stays the chip; per-track covers | S–M | Today a new genre is silently dropped. Must land before the first new-genre track. OTA only. |
| M3 | **Template `music` block** (with study A) and a matcher that replaces `suggest.ts` | M | Template factory output must say what music it wants, or every new template needs a hand edit. |
| M4 | **Monthly factory run**: scout prompt gains music briefs; factory session (4–6 candidates → gate → listening page → owner → publish) | S per month after M1 | The engine itself. |
| M5 | **Real-song check of detection** before any marketing of "auto beats on your songs": owner runs `hits-eval.mjs` on 10 of their songs; fix B-051 phase issue if it shows | S | My songs is the path to the songs people actually want; it must not feel broken. |

### SHOULD
- One licence-checked Indian one-shot pack (dhol, shehnai, claps) for the generator. S.
- 2–4 commissioned hero tracks a year, first one for Holi (around 22 March 2027: brief by mid-January, so the producer has 4–6 weeks). S of lead time each + budget.
- Rolls in every new track that has a build (gate check). S.
- Season sorting (`window`) in the Music tab. S.
- A 6-frame "template strip" on the listening page, so the owner judges music with the cut, not alone. S.

### LATER
- Trending option A/A+ (after S1 answers alignment; Apple question first).
- Instagram Audio API or a label deal (after launch, with usage data and a budget).
- Partner library API (Epidemic-style) with a backend.
- AI song makers, re-checked quarterly.
- Usage-based retirement of tracks (needs engine 3).
- More UI chips than 4 (once the library passes ~25 tracks).

### Suggested order
M1 + M2 together (one builder, OTA) → M3 with study A → M4 first run (February, aim: Holi + one rising genre) → M5 any time (owner, local).
Holi 2027 is around 22 March (confirm against the scout's calendar). A Holi track from the factory needs the January–February runs. A commissioned Holi track needs the brief out by mid-January.

---

## 6. Risks
1. **Licences.**
   - Any third-party audio in our public repo or on a public URL may count as standalone redistribution. Rule: only own, CC0, or bought-out audio ships in `music/`.
   - Sample packs: read the actual licence text for "use in apps / interactive products"; keep the text on file next to CREDITS.
   - Commissioned tracks: assignment of copyright, warranty, no Content ID registration by the producer, stems.
   - AI services: terms move monthly (Suno/Udio label settlements, plan-based rights); some forbid Content ID, so we can't defend the track.
   - Content ID / Instagram rights matching: if someone uploads our track to a distributor and claims it, our users' Reels get flagged. Keep provenance (git history, render logs); consider registering hero tracks with a rights-management service later.
   - AAC encoder licence (OQ-W3-1) is still open and is a Play-launch item, not a factory item.
2. **File sizes.** 660 KB × 50 tracks a year ≈ 30 MB in the public repo per year, append-only. Fine for now; if it grows past ~200 MB, move `music/` to a separate repo or a bucket. First-use download on slow 4G is 2–5 s per track (unchanged).
3. **Play policy.** We ship pre-made tracks, not a generator in the app, so Play's AI-generated-content rules for in-app generation do not apply to the factory. Music licences and the LGPL notice must be in About. Using an AI service inside the app would change that (and needs user reporting tools), so don't.
4. **Owner time.** One listening page a month plus the scout review. If the owner can't listen, the batch waits; never ship unheard tracks.
5. **Sameness.** One arranger for all tracks ("hook over roll, drop at 3 s") makes the library feel like one song. The gate's "distinct" check plus 2–3 arranger presets per genre address this.
6. **Expectation gap.** Users will ask for "the song from that trend". Copy must not promise trending music. Music tab copy: "Postique beats: made for cuts. Your own songs: add from your phone."

---

## 7. Owner questions (≤ 4, each with a recommendation)
1. **Commission hero tracks from human producers (2–4 a year, full buyout, about ₹5K–30K each, estimate)?** Recommendation: **yes, start with one for Holi 2027**; brief out by mid-January. It is the only low-risk way to get real dhol, shehnai, claps and a short vocal hook.
2. **Buy one Indian one-shot sample pack (dhol, shehnai, claps) after a licence check, for the generator?** Recommendation: **yes**; it fixes the generator's weakest sounds for every future track. The lead checks the licence text before purchase.
3. **AI music services (Suno, Udio, Eleven Music, Mubert): ship their tracks, or not?** Recommendation: **not before launch.** Terms are moving, rights depend on the plan, some ban Content ID, and the brand rejects "AI slop". Re-check each quarter in the scout's wide run.
4. **Trending at launch: ship the silent "add in Instagram at m:ss" card (tempo-only cuts, no in-app clip), or leave trending out of launch?** Recommendation: **leave it out unless spike S1 shows the cuts line up in Instagram**; the factory's trend-shaped originals cover "what's hot" legally in the meantime.

---

## Sources (checked 2026-12-18)
- Pixabay Content License summary and terms (standalone vs "incorporation into a greater work, e.g. an app"): https://pixabay.com/service/license/ , https://pixabay.com/service/terms/ ; Content ID note: https://mubert.com/blog/pixabay-music-licence-content-id-claims
- Instagram Audio API (Business/Creator, Facebook Login, `audio_configuration` at publish, third-party-cleared sounds only): https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/
- Sharing to Reels for developers (2023): https://developers.facebook.com/blog/post/2023/10/12/sharing-to-reels-instagram-available-to-developers/
- Epidemic Sound developer API (partner agreement, safelisting): https://developers.epidemicsound.com , https://www.epidemicsound.com/business/developers/
- Mubert API plans (sublicensing on Startup+), sublicensing note: https://mubert.com/api/plans , https://mubert.com/blog/mubert-api-sublicensing-the-hidden-truth-every-developer-must-know
- Eleven Music terms: https://elevenlabs.io/eleven-music-model-specific-terms , https://elevenlabs.io/music-api-terms ; launch with Merlin/Kobalt: https://musicbusinessworldwide.com/eleven-music-new-ai-rival-to-suno-launches-with-merlin-kobalt-licensing-deals-in-the-bag
- Suno/Udio label settlements: https://www.musicbusinessworldwide.com/warner-music-group-settles-with-suno/ , https://www.musicbusinessworldwide.com/universal-music-settles-udio-lawsuit-strikes-deal-for-licensed-ai-music-platform , https://www.opus.pro/blog/ai-music-news-april-2026
- Apple/iTunes preview terms: as summarised in features/music.md "Q1 result" (not re-checked here).
