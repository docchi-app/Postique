# Brand C handoff: the opening (C1 to C6), round 3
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

## Round 3
- Back (X4): `listenNativeBack` asks `skipOpening()` first. One press = the 120 ms fade to Home, a second press leaves the app as always. Before React is up, Capacitor's own handler does nothing on a first page, so the app is not closed (read in AppPlugin.java, not run on a phone). In a browser Back leaves the site as on any page.
- `qa/home-start.mjs` timed out because its tap on Settings hit the opening. It now taps when the button can be touched, and reports `gone` and `shown`.
- "First card seen 1.2 s after the opening": not a gap. `pq.seen.v1` is written after a card was on screen for 1 s, plus 0.2 s; main has the same. The cards are drawn at about 0.5 s, under the opening, which ends at 1.8 s.
- Slow phone (6x): the opening waited for the drafts list, which is stuck behind the 1.6 s drawing of the cards. `pq.nodrafts.v1` = 1 (written by the opening, 0 on any change to the drafts) lets it go on without that answer. A wrong note: plain fade, or on a blocked page a small jump, once.
- Home's children are put below the screen only when the ground changes (1090 ms): off screen they were not drawn. The list loader no longer shows over cards that were just drawn (`flushSync` in Home.tsx).
- `qa/back.mjs`: the test was wrong. Home's hidden photo picker has a `multiple` input as well since "Start with your photos"; the script now takes the editor's.

## The font host (X3): what is needed
The mark paints while the host hangs. The app's module still waits, because a script waits for the stylesheets before it. Not done here, since it needs `src/engine/fonts.ts`:
1. `index.html`: load the sheet without blocking (`media="print"`, `onload` sets `media="all"` and resolves `window.__pqFonts`, `onerror` resolves it too).
2. `fontsReady()` waits for `window.__pqFonts` BEFORE `document.fonts.load(...)`, inside its 2.5 s limit. Without this step `fonts.load` answers at once with nothing and cards are drawn in the wrong fonts.
3. Same wait in `src/creator/fonts.ts`; and when the sheet arrives after the 2.5 s, one `loadingdone` round so cards are drawn again.
Better still: ship the fonts in the app build, which also fixes offline starts.

## Left
- Home speed, 6x slower, 5 runs in turn, median ms, main then branch: first card in the page 456 / 509, cards drawn 2919 / 3054, seen by a person 2919 / 3176 (was about 4465), blocking time 4580 / 4569, Settings answers a tap at 5404 / 5401.
- Stepped against the mockup after the change, 390 and 360: 0 px differ up to 1060 ms, last frame 0 px off Home at rest. Live strips, normal and reduced, 390 and 360: looked at, fine.
- `qa/back.mjs` runs to its end: 104 ok, 2 fail ("export is running", "web back during an export does nothing"). Not known if main fails them too: run the fixed script against a main build.
- With drafts on a 6x slower phone the opening still waits for the list: Home is seen about 1 s later than on main.
- Passed this round: `opening-start` 11 of 11, `opening-ends`, `home-tabs` 94 of 94 (that one includes the app build).
- Not tested: a real phone or emulator, a shared-in photo, a tapped reminder during the opening, slow network, an old WebView.
