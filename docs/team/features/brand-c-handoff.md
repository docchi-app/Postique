# Brand C handoff (opening, Home logo, opening a template)
Branch `feat/brand-c`. Spec: `brand-build.md`, part C. Not finished: C1 to C6 are written, only partly checked; C7 and C8 are not started.

## Built
- `src/brand/mark.ts`: shapes and colours from the mockup.
- `index.html`: first frame, its style, and a small script (cold start test, `PQLaunch` contract, `window.__pqOpening`).
- `src/brand/opening.ts`: the mockup's two parts, on the real Home. Started in `main.tsx` before React; React does not wait for it.
- `App.tsx` and `creator/Intake.tsx`: a reminder tap and a shared photo call `skipOpening()`. `drafts/store.ts`: `draftsLoaded()`, because the drafts row moves the button.
- Home logo = wordmark, 118 px wide as in the mockup (`.logo` in `styles.css`).

## Seen
Live capture with `qa/opening.mjs <url> <out dir>` (needs `npm run build`, `vite preview`, `NODE_PATH=$(npm root -g)`), 390x844, desktop Chromium, no page errors, no animation left behind:
| Mode | Opening starts (ms after load) | Gone | Frames in 1.7 s | Longest gap |
|---|---|---|---|---|
| normal | 227 | 1905 | 79 | 217 ms |
| 6x slower | 702 | 5315 | 32 | 267 ms |
| page blocked 2 s | 176 | 3266 | 30 | 67 ms |
| reduced motion | 0 | 1042 | - | - |
Only the NORMAL strip was looked at: right order, ends on the real button. The other three were not looked at.

## Left
1. Look at the slow, blocked and reduced strips. Find out where the 217 and 267 ms gaps are (could be a still part, could be a stutter), and why slow takes until 5.3 s (probably Home late).
2. Compare with the mockup side by side at the same times; last frame against Home at rest; first frame against launch frame.
3. `pq-home-ready` was never seen by the capture on the web build, so Home is found by watching `#root`. Check that this event still fires in the native build: OTA's `notifyAppReady` needs it (C4). It was not touched here, and main was not compared.
4. Test: tap to skip, drafts row above, no song card, Creator setup (flag `postique.dev.creator`=1), button off screen, `PQLaunch` faked with a `dy`, reminder tap, share, reload, 320/360/412 widths, 1280, Hindi, old WebView (below Chrome 84 gets the still name).
5. Home's speed before and after (C4); first frame on slow 3G (Google Fonts stylesheet blocks it).
6. `npm run build:native`, `qa/home-tabs.mjs`, `qa/home-start.mjs`, other QA that opens Home: the opening covers Home for 1.7 s and takes taps. Tests may need to wait until `#opening` is gone. `qa/home-tabs.mjs` reads `.logo`, which still exists.
7. C7 and C8 with builder B's pieces from `feat/brand-b`. Then simplify and code-review on the diff.

## Choices to confirm
- Reload and Back count as "not a cold start": no opening.
- The drafts row and the Creator setup card, which the mockup does not have, fade in with the header.
- If the button moves after the places were worked out: hold, then the 150 ms fade.
- Home not there after 8 s: the opening goes away.

## From the lead after this note was written
- The opening must be just as good with the music flag OFF (no song card, button full width, no tab bar). Test `localStorage['postique.dev.music']` = '0' and '1'. The code allows for a missing bar and song card; only the default (on) was run.
- The Plan DA (session_01DKV8ri9s3pLrARBVP4KiEJ) sends findings straight to builder C: take a MUST when its evidence holds and it stays inside the spec and the design; note what you reject and why. None had arrived here.
- Builder B (session_01DKV8rfd8Jf3hJbjfEmH1vV) sends its loader sha to builder C. Launch frame questions: builder A (session_01DKV8rhfsJwCs4vdgcHqVQ8). Give all three your session id.
