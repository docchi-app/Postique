# B-050 Hits found automatically on the phone, for any song
Status: planned (Plan DA) · Tier: T2 · Branch: feat/b050-auto-hits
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

## Acceptance criteria
(lead writes after the Plan DA)
