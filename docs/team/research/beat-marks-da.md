# Plan DA: beat marks (feat/beat-marks)
Code read at origin/feat/creator-r1-fix3. Verdict: buildable, but AC1 as written cannot prove beats are right, AC3 would never fire for Postique songs, and the pulse spec clips the ring. Fix the 5 MUSTs first.

## Answers to the brief
1. **Are beats/downbeats/conf filled?**
   - My songs: beats, downbeats, conf set at analysis (`src/music/mine.ts:216`), passed through `toSong` (`mine.ts:107,112`). **conf was added ~2026-12-18**; rows analysed before then have beats but `conf === undefined`, and the later hits pass never writes conf (`mine.ts:224` comment: only hits/hitsV). So old songs = "unknown", not "unclear".
   - Postique songs: beats/downbeats/peaks only when the map is loaded (`library.ts:193`); **conf is never set** (`library.ts:180-194`). Maps come from music-gen (exact), so treat src 'own' as confident.
   - Editor only renders the picker when `ctx.state === 'ready'` (`MusicPanel.tsx:62`); 'remote' with no beats = 'missing' (`useMusic.ts:68`). Drafts store only id/start/sync/vol (`types.ts:17`), so old drafts read the song fresh: no stale beat data.
2. **Calm/slow fallback when conf is low? NO.** `beatSourceFor` ignores conf (`reel.ts:28`): cuts still follow the detected beats; snap still goes to detected downbeats (`SectionPicker.tsx:27`). The only effect of low conf is no hits (accents/drops) (`hits.ts:148`). True fallback is user-driven: sync off = fixed 0.8 s cuts (`strings-reel.ts:31`).
3. **MIN_CONF 1.25:** calibrated on 9 files only: beatless pad 1.2, real tracks 1.3-3.3 (`hits.ts:20`). OK as the trigger (same number the engine uses, so the note matches behaviour), but it misses the common failures with HIGH conf: half/double tempo and wrong downbeat phase (`detect.ts:171` 165-BPM fold; `detect.ts:262-281` downbeat = biggest low-band jump). No number on screen can tell the owner those; only the pulse with sound can.
4. **Pulse / clock():** `clock()` is song-time from `ctx.currentTime` minus `outputLatency||baseLatency` (`player.ts:104-110`), loops inside [from,to]. Good enough for rAF on desktop and Android WebView, but Bluetooth latency is under-reported on Android, so the pulse will run ~100-250 ms early on BT earbuds. Sound plays only for tag 'reel' (`useSound.ts:52`), stopped when vol 0 (`useSound.ts:83`); `playing` prop is already tag 'reel' (`useSound.ts:38`). There is no "Preview" sound in the Music panel; "Preview" in AC2 = the stage's "♪ Play with music".
5. **Density/perf:** peaks are 480 buckets for the whole song (`detect.ts:326`): 3 min = 0.375 s per bucket vs a 0.57 s beat at 105 BPM, drawn 1 bar per 3 px (`SectionPicker.tsx:82`). Ticks can never be checked against the waveform; on 360 px a 3-min song at 105 BPM = ~78 bars in ~350 px = 4.5 px apart, a uniform comb.

## Pre-mortem: "I still can't tell if beats are right"
The ticks are a perfect comb by construction (extrapolated grid, `detect.ts:290`) on a waveform too coarse to show beats, so they always "look right". The box edge always sits on a tick (snap). The pulse runs ahead on BT earbuds. Postique songs never show a note, old My songs never show a note, and a half-tempo song shows a confident pulse every 2nd beat. Owner sees ticks + pulse and still has to trust it.

