# B-050 Hits found automatically on the phone, for any song
Status: live (merged 2026-12-18, owner OK) · Tier: T2 · Branch: feat/b050-auto-hits
Report to: session_01DKV8rgQFRfqCkMp2GVbjVS   (use this id with send_message, not "@parent")

## Goal (2 lines)
The app itself finds a song's hits (accelerating rolls, drops, accents) from the audio, on the phone, for ANY song: My songs and library tracks.
Owner 2026-12-18: "it should be the system automatically recognise it". B-048 did it offline, by hand, from our own section labels, for our 8 tracks only.

## Draft plan (lead, for the Plan DA to attack)
1. Hit finding joins the existing My-song analysis (src/music/beat.worker.ts → analyse.ts → detect.ts), same single pass over the audio:
   onsets from the envelope it already builds (`Env`: broadband `e` + `low`, 48 kHz / HOP 512 ≈ 93.75 fps), peak-picked, refined to the steepest rise.
2. No section labels on a user song, so infer them from the audio:
   - drop = a sudden, sustained jump in loudness and low-band energy (e.g. ≥ +X dB over ~2 bars vs the 4 bars before) landing on/near a downbeat;
   - roll = a run of ≥ 4 onsets that speeds up (2nd-half gap ≤ 0.75× 1st, the B-048 rule) in the 1–2 bars before a drop; none at ≤ 95 BPM;
   - accent = a strong isolated onset on a downbeat where energy changes (section start), capped per song.
   Output: the same `Hit[]` {t, kind} that B-048 put in maps, on the song file's clock, stored with the My-song record (IndexedDB), so plan.ts needs no change.
