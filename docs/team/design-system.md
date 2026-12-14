# Design system (app UI, not template art)

Use these. Research only for something not covered here, and record the result here.

## Colour (dark only today), from `src/styles.css`
--bg #0b0b0c · --surface #161618 · --raised #1c1c1f · --line #2a2a2e · --text #f5f5f5 · --muted #a1a1a6 · --accent #d7ff3d (lime)
Amber = "may look soft" hint. Radius 16px.

## Type
UI: Geist (Latin) + Anek Devanagari (Hindi; Hindi mode puts it first). Display accent: Instrument Serif.
Template type styles (Latin / Devanagari): Poster Anton/Khand · Editorial Instrument Serif/Tiro Devanagari Hindi ·
Handwritten Caveat/Kalam · Rounded Baloo 2/Baloo 2 · Classic Playfair Display italic/Yatra One · Clean Inter Tight/Mukta ·
Tech Unbounded/Rajdhani · (8th: see app README "Text styles") + Original. Fonts from Google Fonts, loaded on demand.

## Motion
--ease-out cubic-bezier(.22,1,.36,1) · --ease-in-out (.65,0,.35,1) · --spring (.34,1.56,.64,1) · --fast 180ms · --med 320ms · --slow 520ms.
Card→editor View Transition (fade fallback); shimmer until first frame; crossfade on filter/colour/photo; spring tabs/sheets;
layout glide 0.5 s; strip pan/zoom spring; light haptic on Android; reduce-motion = almost none. Nothing jumps, nothing linear.

## Layout & touch
Touch targets ≥44 px. Phone-first (test at 390 px width) and desktop (1280). Never block the UI during work: progress
bars glide, export shows progress, nothing hangs without feedback.

## Template art rules
Text stays inside safe zones (13% top/bottom of story). Text never sits on a carousel seam; photos may. Picked colours get a halo when contrast is poor. Hindi must render correctly in every style.

## Native apps (Capacitor)
Rules, giveaway checklist and proposed tokens: `research/native-ux.md` (adopt into this file when the capacitor-app spec is final).