## MUST (≤5)
M1 **Pulse is the proof, ticks are the map.** AC2 is the primary check: pulse on EVERY beat in the box while the Reel plays with sound, downbeat stronger; also with sync off (it shows the beats, not the cuts). Inside the box draw beat ticks (all beats, small) + downbeat ticks (taller); outside only downbeats (thinned). Evidence: answers 3 and 5.
M2 **No scale pulse.** Box sits in `.mu-track {overflow:hidden}` (`reels.css:357`) with its transform owned by React (`SectionPicker.tsx:173`); scale 1.04 clips the ring at both ends (UI bar violation) and fights the translate. Pulse = an inner overlay (or box-shadow inset / border colour) opacity 0→1→0 over ~120 ms, set via ref in the existing playhead rAF (`SectionPicker.tsx:95-114`), no React state per frame.
M3 **AC3 trigger rule:** show the note only when `song.src === 'mine' && typeof song.conf === 'number' && song.conf < MIN_CONF`, or a My song with no beats. `conf === undefined` (Postique, old My songs) = no note. Import MIN_CONF from `music/hits.ts`, don't copy 1.25.
M4 **True note text** (no calm fallback exists, answer 2). Line: `Your song · ~105 BPM` / `आपका गाना ∙ ~105 BPM`. Note (mu-note warn):
   - EN: "Beat unclear: cuts follow a guessed beat. Turn off Synced to beat for steady 0.8 s cuts."
   - HI: "बीट साफ़ नहीं: कट अंदाज़े वाली बीट पर लगेंगे। हर 0.8 सेकंड पर कट के लिए 'बीट के साथ' बंद करें।"
   (labels match `strings-reel.ts:29,99`). With sync already off: EN "Beat unclear: cuts use the fixed 0.8 s timer." / HI "बीट साफ़ नहीं: कट 0.8 सेकंड के तय समय पर हैं।"
M5 **Ticks must follow the drag, and thinning must keep the snap target.** Bright-inside depends on `shown` (drag), which changes every pointermove, so AC4's "redraw only on w/song/start" contradicts AC1 (ticks would jump brightness on release). Either redraw on `shown` (cheap: <200 rects) or draw dim ticks once + a bright layer clipped to the box. When thinning outside, never thin inside the box, and always draw the downbeat at the box start (snap lands on it, `SectionPicker.tsx:29`); otherwise the box snaps to an invisible tick.

## SHOULD
S1 Gate the pulse on `player.state().id === song.id` too, not only `playing` (clock() is global, `player.ts:104`).
S2 Pulse timing: find the latest beat ≤ clock() by index walk from last index (reset on loop wrap/start change), not a filter per frame.
S3 Reduced motion: keep the pulse as an instant opacity step (no easing); it carries information. "Static tick instead" is undefined: drop it.
S4 a11y: canvas stays aria-hidden; add the note as text (not colour only); slider aria-valuetext unchanged. Tick contrast: dim ticks ≥ 3:1 against `--raised`, lime inside; check light theme if one exists.
S5 Song line hides BPM when bpm is 0 (today shows "0 BPM", `MusicPanel.tsx:109-110`).
S6 QA set: add a half-tempo or swung song and one BT-earbud check; QA must listen, not just screenshot (3-s clip with sound).

## LATER
L1 Zoomed waveform of the box section (finer peaks) so ticks can be checked visually.
L2 Optional metronome click during play; tap "beats are off" → halve/double tempo or shift downbeat.
L3 Store conf for Postique maps; re-measure conf for old My songs in the background pass.
L4 Re-calibrate MIN_CONF on a bigger set incl. speech and Indian folk/devotional.

## Corrected ACs
AC1 Ticks: inside the box, a small tick at every beat and a taller one at every downbeat; outside, downbeats only, dim, thinned to every 2nd/4th bar if <4 px apart (never thinned inside the box; the box-start downbeat always drawn). Brightness follows the box while dragging. No ticks when the song has no beats.
AC2 Pulse: while the Reel plays with sound (tag reel, this song), the box gets an inner flash on every beat (downbeat stronger), timed from clock(), with sync on or off; no transform scale, nothing clipped at either end. Reduced motion: same flash, no easing.
AC3 Unsure note: only for a My song with numeric conf < MIN_CONF (or no beats): song line "~N BPM" and the M4 text (EN+HI, sync on/off variants). Postique songs and My songs without conf: no note.
AC4 Postique + My songs; 360/412/1280; no layout shift (note reserved only when shown, below the row); no React re-render per frame; drag stays 60 fps.
AC5 No regression: snapStart/barStep, drag, arrows, playhead, Personal side; creator suites + tsc + build green.
