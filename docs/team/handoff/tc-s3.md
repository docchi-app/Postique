# tc-s3 handoff (transitions-core S3, Creator motion + music)
Branch feat/tc-s3 (from feat/creator-r1-fix3 @ e64c8ef). Owner calls D-090 applied (a)(b)(c).

## Done
- NEW `src/engine/doc/moves.ts`: motion move registry. `MOVES`, `registerMove(id, def)`, `moveOf(id)`. Defs {dur, sig, shake?, wipe?, pose(u, am)}. Today's soft/slam/spin/rows/wipe moved verbatim; named aliases rise=soft, drop=slam, pop=spin, sweep=wipe. `motion.ts` has no switch on move names left (poseOf/shakeOf/moPart look up the registry; unknown id = quiet rise). `Move` is now `string`.
- `motion.ts`: `motionSchedule(n, level, music?)` = the one Schedule of a Creator clip. No song: fix-3 timing to the frame, 9 f dissolve everywhere (STEADY_LEN), type fade. Song: each frame = whole beats (bar multiple 8/4/2/1 closest to frameSeconds(n), clip <= 24 s and <= beat window), changes `must` on beats (downbeat when a bar multiple), Creator Auto pools (mostly fade; slide/zoom only on a downbeat), loop seam. `frameIn`, `mixWindow` (fade bit-equal to fix-3, slide/whip/zoom; flash/glitch dissolve), `beatsPerFrame`.
- `export.ts`: `motionPlan(input, music?)` adds `sched[]` (seconds = frames/30); `motionPainter(input, c, list, sched?)` runs off the Schedule; `exportMotion(input, onProgress, opts, music?)` muxes the song (9:16 only; 4:5 clips stay silent and untimed). A failed audio encode falls back through `record`'s existing path (silent file, never a throw).
- `render.ts`: `motionMusic(dv)` = ONLY the song in `draft.reel.music` (no default song for Status/Story, D-090a; Reel916 keeps its default). Any miss (no beats, bytes not on phone, throw) = silent.
- `MotionPlay.tsx`: new optional prop `reel` (draft.reel). With a song it times the clip on its beats and runs on the audio clock (`reelClock`), sound starts from the tap that started the play; no gesture / not ready = silent wall clock.
- `tools.tsx`: `hasVideo(d)` + flag `MOTION_MUSIC_UI` (**false** until the Editor/codec wiring below lands: no dead Music tab). On: Music tool for every Creator post, placed LAST (Items · Words · Look · Music) so r1f3-play's tool order holds; the Offer Reel keeps its own order.
- `ShareSheet.tsx`: `Subject.mkey?` joins the render cache key (`number|fmt|mkey`).
- QA: `qa/tc-s3-equal.mjs` (+ `frameHashes` in qa/motion.ts): hashes EVERY frame of the no-song clip; compare fix-3 checkout vs branch with `--diff`. `qa/tc-s3-clips.mjs` (+ `songClip`): real exports with audio, ffprobe checks, every land within 1 f of a beat.

## Results
- Pixel-equal to fix-3, no song, all frames: cr-offer n=2, cr-newin n=6, cr-prices n=6, cr-restock n=12, each Calm/Lively/Bold: 0 of 301/541/151/721 frames differ (12 cases).
- Song clips (Desi Swag 104 BPM): lands 69/138/208/277/346 + seam 415 all on downbeats, AAC audio present, length = video +-0.02 s.
- Sizes (headless, no noise, WebCodecs, wasm AAC): 24 s silent clip (n=12, no song) 11.48 MB, 13.8 s clip with song 12.08 MB (n=12 shrinks to 13.8 s with a 104 BPM song because a 4-beat frame would pass 24 s; 8-frame bars fit). 6 frames: 5.88 MB silent (18 s) / 6.81 MB with song (13.8 s).

## Checks
tsc + build green; creator-check 1344/1344 (docs 720/720; "TOO SLOW 64 s" is the same 64.5 s on the fix-3 baseline here); r1f3-play all ok; r1f3-f4 all passed; motion suite 0 failures. Clips: design/transitions-core s3/.

## Left / for the lead (not my files)
0. Flip `MOTION_MUSIC_UI` in `src/creator/tools.tsx` with items 1-2.
1. **Persistence**: `draft.reel` is only written/read for beat templates (`codec.ts` line ~143 and `beat/choice.ts normalizeReel` return undefined when `!tpl.beat`). A song picked on a Creator motion post is dropped on save until normalizeReel/codec allow `reel` when `d.creator` (S2 owns choice.ts). Needed for AC6.
2. **Editor.tsx wiring** (3 one-liners): pass `reel={d.reel}` to `<MotionPlay>`; fill `mkey` in the ShareSheet subject (`${song id}:${start}:${look.motion}:${reel.tr}`); the Music tool's panel (`musicBlock`, `reelOpen` use `d.tpl.beat`) must open for a Creator draft without `tpl.beat` (S4/Editor).
3. Song choice resolves `ReelMusic` start = first downbeat (Editor's pick); no song = silent (D-090a) already in render.ts.
4. `shareRender` / Today card path calls `renderDraft` without `motion`, so stills only: unchanged.

## Gotchas
- With a song the clip can be shorter than the no-song clip (frames are whole bars). Beat window from `beatSourceFor` is 22 s, so a >22 s song clip falls back to the steady rhythm.
- No song and Calm/Bold keep the 9 f dissolve (steady rhythm), not a beat-length one.
- Ignored `tail` for punch types in Creator (zoom keeps no tail after land).
- `hash` of a steady schedule ends `|steady`.
