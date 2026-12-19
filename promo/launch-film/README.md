# Postique launch film (30 s + 15 s, 1080x1920, 30 fps)

Built as code, rendered frame-exact (every frame is a pure function of `t`; headless Chromium screenshots, no screen capture), music composed in code.
Branch `promo/launch-film`. Nothing here is under `public/`; nothing ships with the app.

## Outputs (`out/`)
| File | What |
|---|---|
| `film-30.mp4`, `film-15.mp4` | H.264 High + AAC 256k, 1080x1920, 30 fps, faststart |
| `music.wav`, `music-15.wav` | the score alone, 44.1 kHz stereo, loudnorm I=-14 LUFS, TP <= -1 dBTP (swap-in point for a licensed track) |
| `beats.json`, `beats-15.json` | beat grid (120 BPM): `beats[]` seconds, `bars[]`, `sections[]`, `scenes[]`, `kicks[]` |
| `still-*.png` | 6 key frames (chat, intro, app, tag, notif, logo) from the 30 s film |

## Rebuild
`./build.sh` (needs node 18+, `playwright` resolvable via `NODE_PATH` or global, ffmpeg). About 5 min.
`./check.sh out/film-30.mp4 out/beats.json sheet.png` prints ebur128 loudness, hard-cut times vs the beat grid, and writes a 1 fps contact sheet.

## How it fits together
- `timeline.json`: **all timing, in beats** (scene starts, word hits, chat message beats, app cuts, music sections) for both variants. The music generator and the film both read it, so a cut can only land on the grid.
- `audio/synth.mjs`: original score in pure JS DSP (FM electric piano, detuned saw pad, sub bass, plucked hook, kick/clap/hats, risers, impacts, bells, sidechain duck after every kick, Freeverb + ping-pong delay). Deterministic (seeded noise). `audio/master.sh`: 2-pass ffmpeg loudnorm.
  Arrangement: soft intro under the chat, lift + riser at "Introducing", drop on the app sequence, breakdown for "Your shop. Your posts. In seconds.", bell ping on the notification, one big hit on the logo.
- `footage/`: `record.cjs` drives the real app (build of `feat/creator-r1`, `localStorage postique.dev.creator=1`, 390x844 @2x) via CDP screencast: Creator feed -> pick Product drop -> add photos -> Look (Warm, Vivid) -> Words -> Preview. `cfr.py` resamples to constant 30 fps (`app.mp4`) and writes `marks.json` (tap times and coordinates). The film aligns each cut so a tap lands on a beat and draws a tap ripple from the marks.
- `film/`: `index.html` + `film.js` (scenes: chat, intro, words, app, tag, notif, logo). `render.mjs` steps `t = n/30`, screenshots, pipes to ffmpeg.
- Visuals lead each beat by 35 ms (`LEAD` in `film.js`) so the impact frame lands on the beat; scene cuts are exactly on the beat frame.

## Brand used
Real logo from the app: Instrument Serif italic "Postique" + lime dot; icon = italic P + lime dot (same geometry as `public/favicon.svg`).
Palette: ink `#16140F`, lime `#D7FF3D` (app accent), cream `#F5EEE2` (the film's warm ground). Type: Geist (app UI font) for everything except the logo. Fonts in `fonts/` (both SIL OFL).
No third-party logos or marks, no real names or faces (the shop is "Mithai House", the chat partner is "Friend"; app photos are the repo's own sample photos).

## Swapping in a licensed track
Constant-tempo track, first downbeat at 0:
1. Put it at `out/music.wav` (and a trimmed 15 s version at `out/music-15.wav`).
2. Set `bpm` in `timeline.json` to the track's tempo and regenerate `beats.json` (same schema: `beat` = seconds per beat, `beats[]`). Scene lengths are in beats, so the film re-times itself; re-check `sections` by ear and move scene beats in `timeline.json` if the drop lands elsewhere.
3. Run the render + mux part of `build.sh`, then `check.sh`. Re-master with `audio/master.sh`.
Tempo changes or an offset intro are not supported by the grid yet (add `offset` to `rb()` in `film.js`).

## Known limits
- Music judged by spectrogram, waveform and loudness meters only (no one listened to it in this session): give it a real listen before it goes out.
- Footage is the Creator flag build at the time of recording; the app UI will drift from it.
- Hindi/Devanagari is not on screen (chat is Hinglish in Latin script).
