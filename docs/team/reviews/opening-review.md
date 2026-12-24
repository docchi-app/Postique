# Opening + fonts review (1e71b54d, 88b978d), 24 Dec

**NO-GO because of M1 (fonts, 88b978d). The opening (1e71b54d) is GO at normal speed; see S1 for slow phones.**

## MUST
**M1. On a slow font host a saved picture gets the wrong font. New: main does not do this.**
- Font stylesheet 12 s late, card opened, 7 photos, Save at 4.7 s: every word of the export drawn while its font was not loaded (Space Mono 1522 calls, Geist 302). One run each.
- main, same delay: the app starts only after the stylesheet (Save at 15.7 s), all words with the font loaded. This branch with the stylesheet 1 s late: also right.
- Cause: `fontsReady()` gives up after 2.5 s and `make()` in `src/ui/ExportSheet.tsx` never waits for fonts. On main the stylesheet blocked the start, so this could not happen.
- Fix idea (not tried): before drawing, `make()` and `silentCopy()` wait for the real font load (`load` in `src/engine/fonts.ts`, not the 2.5 s race), with a limit or a message for a host that hangs. Offline needs a decision: main also draws stand-in fonts there (by reading).
- Reproduce: Playwright route on fonts.googleapis.com answering after 12 s; hook `fillText` after the Save tap; compare `ctx.font` with the loaded faces in `document.fonts`.

## SHOULD
**S1. 4x CPU with a draft: the slide is mostly not seen.** The name stands about 1 s, then Home is there at once (3 captured starts looked at, 3 of 3; 390 and 360 wide). No black, no second name. At 2x (2 of 2) and at 4x without a draft (2 of 2) the slide is seen.
- On 3674bc97 (1 start looked at) the end of the slide was seen, about 0.4 s later.
- Likely cause: `letCards()` runs before part two has had a frame, and the cards' long task eats it. Letting the cards go one frame after part two started, in a throwaway copy: better in 1 of the 2 starts looked at, not in the other. So not a proven fix.
**S2. Drafts read very slow (3 s): Home jumps 142 px after the opening** (1 run; the row comes in late). Home is not hidden. main not measured.

## Item 2: the 2.64 s
Same script, alternating, nothing else running, 6 runs each, start to end:
| case | feat/brand-final | 3674bc97 |
|---|---|---|
| draft row above | 2.21-2.64 s, 2 of 6 over 2.3 | 1.90-2.29 s, 0 of 6 |
| wrong note | 1.68-1.89 s | 1.71-2.15 s |
- So "draft row above" is slower in the app, not only on the machine. Part of it is expected: the old build cut its opening short (old M1).
- With the fonts served locally and a normal draft the same opening takes 1.66-1.67 s (6 of 6). The script uses the real font host and a draft without a template; which of the two costs the time was not separated.
- 3.29 s for "wrong note" was not seen again.

## Checked and right (Chromium, fonts served locally)
- 1x, 390x844 and 360x640, 0, 1 and 3 drafts, 2 starts each: slide within 1 px of the button, name never back, no jump in 1.5 s. Frames of one start (390, 1 draft) looked at; the rest by numbers.
- 4x, same set: name never back, no jump. Aim exactly on the button in the 6 starts where it was measured.
- One run each, one draft, 1x: tap at 0.5 s and 1.3 s, reduced motion, PQLaunch play, PQLaunch skip (the mode for a notification or shared photo: no opening), IndexedDB never answering (opening ends at 2.4 s) and throwing. Home visible in all.

## Not done / not checked
- **Item 4: `qa/loadersheet.mjs` is NOT repaired**, and its cause not found (token limit).
- Fonts: hanging and offline not run; font files late not run; whether words jump or cards on screen keep the wrong font was not looked at. By reading only: late fonts clear the scene cache, but `widths` in `src/engine/text.ts` is never cleared, so widths measured with the stand-in font can stay.
- A damaged draft record; a real notification tap or share; real phones; 1e71b54d alone.
