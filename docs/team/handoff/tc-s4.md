# tc-s4 handoff (transitions-core S4, UI rows + Creator music + fill strips)
Branch feat/tc-s4 (from feat/creator-r1-fix3 @ 50ad5c9). Shots: design/transitions-core s4/ (390 + 360, en + hi).

## Done
1. Motion row (Calm | Lively | Bold) FIRST in the Reel panel (`ReelPanel.tsx` `MotionRow`, `rl-split` look). Writes `reel.motion`; shown value = `reel.motion` else the song's M2 tag (`songMotion`, from `mctx.beat.motion`) else Lively. Transitions row is behind `video` (default true: a beat template is a Reel; posts/carousels/stills have no ReelPanel). Tile previews use `lengthOf(kind, strength, 15 f beat)` + `tail` (WINDOWS no longer read by the UI) and Auto cycles the strength's pool. Strings en + hi in `reels/strings.ts`.
2. LiveCanvas reduced motion: Auto -> `{...reel, motion:'calm'}` (Calm pool) instead of a forced fade.
3. Creator music: `normalizeReel(r, tpl, stored, creator)` keeps `reel` (music + motion only; undefined when neither) for Creator docs without `tpl.beat`; codec passes `!!d.creator`. Editor: `musicOn = hasVideo(d)` opens Music tool/panel/AddMusicSheet; `MotionPlay reel={d.reel}` (playKey now includes music + motion so a song change replays); the Music panel's section length = the clip's length (`motionPlan(...).seconds[0]`, whole bars with the song). MusicPanel guards `tpl.beat` (no Short/Long for a motion post). `MOTION_MUSIC_UI = true` (Music tab LAST). ShareSheet `mkey` is filled in `creator/share/CreatorShare.tsx subjectOf` (song id/start/vol/sync, Look motion, reel motion/tr), not in Editor. The "Play with music" pill is Personal only (MotionPlay plays the Creator song itself).
4. Fill strips (D-091): SectionPicker draws `.mu-fill` (3 px, amber, under the ticks) for every roll/fill span, `rollList()` over the song's `hits` with fill treated as roll, beat = 60/bpm; none when the beat is unclear (no beats, or conf < MIN_CONF) or no hits. DOM elements (data-from/to) so QA reads them.
5. D-095 Twelve frames Short ~13.5 s: NEW optional `BeatPlanSpec.aim` (types.ts + one line in plan.ts compilePlan, outside the one-file allowance, needed: the length target lived only in plan.ts) set in wrapped12reel.plan.ts `{target 13.5, lo 11, hi 14.5, cap 14.5}`. Result: 120/124/128 bpm = 7 bars (28 beats = 2 cover + 12 x 2 + 2 end), every month >= 2 beats from 120 bpm up; 100-112 bpm: 24 beats, months 1.5 beats (a bar more = 16+ s); 70-94 bpm: 1 beat; no music Short 12.8 s, 0.8 s a month. Long unchanged. Suite expectations updated (qa/wrapped12reel-plan.mjs).
6. qa/beat-marks.mjs: the "0 ticks at middle/end" was an INDEX bug (thirds' bounds W/3 are fractional, `cols[217.33]` is undefined), not a colour problem; fixed to whole columns. Tick pixel test also widened (pale, not lime: ticks over wave bars blend to opaque light grey). Script exits 1 on any FAIL. Result 88 checks, 0 FAIL, exit 0.
7. Factory I-4: `look.tsx` `LAYOUT_FAMILIES` + `registerLayoutFamily(id, fn)`; a doc's items layer may name `family`; none registered = unchanged UI.

## Checks (all green)
tsc, build; qa trans 59447, tc-s2 6757, hits, beat 4319, wrapped12reel-plan 3567, beat-marks 88 (exit 0), creator-check 1344/1344 (docs 720/720), r1f3-play all ok, motion 0 not-ok, tc-s3-equal 12 cases 0 frames differ vs 50ad5c9, NEW qa/tc-s4.mjs 24 (Motion row first + default + write; Creator Music tool last + song survives save + reopen; fill strips x-range = roll times +-1 px). 

## Not done / flags
- Export-time (+10 %) measure not run (no pixel or encode path changed by S4).
- Personal Home song cards (`SongTemplates.tsx`) still pass no `motion` (Lively).
- A Creator Music panel has no Short/Long; its section = the no-song clip length with the song's beats (whole bars, <= 24 s).
- 100-112 bpm Short Twelve frames gets 1.5 beats a month, not 2 (cap 14.5 s); raise `aim.short.cap` to ~17 to guarantee 2 at 100 bpm (owner call).
- Files outside the S4 list touched: engine/beat/{types,plan}.ts (aim), creator/share/CreatorShare.tsx (mkey), ui/reels/MusicPanel.tsx (no tpl.beat), ui/reels/reels.css.
