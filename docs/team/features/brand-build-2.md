# Brand kit into the app: round 2 (finish and prove)
Reads with `brand-build.md` (criteria A1-A9, B1-B9, C1-C8 stay). Round 1 is joined on `feat/brand` (builds clean); its notes: `brand-a-handoff.md`, `brand-b-handoff.md`, `brand-c-handoff.md`. The approved mockup (`git show origin/design/brand-kit:mockups/brand-kit/index.html`) is copied exactly: no redesign.
Four sessions, each on its own branch from `feat/brand`. Keep it small: finish your list, prove it, push, report.

| Session | Branch | Owns |
|---|---|---|
| A2 launch | `feat/brand-a2` | `android/**`, `native-api.json`, `.github/workflows/android.yml`, `brand/make-icons.mjs` |
| B2 loaders | `feat/brand-b2` | `src/brand/loaders*`, `stills.tsx`, `turn.ts`, `captions.ts`, `brand/preview.html`, `src/ui/ExportSheet.tsx`, the list wait in `Home.tsx` |
| C2 opening | `feat/brand-c2` | `index.html`, `src/brand/opening.ts`, `src/main.tsx`, `src/notify/seen.ts`, Home header and `.intro`, `qa/*` that open Home, `vite.config.ts` if needed |
| C3 opening a template | `feat/brand-c3` | `openNew` and restore in `src/App.tsx`, the card tap in `Home.tsx`, `src/ui/Editor.tsx` arrival, `motion.ts`, `src/brand/routeBar*` |

New CSS goes in your own file, not `src/styles.css`. A line in someone else's file: ask that session (the lead sends the ids).

## Contract change (Plan DA M1)
`PQLaunch.mode()` returns the string `play` or `skip`, at once, on every page load. `play` only for the FIRST page of a new process whose activity has no `savedInstanceState`, no `pq_id` extra and no SEND / SEND_MULTIPLE action. It keeps its own flag: never call or change NativeInfo's `coldStart` (a second caller broke updates once).
The page: `PQLaunch` there with `mode` → its answer decides, not the page's own cold-start test. `painted()` is called on EVERY page load, skipped or not, or the launch frame hangs for 3 s. No `mode` → today's test.
`painted()` is called from the first `requestAnimationFrame` after the static mark; the `pq-launch-gone` listener is added before it.

## A2
- M1 above. M5: the API 24, 28 and 30 images have an old WebView that cannot run the app, so there the job checks only the native frame and the static HTML; opening and Home on 34. `disable-animations: false` for this job (else Android reports reduced motion). Start from the launcher icon where possible, and set `windowSplashScreenBehavior=icon_preferred` for API 33+.
- 1 px cannot be read from compressed video: log both marks' boxes in screen px, or hold each frame in a debug build and take PNGs.
- 3-button AND gesture navigation both give the right `dy`. Do not set an insets listener on the decor view (it would replace Capacitor's).
- Already decided: the notification icon is the P WITH its bursts, one colour, as built (mockup line 206).
- You may run android.yml on YOUR branch once, only the launch job (`workflow_dispatch` input or a job filter), and once more after a fix. Look at every picture it makes. Say plainly what CI cannot prove (real phones, maker launchers, Samsung).
## B2
- What is left in `brand-b-handoff.md`: `preview.html` (B9), frames against the mockup, timings (B4), B7, B8, widths and Hindi.
- S2: slides for the export loader are drawn small (about 256 px) from the draft BEFORE export starts, never by decoding full files, and freed at the end; the count comes from the 0.3 to 1 part of the progress. Measure export time before and after: no more than 5% slower. Check what Cancel does during slides, promise nothing it does not do.
- S3: `busy` also serves Share, which keeps its look. The website has no save progress: say so in the report, do not invent one.
## C2
- M4: the Google Fonts `<link rel=stylesheet>` moves into `<body>`, after the static mark and its script, before `#root`. The mark must paint while the font host hangs.
- The inline script is plain ES5 and the CSS avoids `inset` and `color-mix`. The words `notify`, `Notify`, `pq.seen`, `pq.notify`, `capgo`, `postique.ota` never appear in `index.html` (CI greps the build).
- S6: no `.intro` movement on Home under the opening. S7: Home renders at once under it. L1: cards count as seen only after the opening is gone.
- The rest of `brand-c-handoff.md` "Left" 1 to 6: the 217/267 ms gaps, why 6x slower ends at 5.3 s, `pq-home-ready` still fires in the native build (`notifyAppReady` rolls updates back without it: compare with main), music flag off AND on, Back during the opening, the qa scripts that open Home.
## C3
- C7 and C8. S4: the card and the editor share `viewTransitionName: card-<id>`; turn that transition off for this path only, keep it for going back. The "Reels with music" cards have no name: test them apart. S5: `pushState` and `opening.current` stay before any wait, so Back cancels; only `preload` and `show` move. An unfinished draft of the same template goes through `restore(quiet)`: same picture, same cancel.

## Extra criteria
- X1 Cold start with an update waiting: the opening plays at most once (C2 fakes it, A2 reads the code path).
- X2 Warm start after the activity was destroyed: no 3 s hold.
- X3 The font host hangs: the mark still paints.
- X4 Back during the opening and during opening a template: no stuck screen.

Plan DA's whole report was read by the lead; the points above are what counts from it. Reels and music get hidden after this job: carousels, stories and swipe videos matter most, but old drafts with a song must still open and save.
