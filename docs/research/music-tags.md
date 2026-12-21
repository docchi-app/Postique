# Music motion tags (offline dev tool)
Tags each library track calm / lively / bold to match Creator Look > Motion. Not in the app; Python + librosa.
- Run: `pip install -r scripts/requirements-music.txt` (ffmpeg on PATH), then `python3 scripts/music-tags.py [--write]`.
- `--write` adds `"motion"` to each track in `music/v1/index.json` (no rev bump; schema/hash checks still pass; `music-index.mjs --from` keeps it).
- Features: tempo (our map's bpm is truth; librosa halves fast EDM: trap 145 -> 72), onsets/s, RMS dBFS, spectral centroid.
- Rule: tempo score (<100: 0, <120: 1, <140: 1.25, >=140: 2.5) + brightness (centroid >=3000 Hz +1, >=2700 +0.5). bold >=2, lively >=1, else calm.
- RMS and onsets/s don't score: all tracks are normalised near -17 dBFS and onsets sit at 4-6/s for every vibe. Tuned on 8 tracks only; re-check when the library grows.

| track | bpm | on/s | centroid | motion |
|---|---|---|---|---|
| punjabi-desi-swag | 104 | 5.9 | 2604 | lively |
| punjabi-dhol-bounce | 124 | 5.5 | 2825 | lively |
| lofi-chai-break | 90 | 4.4 | 2675 | calm |
| lofi-monsoon-window | 92 | 4.7 | 2562 | calm |
| lofi-rooftop-tabla | 94 | 4.9 | 2801 | calm |
| edm-baraat-trap | 145 | 2.6 | 2159 | bold |
| edm-neon-drop | 126 | 4.9 | 3318 | bold |
| festive-kirtan-rush | 112 | 4.2 | 2886 | lively |

App use later: read `track.motion`, suggest tracks where it equals the chosen look.motion (calm/lively/bold), fall back to all tracks if none match.
