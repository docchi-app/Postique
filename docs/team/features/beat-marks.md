# Beat marks on the music picker
Status: planned (Plan DA) · Tier: T1 · Branch: feat/beat-marks (from feat/creator-r1-fix3) · Owner OK to build: 2026-12-21 (D-084)
Report to: session_01DKV8riVgfU8UeVER97FWnd

## Goal (2 lines)
In the editor's Music panel the user can SEE whether the found beats are right, for any song (uploaded or Postique).
Today the waveform (src/ui/reels/SectionPicker.tsx) draws only peaks; beats/downbeats/conf exist on Song but are never shown.

## Non-goals
No change to beat detection, no manual beat editing/tap-tempo, no new Music sheet screens, no change to export.

## Context to read
START.md "UI quality bar"; qa.md "UI polish". App: src/ui/reels/SectionPicker.tsx, src/ui/reels/MusicPanel.tsx, src/music/types.ts (Song.beats/downbeats/conf),
src/music/detect.ts (conf), src/music/hits.ts (MIN_CONF = 1.25), src/music/player.ts (clock()), strings file used by MusicPanel.

## Acceptance criteria (draft, Plan DA attacks)
AC1 Bar ticks: a thin tick at every downbeat on the waveform; ticks inside the lime box brighter than outside. No ticks when the song has no downbeats. Readable on a 360 px phone with a 3-min song (thin out to every 2nd/4th bar if ticks are < 4 px apart).
AC2 Beat pulse: while Preview plays with sound, the box border pulses on each beat (downbeat stronger), driven by the audio clock, not a timer. Off with prefers-reduced-motion (show a static tick instead).
AC3 Unsure note: when conf < MIN_CONF (or no beats), the song line shows "~105 BPM" and a short line "Beat unclear: <true consequence>". Text must describe what the app really does (check whether a calm/slow edit fallback exists; if not, say so to lead, don't invent one). English + Hindi strings.
AC4 Same for Postique songs and My songs; desktop and phone; no layout shift; 60 fps while dragging (canvas redraw only on w/song/start change).
AC5 No regression: snapStart/barStep, drag, keyboard arrows, Personal side untouched; creator suites + tsc + build green.

## Files owned
src/ui/reels/SectionPicker.tsx, src/ui/reels/MusicPanel.tsx (+ its css), music strings. Others: ask lead.

## Defaults for open questions
Q1 Tick colour → --wave lighter tone outside, lime inside. Q2 Pulse → border opacity/scale 1.0→1.04, 120 ms. Q3 Threshold → MIN_CONF.

## QA steps
qa.md UI polish on phone-real shots (360 and 412 wide) + desktop 1280: 1 uploaded song confident, 1 uploaded song unclear (speech/ambient clip), 1 Postique song; short 3-s clip of the pulse. Shots on design/beat-marks.

## Check-ins
Reply to the lead's ping in ≤3 lines. Message the lead unasked when done/blocked. Hand off after 20 min / 60K own estimate; rotate at 200K.

## DA outcome
## Built
## Review DA findings + resolution
## Decisions
D-084 owner 2026-12-21: show beats on the waveform (ticks + pulse + unsure note), full T1 process.
