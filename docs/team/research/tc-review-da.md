# Review DA: transitions core S1–S4 (feat/creator-r1-fix3 @ 587e7ee5)
Report to: session_01DKV8riVgfU8UeVER97FWnd. Read-only review. Spec: features/transitions-core.md, D-088..D-095. Factory F1/F2 merged in the same head.

## Suites (run by DA at 587e7ee5)
| suite | result |
|---|---|
| node qa/trans.mjs | OK 59447 |
| qa/tc-s2.mjs | OK 6757 |
| qa/hits.mjs | all passed |
| qa/beat.mjs | 4319 ok |
| creator-check | 1344/1344, docs 720/720, exit 0 |
| tc-s3-equal vs 50ad5c9 (S3 merge; so covers S4 + F1 + F2) | 12 cases, 0 frames differ |
| r1f3-play | all ok |
| qa/tc-s4.mjs | 24 ok |
| beat-marks | 88 ok, exit 0. Broken once (console-errors check forced false in a temp copy): 6 FAILED, **exit 1**. Verified. |
| hits-mine / music-mine (vite 5173) | all passed / PASS |

No blockers found.

## Should-fix
**SF1 Fill strips show fills the engine ignores (D-091 "same list the Schedule uses").**
`src/ui/reels/SectionPicker.tsx:67` maps every `fill` hit to `roll` across the whole song; the plan uses a `fill` only in the last 1.5 s before the end card and only with 3+ hits (`src/engine/beat/plan.ts:134-138`); everywhere else it is dropped. tc-s4 asserts the same wrong list (`qa/tc-s4.mjs:20` counts roll+fill).
Repro: a My song mined at HITS_V 2 with a mid-song fill → strip drawn there; pick a section with the fill in the middle, Lively → schedule `rolls` empty, no fast changes. (No Postique song has `fill` hits today, so only My songs hit it: music/v1 maps have only `roll`.)
Fix: strip a `fill` span only as a hint of where a section END would speed up, or draw only `roll` spans (+ a different look for fills); or lead/owner accepts "fill = might speed up if your part ends here". Align the 2+ vs 3+ hit count either way.

**SF2 Creator gets fill strips and a Music panel, but its Schedule has no rolls and no D-088.**
`src/engine/doc/motion.ts:62-74` (`motionSchedule`) never passes `rolls`, and frames are whole bar multiples (`beatsPerFrame`), so a 170 BPM song on Lively/Bold never changes on every beat and never on a fill. Yet the Creator Music panel shows the same strips ("changes speed up here").
Repro: Creator New in (6), Music → Baraat Trap: strip at 9.9–13.2 s; section over it; preview: changes every 8 beats, nothing speeds up.
Fix: lead call. Either hide `.mu-fill` for Creator (`MusicPanel` knows `!tpl.beat`), or record in the spec that D-088/D-089 are Personal-only.

**SF3 Music tool shown for Creator posts with no video.**
`src/creator/tools.tsx:38` `hasVideo = !!d.tpl.beat || (MOTION_MUSIC_UI && !!d.creator)`: every Creator draft, also Look Motion = None (a still) and 4:5 feed formats, where the song is never used (S3: 4:5 silent, D-090c LATER). R3: the row/tool only for video output.
Repro: Creator Offer, Look → Motion None → tools still show Music; pick a song → saved still has no sound, nothing says so.
Fix: `hasVideo` also requires `d.creator.look.motion !== 'none'`; for 4:5 either a note in the panel or hide when the only output is 4:5.

**SF4 D-095 not met for 70–112 BPM (Twelve frames Short).**
`src/templates/wave3/wrapped12reel.plan.ts:15` `aim.short.cap 14.5`: 100–112 BPM months get 1.5 beats (every 2nd month lands on a half beat, AC2 "within 1 f of a beat" only holds on whole beats), 70–94 BPM 1 beat. D-095 says every month >= 2 beats. Builder flagged it.
Repro: qa/wrapped12reel-plan with 104 BPM Short → `b = 1.5`.
Fix (owner call, recommend yes): cap ~17 s for Short (2 beats at 100 BPM = 12×1.2 + cover + end ≈ 17 s); below ~95 BPM accept 1 beat (≥0.63 s) and write it in D-095.

## Nits
- N1 `motion.ts:68` hard-codes `conf >= 1.25`; use `MIN_CONF` (engine/trans/types.ts:42) so the threshold can't drift from the strips (`SectionPicker.tsx:65`) and Personal.
- N2 Reduced motion → Calm only when `tr === 'auto'` (`LiveCanvas.tsx:373`); a named Whip/Zoom on Bold still punches with reduced motion on. Spec text says "reduced motion -> Calm": confirm scope. Note it also changes cut timing above 150 BPM (Calm = every 2nd beat), so reduced-motion preview ≠ export there. Acceptable, but say so in the spec.
- N3 Strips draw on Calm too, where rolls are ignored (`schedule.ts:146`). Dim or hide on Calm, or leave (owner D-091 says whole song); low.
- N4 F2 `ChangeDeclDoc.kind` (`engine/doc/types.ts`) lacks `'step'` that `BeatPlanSpec.changes` has (`engine/beat/types.ts:28`). F5 mapping will need it (Countdown, months). No runtime effect today (compile does not read `changes`).
- N5 `qa/tc-s3-equal.mjs:20` `waitForFunction(window.qa)` 30 s default timed out once when two vite servers cold-started together; re-run alone passed. Raise timeout to 120 s.
- N6 `CreatorShare.tsx:38` mkey includes `reel.motion`/`reel.tr`, which Creator render does not read (it uses `look.motion`): harmless extra cache misses only.

## Asked items
- S4 files outside its list: `engine/beat/{types,plan}.ts` (`aim`: one optional field, `spec.aim?.[len] ?? AIM[len]`; only wrapped12reel sets it; beat 4319 + trans OK) **safe**. `MusicPanel.tsx` (all `tpl.beat!` uses guarded; Personal path unchanged) **safe**. `CreatorShare.tsx` (mkey only) **safe** (N6).
- Persistence: `normalizeReel(..., creator)` keeps music/motion for Creator; a stored Creator reel with bad len/tr returns undefined (song dropped) but codec always writes len/tr (`codec.ts:143`) and tc-s4 "song survives save + reopen" passes. OK.
- Export time +10%: S4 changed no encode path; S3's no-song path is frame-for-frame equal (tc-s3-equal) so silent exports can only differ by Schedule lookups per frame (pure, memoised). The real new cost is the wasm AAC encode on song clips, which has no baseline (new feature). Judgement: does not block; time one 12-frame Creator song export and one Personal Short on the APK phone in the release QA and record it.
- Factory F1/F2 cross-impact: none seen. F1/F2 touch engine/doc compile/draw/types/validate, not engine/trans or motion.ts; Creator pixel-equal holds across them (tc-s3-equal vs 50ad5c9, creator-check docs 720/720).
- Spec rules checked in code: D-088 (`plan.ts:103`, `schedule.ts:16`), D-089 end fills (`plan.ts:134-138`), S2b phrase pick / fast gap ≤0.2 gap (`schedule.ts:194,208`), Twelve frames own changes + one clock, Creator `motionSchedule` + `exportMotion` AAC (S3 clips), S4 Motion row first, reduced motion. All as specified except SF1–SF4.