3. Library tracks: run the same detector (it can run in Node over the m4a via ffmpeg PCM) in scripts/music-hits.mjs instead of the label rules, so there is ONE system; keep the committed hits as the shipped result (phones don't re-analyse library tracks). The script stays a build step; optionally wire it to fail CI if a map lacks hits.
4. Existing My songs (analysed before B-050) have no hits: re-run the analysis lazily the next time the song is opened (one-time cost), never block the editor.
5. Quality gate: a labelled test set. Our 8 tracks (B-048 hits as ground truth for drops/rolls) + ~10 real-song-like clips (CC0/own; no copyrighted music in repo or CI) → precision/recall of drops and rolls; false rolls on lofi/steady tracks must be 0.
Non-goals: no UI change, no new transitions, no network, no ML model download. Runs only inside the existing worker; time budget ≤ +15 % of today's analysis.

## Open questions for the Plan DA
Q1 Is the existing envelope fine enough (10.7 ms hop) for 16th-note rolls at 150+ BPM, or is a finer onset band needed?
Q2 Drop detection thresholds: absolute dB, relative to song loudness, or ranked (top-N energy jumps)? How to avoid calling every chorus a drop on pop songs?
Q3 Test material without copyrighted songs: what set proves it works on "real" music?
Q4 Should library tracks switch to the auto detector (one system) or keep B-048's label-based hits (better quality, already shipped)?
Q5 Safety: when confidence is low, ship no hits (today's grid) rather than wrong ones?

## Plan DA outcome (session_01DKV8rjNvPLfqyCdGQ2pngu)
Feasible. Prototype on the phone envelope: roll-hit recall 55–85 %, 5–13 ms error (fine after 9-frame thinning); plain loudness jump gets drops wrong on Neon/Baraat → relative, downbeat, sustained score instead.
MUST taken: all 5 (below). SHOULD taken: high band for rolls, no accents in v1, dev harness, 240 s note. LATER → backlog: per-song "cuts on hits" toggle, accents on vocal entries, onsets sharpening beats.
Q1 hop 10.7 ms is fine, no FFT. Q2 relative + ranked + capped; chorus-as-drop is acceptable (one cut). Q3 test set below. Q4 library KEEPS B-048 hits; it becomes the detector's test truth. Q5 when unsure: no hits.

## Spec
Non-goals: no UI change, no new transitions, no network/ML, library maps unchanged, no accents in v1.
Context: detect.ts (Env e/low, 48 kHz HOP 512), analyse.ts (feeder, NeedFallback), beat.worker.ts, mine.ts (Rec, toSong, queue), plan.ts (hitCuts, snapping), reel.ts (already passes hits), scripts/music-hits.mjs (B-048).

## Acceptance criteria
AC1 Envelope gains a high band (x − lp) beside e/low in the same per-sample loop; analysis time ≤ +15 % (measure on the 8 tracks in Node + one long file); memory ≈ +90 KB per 4 min.
AC2 Onsets: peak-picked from the high band (rolls) / broadband, min spacing 45 ms, refined to the steepest rise; timing within 1 frame (33 ms) of B-048 truth on matched hits.
AC3 Drop: scored on downbeats only. Score = low-band mean of the next 2 bars minus the bar before, divided by that song's typical bar-to-bar change; the new level must hold ≥ 4 bars; bonus when a roll or a dip precedes it; at most 1 drop per ~30 s; below threshold → none.
AC4 Roll: a run of ≥ 4 onsets with gaps ≤ 150 ms that speeds up (2nd-half gap ≤ 0.75 × 1st) and ENDS within 1 beat of an accepted drop; at most 1 roll per drop; no BPM gate. No drop → no roll.
AC5 Low confidence (beat conf below detect's existing threshold) or no qualifying drop → `hits: []` (grid only).
AC6 Storage: My-song Rec gets `hits` + `hitsV: 1`; toSong passes hits (mine.ts:89). `[]` means "looked, found none" (never re-analysed); a missing hitsV means "not looked yet".
AC7 Migration: songs without hitsV are re-analysed in the existing one-at-a-time queue at startup/idle (not on open); it writes ONLY hits/hitsV, never beats/bpm/hook/downbeats. Saved drafts may cut differently afterwards (accepted, as in B-048).
AC8 decodeAudioData fallback (shares feeder) produces hits too.
AC9 Test set + gate: (a) our 8 tracks vs B-048 hits: every drop found within 1 beat on Baraat, Kirtan, Neon (+ report the rest), roll recall ≥ 50 % on Baraat/Neon/Dhol; (b) negatives rendered by our own generator (spike/beats-gen, owned audio, may be committed, small): no drop, steady trap hats, half-time, humanised dhol fills, pop chorus lift → 0 false rolls; (c) optional CC0 loops. No copyrighted audio anywhere.
AC10 Dev harness `node scripts/hits-eval.mjs <file|dir>` runs the SAME detector code as the phone and prints hits + P/R vs library maps; the owner can run it locally on real songs (nothing committed). README note in the script header.
AC11 Hits only cover the first 240 s analysed (MAX_ANALYSE_SECONDS): stated in code comment and here.
AC12 qa that passes today stays green (beat, hits, music-lib, music-save, music-editor except the 2 pre-existing 360x800 snaps, exports).

## Files owned
src/music/detect.ts, analyse.ts, beat.worker.ts, mine.ts, src/music/types.ts (Song/Rec hits fields), new src/music/hits.ts (detector), scripts/hits-eval.mjs, qa/ additions, small generated negatives under qa/fixtures/hits/ (≤ 2 MB total). Don't touch plan.ts (ask first), export.ts, library maps.

## Defaults
D1 Drop score threshold: pick from the test set so (a) passes and (b) has 0 false drops on "steady"/"no drop" clips; report the value.
D2 If the generator can't render a negative quickly, use CC0 loops for it and say so.

## QA + check-ins
qa.md core + AC9/AC10 output in the report. Push once at the end; no CI dispatch. Report to the lead AC by AC, ≤20 lines; status pings ≤3 lines; report at 250K and hand off.

## Built (merged 2026-12-18, owner OK)
src/music/hits.ts detector inside the My-song analysis (high band added to the envelope; +2–3.5 % time, +90 KB/4 min). Drop: downbeat score relative to the song's bar-to-bar change, DROP_MIN 4, ≥4 bars held, abrupt/steady-before/plateau rules, DROP_GAP 12 s. Roll: 2 bars before a drop, per-beat density, needs stronger/denser hits or gap speed-up (a noise swell alone is not a roll), starts where density steps up. MIN_CONF 1.25 → no hits. Rec hits + hitsV 1; failures retry (hitsTry ≤3); migration at idle, one song per idle, new hits shown on the next open (holdSong).
Results: drops found Baraat 13.24, Neon 15.25, Kirtan, Dhol; missed Baraat drop2 + lofi second drops (no level step). Roll recall Baraat 84 %, Neon 88 %, Dhol 75 % (48k and 44.1k); 0 rolls on lofi/Desi/Kirtan; 9 own negatives + 6 riser variants: 0 rolls. qa/fixtures/hits (own audio, ~1.2 MB).
Known limits: Baraat 0 rolls at 22.05 kHz; riser vs quiet-32nd swell margin thin; MIN_CONF 1.25 margin thin (ambient 1.20, monsoon 1.31): beatless real songs rely on the plateau rules; hits only in the first 240 s; real songs untested (owner: node scripts/hits-eval.mjs <file|dir>).
## Review DA findings + resolution
session_01DKV8riK8AnunkF8awr9uuW: MUST swell-OR false rolls on risers → fixed; S1 back-walk → fixed; S2 hitsV on failure → fixed; S3 idle per song + no mid-edit re-plan → fixed (79e7057). S4 thin MIN_CONF noted above. LATER → B-051.
