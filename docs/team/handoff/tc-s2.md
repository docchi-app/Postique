# tc-s2 handoff (transitions-core S2, Personal render + templates)
Branch feat/tc-s2 (from feat/creator-r1-fix3 @ e64c8ef). Checks green: tsc, build, qa/{beat,transitions,hits,hits-detect,wrapped12reel-plan,trans,tc-s2}.mjs.
Clips (silent, 360 px, no beat overlay): design/transitions-core/s2/{fast-170bpm-lively-auto,fill-at-end-120bpm-bold-auto,twelve-frames-noCuts-120bpm-lively-auto}.mp4

## Done
- Painter reads the Schedule: `transitions.ts` `scheduleFor(spec,timing,tr)` (memo per plan+choice; points = `spec.changes(timing)` else plan cuts+end, roll flag from `timing.rolls`), `activeAt` window = `[land-len, land+tail)`, gap clamp 0.45 (from S1), Auto drift via `drift()` (1 extra drawImage/window frame), frozen key now `input:hash:cut:side:size`. WINDOWS/frames kept ONLY for TransitionRow tiles (S4 to move); `Active.change/hash` optional so TransitionRow's hand-built Active still compiles.
- Strength: `compilePlan/planFor(..., strength)` -> `BeatTiming.strength/rolls`. `inputTiming` passes `strengthOf({reel: reel.motion, song: music.motion})`. D-088: >150 BPM Lively/Bold cut EVERY beat (over cutEvery), Calm max(cutEvery,2); Calm ignores rolls (D-089). Strength undefined = legacy plan (qa suites unchanged).
- `reel.motion` in codec (`choice.ts` normalizeReel + `drafts/codec.ts` read/write; unknown value dropped; old v:1 drafts open). `BeatSource.motion` (song M2 tag) set in `ui/reels/reel.ts` beatSourceFor. NOT done: `music/ui/SongTemplates.tsx` beatSource (no motion there -> Lively on Home song cards).
- Change points as data: `BeatPlanSpec.changes(timing)` on countdown (3 steps + reveal = 4), wrapped12reel (13: 12 months incl. cover->month1 + end card), ekdor (5 stations). flashcut/beatdump need none (grid cuts + end card already read from the plan).
- `own` flag: `ChangeDecl.own`/`Change.own` (trans/types.ts); own change = type cut, no paint, still lands/counts; fixed points also take `own`, `roll`. activeAt skips own/local/cut.
- hits.ts: `endFill` — a fast run (gap <= 0.15 s, >= 5 hits in the last 2 beats, density >= 1.75x the 2 beats before, last hit within a beat of the end) at the SONG END (or its last bar line within 2 beats) counts as a roll. Case added to qa/hits-detect.mjs (synthetic env, + steady groove negative). neg-pop-lift (steady 16ths at the end) stays 0 rolls: first version (reuse rollBefore) gave it 42 false rolls, hence the stricter rule.
- qa/tc-s2.mjs (no browser): per template x bpm 0/80/104/124/150/151/170 x strengths: change counts, lands rise, window <= 0.45 gap, Auto never repeats/uses >=2 types/drifts, hash differs from Fade; D-088 gaps; rolls Lively vs Calm; codec.

## Golden diffs (expected, all intentional)
1. qa/transitions.mjs table: windows no longer straddle the cut. Flashcut Long no-music Lively (12 f beat): flash/zoom/glitch 5 before + 2 tail, slide/whip/fade 5 before + 0 (was flash 1+5, zoom 1+6, slide 3+3, whip 2+2, glitch 0+6, fade 3+3). Strongest frame: mix types at -1, punch at 0/+1. Test updated; checks "no pixel changes outside the window", seeded, seek==play, cost (<=1 live draw/frame, frozen <= cuts) still pass.
2. Glitch strength now ramps to its peak on the landing (was a flat 0.5 before the cut) so the peak is on the beat.
3. Every Reel at music >150 BPM: Lively/Bold change on every beat (was template cutEvery).
4. noCuts templates (countdown, wrapped12reel, ekdor) now get a transition at every step/month/station (was end card only).
5. Auto (Reel): new pools + 1.03 drift (S1's), no more `autoFor`. Frozen-frame cache keys changed (hash).
6. qa/beat.mjs untouched, still green (its activeAt asserts are loose).

## Left / flags for the lead
- Edited non-S2 files minimally (needed): trans/{types,schedule}.ts (own/roll flags), beat/{types,plan}.ts (spec.changes, strength, rolls), drafts/codec.ts, ui/reels/reel.ts (one-liners). hits.ts end fill covers the SONG end only; a mid-song section end (SectionPicker) with a fill that is not at a drop or the song end is NOT detected (needs the reel's end passed in, or a detector over every phrase end: false-roll risk, see neg-pop-lift).
- Photos-exceeded `repeat` punch (D-089) is not used by the plan path (hitCuts thins rolls to 9 f and the template cycles photos); the scheduler supports it, the painter doesn't get `photos`.
- ekdor stations are camera pans of one scene: a full-frame transition over each is per AC1; mark them `own` in ekdor.ts changes() if the owner dislikes it on review.
- `qa/transitions.mjs` needs vite on :5173. Preview = export: both call renderFrame -> same schedule, hash in the key; no separate check beyond that.
- S4: TransitionRow tiles still use WINDOWS/old compose params; plan strength is NOT yet set by any UI (reel.motion absent = song tag else Lively).

## Round 2 (lead fixes, 2nd commit)
- Section-end fills: detector now also emits `fill` hits (new Hit kind, same strict endFill rule, any beat of the song; song-end fill stays `roll`). The plan ignores `fill` except in the last 1.5 s before the section end (outroFrame, or the reel end), where 3+ of them become roll cuts (Lively/Bold; Calm ignores). hitCuts' accent branch now guards on kind==='accent'. library.ts validator accepts 'fill'. mine.ts HITS_V NOT bumped: My songs analysed before keep no fills until re-analysed (bump to 2 if the lead wants them re-run).
- QA: hits-detect (mid-song fill found as fill, none without), hits.mjs plan cases (fill before the section end = roll cuts, Calm ignores, 4 s earlier none, 2 hits none, no fill = old plan). All suites green.
- Sound clips (*-sound.mp4, same folder, real song audio from music/v1): fast-170bpm (Baraat sped x1.17), fill-at-end-baraat (real fill+drop), twelve-frames-noCuts-dhol, mid-song-section-end-fill-nodrop (Baraat from 6.5 s, drop hit removed and rolls turned into `fill` hits, the end card at 13.25 s where the real fill ends: 4 roll cuts).
