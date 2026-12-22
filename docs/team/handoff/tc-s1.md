# tc-s1 handoff (transitions-core S1, core module)
Branch feat/tc-s1 (from feat/creator-r1-fix3 @ 625a89b). No pixels change.

## Done
- NEW `src/engine/trans/{types,schedule,length,auto}.ts`: `schedule(src, grid, opts)` -> `Schedule {changes[{land,len,tail,type,dir,drift,beat,down,offGrid,roll,repeat}], unit, music, loopSeam, rolls, hash}`. Sources: `fixed` (compiled lands), `decls` (declared points {kind,scope,keep,at,land}), `grid` (cutEvery + outroBeat).
- `plan.ts`: `boundaries(t) = scheduleOf(t).changes.map(c=>c.land)` (+ `gridOf`, `scheduleOf`). `beat/auto.ts` re-exports `autoFor/transitionAt` (legacy table kept in `trans/auto.ts`, unchanged, so beat/hits suites are untouched).
- M2 `motion` tag ported: `music/v1/index.json`, `scripts/music-index.mjs`, `Motion` type + `TrackEntry.motion` + `Song.motion` in `music/types.ts`. feat/music-tags is now superseded (its docs/scripts/music-tags.py not taken).
- `qa/trans.mjs` (node, esbuild): shadow vs old cuts (90 plans), length table, 60/80/104/124/150/151/157/170 BPM + fixed + low conf, Short/Long, 5 Reel templates (countdown/wrapped12/ekdor as decls), Creator 2/6/12 frames with loop seam, must never dropped, rolls incl. fill before end card, Auto pools/no-repeat/drift. Green. beat.mjs, hits.mjs, wrapped12reel-plan.mjs, transitions.mjs green; tsc + build green.
- Exposed for S4: `rollSpans(hits, beatSec)` and `rollList(hits, beatSec, endT)` -> whole-song spans {from,to,hits,beforeEnd} in seconds; `strengthOf({creator,reel,song})`; `driftAt(change, f)`.

## Left (S2/S3/S4)
- Painter still uses old windows/`autoFor`; nothing reads `len/type/tail/drift` yet. S2 switches render.ts + templates to `schedule`, compilePlan cuts to `grid` source (today cutFrames still come from plan.ts hitCuts; schedule's roll logic is the new path to adopt).
- `music/hits.ts` detector only emits rolls before a DROP; D-089 "fill before the end card counts" needs a detector change there (not S1's file). Scheduler already accepts any roll span and `rollList` flags `beforeEnd`.
- Template change-point declarations (countdown/wrapped12/ekdor) are fixtures in qa/trans.mjs only; S2 moves them into the templates.

## Gotchas / calls I made
- >150 BPM: Calm stride = max(cutEvery, 2); Lively/Bold keep the template's cutEvery (D-088 read as "never slower than the template").
- End change is anchored at its plan beat; earlier must changes yield (whole beat, then half beat `offGrid:'half'`, then `squeezed`). End `land:'down'` only moves it when declared via decls; `grid` source keeps the plan's outro beat (outroBeats 2 is not on a downbeat; `change.down` reports it).
- Creator Auto: dissolve-led pools, repeats of fade allowed (D-090), slide/zoom only on a downbeat, drift 1 (no drift, so Lively fade stays = fix-3's 9 f dissolve; AC3's drift check applies to Reel Auto only). Reel Auto never repeats a type back to back.
- Roll changes: len<=2 f; Auto there = cut (Lively) / flash (Bold); `photos` given and exceeded -> `repeat` punch (zoom/flash alternate).
- Local-scope changes get type 'cut' (timing only) and a nominal len for the template's own animation.
