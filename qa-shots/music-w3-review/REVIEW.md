# Review DA shots: feat/music-w3 @ b194057

Shots at 390x844 and 360x800 @2x, dark, en + hi. Prefixes: a = 390 en, b = 360 en, c = 360 hi, d = 390 hi.
- Music tab, song sheet, Templates for this song, Add music sheet: `?-NN-*.png` (qa/music-shots.mjs, probe: no hits).
- Editor Music tool (none / song / full / dragged / short song / missing): `editor/` (qa/music-editor.mjs).
- Save result sheet (with music / no H.264), plus the with-music and no-H.264 MP4s: `save/` (qa/music-save.mjs).
- Sheet swipes (B-041 class): qa/music-swipes.mjs (real CDP touch swipes).

## Polish notes (SHOULD; not fixed)
1. Hindi middot spacing: "Postique बीट्स ·0:37", "9.2 सेकंड ·16 बीट" (space before · but none after); English is "· " on both sides. c-02, editor/360-hi-music-song.
2. "Desi Swag जोड़ा गया" / "added" toast sits over the editor tool bar (Look / Words labels), editor/360-hi-music-song.
3. Save result: "Saved with music — Your Reel is in your gallery" shows before the person taps Share or Download (web: nothing is saved yet).
4. Result sound badge sits on the video's own top-left text ("01 / 05"), save/hi-no-h264.
5. Templates for this song: the Announcement (countdown) card has no visible frame edge; its "On the beat" pill floats on the page, b-15.
6. Every Postique beat carries "New": 8 of 8 rows show the badge, so it says nothing.
7. Bollywood & Punjabi cover glyph (a dhol, from the mockup) reads as a "database" icon at 48 px.

## B-041 class (sheets; noted, not fixed)
- Song sheet and Add music close by dragging the 28 px handle only; a drag down on the title row does nothing.
- Add music: the search + segments + chips + info block (about 260 px at 360x800) is a dead zone for vertical swipes: it does not scroll and does not hand the swipe to the list.
- Editor Music panel at half: content scrolls (81 px / 132 px of overflow; the volume row is below the fold at half). OK.
- Song sheet fits its content at 390 and 360 hi; no scroll needed. Page behind never moves. OK.
