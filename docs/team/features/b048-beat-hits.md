# B-048 Cuts follow the song's hits (rolls, drops)
Status: planned · Tier: T1 (owner OK: one review round, no Plan DA, D-058) · Branch: feat/b048-hits
Report to: session_01DKV8rgQFRfqCkMp2GVbjVS   (use this id with send_message, not "@parent")

## Goal (2 lines)
Photo cuts in a beat Reel follow the song's real hits, not just a fixed count of beats: fast cuts on a roll ("tak tak tak"), a hard cut on the drop.
Owner S24 report 2026-12-17: Baraat Trap's build roll (~10–13 s, into the drop at 13.24 s) gets no cuts; the next cut comes several beats later. Visible in the editor too.

## Non-goals
My songs (user audio) stay as now (later: same hits from on-phone onset detection). No new tracks, no re-render of the audio. No new transitions. No UI change.

## Context to read
START.md, this file. App: `src/engine/beat/plan.ts` (compilePlan: cutFrames every `cutEvery` beats, MIN_SEG_FRAMES 9), `src/engine/beat/types.ts` (BeatSource, BeatTiming), `src/music/library.ts` + `music/v1/*.json` (maps: bpm, beats, downbeats, sections, drop), `src/music/section.ts`.
Generator (read only, never merge): branch `spike/beats-gen`, `music-gen/tracks/*.mjs` + `music-gen/lib/reels.mjs` know where every roll/fill/accent is (e.g. 06-edm-baraat: "Build = dhol roll + hats accelerating + riser").

## Acceptance criteria (testable)
AC1 Each `music/v1/<track>.json` gains an optional `hits` list: `{ t: seconds, kind: 'roll' | 'accent' | 'drop' }` (sorted, within `length`). Old maps without `hits` behave exactly as today (same cutFrames, byte-for-byte qa).
AC2 Hits come from an offline script (`scripts/music-hits.mjs`, run by hand, output committed), either from the generator's event lists or from onset detection on the m4a; whichever, every hit lands within 1 frame (33 ms) of a real transient in the audio (script self-check prints max error per track).
AC3 compilePlan: inside a `roll` span, cuts happen on the roll's hits, thinned to ≥ MIN_SEG_FRAMES (9 frames) apart; `drop` always gets a cut (moving the nearest regular cut, never two within 9 frames); `accent` hits may replace the regular cut in their beat. Outside hits, today's `cutEvery` grid is unchanged.
AC4 Baraat Trap: a Reel whose window covers 10–13.3 s shows ≥ 4 cuts inside the roll and a cut at 13.24 s ±1 frame, in the editor preview AND the saved MP4 (same plan; qa/beat or a new qa/hits.mjs asserts cutFrames for this case).
AC5 All 8 tracks: no segment shorter than 9 frames, no cut after outroFrame, Short/Long lengths unchanged; Auto transitions still deterministic (same plan + index → same type).
AC6 qa that already passes stays green: beat plan unit checks, exports, music-save, audio-sync (cuts stay on audio transients).

## Files owned
`src/engine/beat/plan.ts`, `src/engine/beat/types.ts`, `src/music/library.ts` (map loading only), `music/v1/*.json` (add `hits`; keep hashed names consistent with index.json, regenerate hashes if the build needs it), `scripts/music-hits.mjs`, new `qa/hits.mjs`. Ask first for anything else. Don't touch export.ts (B-042b just changed it).

## Defaults for open questions (proceed on these; flag in report)
Q1 Generator events vs onset detection → default: generator events where the track file exposes them cleanly, else onset detection; same output format.
Q2 With few photos (4) and many roll cuts, photos repeat quickly → default: OK (photo dump style), cycle as today.
Q3 Map file names are content-hashed → default: regenerate the hash + index.json the same way music/v1 was built; old cached maps simply have no hits.

## QA steps
qa.md core (build, tsc, exports, beat checks) + AC4 assert + a 6-frame strip shot of the Baraat roll window (editor, 360x800) on design/b048, pushed once. One push at the end; no CI dispatch (the lead runs CI).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked, minimally, when done, blocked or waiting. Never wait for a "go". Report at 250K context and hand off.

## DA outcome
(no Plan DA: D-058) · Review DA after build, one round.

## Built
## Review DA findings + resolution
## Decisions
D-058
## Incidents / Later
