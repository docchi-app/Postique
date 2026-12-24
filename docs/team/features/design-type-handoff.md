# Slice D (faces): handoff, 2026-12-24
Branch `feat/design-type`, from main 455b7f4f. Stopped at the token limit: **not finished, do not merge**.

## Picked (picture: `../research/design-thinking/faces-compared.jpg`)
| Face | Font | KB | Why |
|---|---|---|---|
| `poster` | Gloock | 24 | high contrast, own ₹, lining digits, tall for its width |
| `narrow` | Anton, own file | 15 | tallest letters for the width, own ₹ |
| `painted` | Shrikhand | 16 | truck-art brush, no other face is near it, own ₹ |

Not picked: Abril, DM Serif, Bodoni Moda, League Gothic, Caprasimo and Bowlby have no ₹ (Abril and Bowlby also reserve their names). Playfair 900: old-style digits, reserved name. Rozha: wide gaps in Latin. Yatra: thin, near today's hand. Alfa Slab: heavy but plain. Unbounded: so wide that titles come out small.
Seen: in Gloock ₹ touches a following 1; Anton needs line 1.08.

## Built
- `src/engine/design/latin.ts`: load on first use, word left out while loading, stand-in on screen only if the file failed, `ownReady` rejects so a save stops. Hooked in parts, compile (`ready`), validate, hindi (`redrawn`), types.
- `export.ts` and `drafts/snap.ts` wait for `template.ready`. `public/sw.js` keeps `fonts/design/*` for offline. Files and `OFL.txt` in `public/fonts/design`.

## Checked
- `old.mjs` against main: 147 rows, 0 differ. Run BEFORE the last edits (validate.ts letters check, show.ts waits for `ready`): run again.
- `tsc` printed no errors.

## NOT checked, and what is left
1. `node qa/design-engine/latin.mjs docs/team/research/design-thinking` has never passed: `window.latin` did not appear in 60 s, cause not looked into (page errors are not printed; try `page.on('pageerror')`; first suspect: importing `draw` from `show.ts` in this page). So the new faces have NOT been seen drawn by the engine, on screen or saved, nor offline.
2. Offline through the real service worker, start-up downloads in a real build, the Android build (`npm run build:native`), `npm run build`: none run.
3. The real app screens (editor, Home cards, a type style picked over a new face): not looked at.
4. `docs/team/features/design-page.md`: not written. Sources: spec L4, study B2 to B6, `../research/taste.md`, the frontend-design skill. Type table there needs the three faces above, sizes and pairs.
5. L1 (`hindi` optional for new designs) is not done: validate.ts still demands it. Decide which slice does it.

## New needs from lead 17 (after the picks; read `design-proof-briefs.md` on main)
Report to session_01DKV8rivbMZzKLY4cRrMMwS. At most 3 new faces, none where one we have is as good. Test on "Out / all day", "Papa," with "you never / ask, so.", "still / raining".
- A, high-contrast poster serif: Gloock is the candidate, not yet drawn on these words.
- F, its italic or an old-style serif with italic: open. Gloock has no italic here and `latin.ts` never slants. Compare with today's Instrument Serif italic first.
- E, finger-writing hand at about 150, thickened: open. Compare with Caveat 700 first. Shrikhand is not this voice.
- D uses Anton, which `feat/design-ink` opens to designs: `narrow` here is then a double. Keep one. The page's Anton comes from Google Fonts, so check it offline and in the Android app before dropping this file.
- `painted` (Shrikhand) is asked for by none of the six: likely drop.
