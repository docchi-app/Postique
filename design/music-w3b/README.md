# W3b: audio pipeline + editor Music tool + My songs (shots and exports)

Branch `feat/music-w3b`. Everything here is phone-sized (@2x), dark, from the QA scripts (`qa/music-editor.mjs`, `qa/music-save.mjs`, `qa/licence.mjs`).

## shots/
- `390-*` and `360-*`, `en` and `hi`: `music-none` (no song: Add music + suggestions), `music-song` (half detent), `music-song-full` (full detent), `music-dragged` (section moved, snapped to a bar).
- `390-en-music-short-song`: a 14 s My song: Long disabled ("Song too short"), "only Short fits".
- `390-en-music-missing`: the song is gone from the phone: banner + the fixed 0.8 s grid.
- `390-en-preview`: the full-screen Preview playing with the song ("Playing with Desi Swag").
- `save-en|hi-with-music`: Save result "Saved with music" (the file has an AAC track), `save-*-no-h264`: a phone without WebCodecs H.264 (forced): "Saved without music" + reason.
- `licence-en|hi`: Settings, Open-source licences (LGPL notice for the AAC encoder).

## exports/ (made by the app's real export; all <= 15 MB, AAC-LC 48 kHz stereo)
- `flashcut-short-punjabi-desi-swag.mp4`, `flashcut-long-punjabi-dhol-bounce.mp4`, `countdown-short-lofi-chai-break.mp4`: Postique beats at their drop, Auto transitions, sample photos.
- `app-save-flashcut-short-desi-swag.mp4`: made through the Save sheet.
- `app-save-no-h264-silent.mp4`: the honest silent file of a phone without H.264 in WebCodecs.
