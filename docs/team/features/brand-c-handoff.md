# Brand C handoff: the opening (C1 to C6), round 2
Branch `feat/brand-c2`. C7 and C8 are on `feat/brand-c3`.

## How it works now
- `index.html`: a script in the head decides BEFORE the mark exists (`PQLaunch.mode()` when there, else the page's own test), adds `op-skip` or sets `--op-dy`. The mark and a second script (painted, gone) come next, then the web fonts, then `#root`. Deciding after the mark made it flash on a reload and sit unshifted for a moment.
- `afterOpening()` in `opening.ts`: `notify/seen.ts` starts watching cards only after the opening is gone.
- `src/brand/opening.ts` movement was not changed.

## Checks (all need `npm run build`, `vite preview`, `NODE_PATH=$(npm root -g)`)
- `qa/opening-start.mjs <url>`: who decides, painted() on every load, dy, reload, hung font host. 11 of 11; in the app build 5 of 5 (the `mode` cases).
- `qa/opening-seek.mjs <url> <mockup index.html> <out.png> [w] [h]`, `SET=` for localStorage: stepped, beside the mockup.
- `qa/opening-ends.mjs <url>`: tap, late tap, turned, button off screen, Creator setup, music off, Hindi. 7 of 7, run one after another (side by side they slow each other down).
- `qa/opening.mjs <url> <out>`, `MODES=`: live capture. Run it alone.

## Results
- Stepped, 0 to 1060 ms: 0 pixels differ from the mockup. Last frame against Home at rest, moving covers hidden: 0 pixels. Both at 390, 390 music off, 320, 360 music off, 412, 1280. Looked at by eye: 390 only.
- Live gaps, normal speed: 133 ms from 567 and 83 ms from 17. Nothing moves then in the mockup either (0 to 80 and 522 to 800 ms). In moving parts the longest was 67 ms (from 767, across the start of the fold) and 50 ms (from 1417).
- 6x slower: the name waits, then ends at about 3.9 to 4.4 s. Cause: one 1.66 s task when Home first draws its cards; the drafts answer comes after it. Asking for the drafts before React did not help, so it was taken out.
- App build with a fake phone: `pq-home-ready` at 369 ms with the opening up (main 414), same updater calls as main; first card seen 1.2 s after the opening is gone.

## Left
- Back during the opening (X4): not tested. Back on Home does not reach the opening; in the app it should leave the app.
- Drafts row above the button, reminder tap, shared photo: not tested in this round.
- Hung font host: the mark paints, but the app still waits for the font host, as on main; the mark goes away after 10 s.
- `qa/back.mjs` stops at "2 file inputs" on main too, after 42 passes. `qa/home-tabs.mjs` was broken on main (missing `__NATIVE_BUILD__`), fixed here, passes.
- Not on a real phone or emulator. Slow 3G, old WebView, simplify and code-review not done. Other qa scripts that open Home not run.
- Home's own speed against main (C4) is NOT measured: `qa/home-start.mjs` stopped with a timeout at line 174 (`DIRS=main=...,branch=dist`), cause not looked into.
