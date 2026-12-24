# Brand kit: build into the app
Status: building · Tier: T2 · Owner's OK given (D-119, D-121), so it goes to main once Review DA and the lead's own look pass
Report to: session_01DKV8rhxfrK7jH3MgXDxxad (use this id with send_message, not "@parent")
Token limit: first reading + 110K, never above 200K. Measure with the counter in START.md "Rotation" at the start and every ~8 tool calls; never guess. At the limit: finish the commit, push, write `docs/team/features/brand-<a|b|c>-handoff.md` on your branch, message the lead, stop.

## Goal
The owner approved the mockup. Put exactly that into the app: icon, launch frame, opening, Home logo, notification icon, the four loaders with captions, the line at the top.
**Copy it, do not redesign it.** Shapes, colours, times, curves and words come from the mockup's code. If something cannot be copied as it is, stop and ask the lead.

## Source of truth (branch `design/brand-kit`)
`git fetch origin design/brand-kit`, then read with `git show origin/design/brand-kit:<path>`. Do not merge that branch.
1. `mockups/brand-kit/index.html`: its code and numbers win over every text. Run it in Chromium and look at it before you build.
2. `docs/team/features/brand-kit.md`: Round 6, then 5, then 4 (from 500 ms on), then "Round 3" for the list and open loaders and captions, "Round 2" for export and save. Also "Files a build would replace", "Risks", "Adjusted, and why".
3. `docs/team/features/brand-kit-brief.md`: scope, captions word for word, NEVER list, "Stop and ask before". Its mark, orange, splash times and swipe loader are REPLACED by the rounds.

## Limits
- Only the four existing waits change (list, open, export, save). Every other wait stays as it is.
- No new runtime dependency. `androidx.core:core-splashscreen` is already in the project and may be used.
- No engine, template or export output change. "Made with Postique" on posts is not touched.
- Android 7 (minSdk 24) and its old WebView must work: check what you use, give a fallback (for example solid values where `color-mix` is missing).
- `--spring` and other overshoot curves are not for brand pieces, except the numbers in the mockup itself.
- PNG files are allowed only for the icons (they are the product). Shots and strips stay in your scratchpad, never on the branch.
- No CI run by a builder: the lead runs android.yml once on the joined branch. No push to main.

## Three sessions, side by side
Each on its own branch from `main`; the lead joins them on `feat/brand`. Touch only your files; a line in someone else's file: ask that builder's lead first.

| | A icons + launch | B loaders + captions + three waits | C opening + Home logo + opening a template |
|---|---|---|---|
| Branch | `feat/brand-a` | `feat/brand-b` | `feat/brand-c` |
| Owns | `android/**`, `public/` (icons, web manifest, favicon), `brand/` (sources, tokens, scripts), icon/manifest/theme-color lines in `index.html`, `native-api.json`, `.github/workflows/android.yml`, `sw.js` only if the icon list needs it | `src/brand/loaders*`, `src/brand/captions.ts`, `src/brand/routeBar*`, `brand/preview.html`, the waits in `ExportSheet.tsx`, the list wait in `Home.tsx` + its CSS (`.live`, `.card-skel`) | `src/brand/mark.ts`, `src/brand/opening*`, body + inline style/script in `index.html`, `main.tsx`, `App.tsx`, the header and start buttons in `Home.tsx` |

`src/brand/mark.ts` (C makes it and pushes it FIRST, within its first minutes, then tells A and B's lead): the mark path, the P without bursts, the three bursts, the transform, the wordmark letters, the colours, all copied from the mockup. A and B import or copy-check from it; until it is there they read the mockup.

### Contract between the Android launch frame (A) and the opening (C)
The launch frame is centred on the whole screen; the web page starts below the status bar. Without help the mark jumps.
- A adds a small JavaScript object `PQLaunch` to the WebView before the page loads: `dy()` = how many CSS px the screen's middle sits below the page's middle (negative = above), known before the first paint; `painted()` = the page has drawn its first frame.
- The native launch frame stays until `painted()` is called, at most 10 s (accepted; first written as 3 s, too short for a slow phone. Round 2 still says 3 s in places: read 10 s). It then goes in one cut, no fade, and A fires the window event `pq-launch-gone`.
- C draws the same mark, same size, same place as static HTML/CSS in `index.html` (shifted by `dy()`), calls `painted()` after that frame is really on screen, and starts the opening at `pq-launch-gone`, or after 300 ms without it.
- No `PQLaunch` (website, or an older installed app): shift 0, start after the first frame.

## Acceptance criteria
**A**
- A1 Launcher icon: adaptive (foreground + ink-0 background + monochrome layer), 15 mipmap PNGs, round ones too. Mark from round 6, not rescaled, inside the 66 dp circle.
- A2 Launch frame: the round 6 mark with its bursts, at the size the mockup's launch frame uses, nothing cut by Android 12's 192 dp circle. No exit animation. Right on Android 7, 11, 12+. The 11 old `splash.png` go.
- A3 The contract above.
- A4 Web: favicon.svg (P with the cut corner, no bursts), 32 px PNG, 180 apple-touch-icon, 192, 512, 512 maskable, web manifest, theme colour #050505. Relative paths (the site lives in a sub-folder; the app build too).
- A5 Notification icon `ic_stat_postique.xml` = the one-colour shape; reads as a P with its flash at 24 dp.
- A6 512 Play Store PNG in `brand/`. All PNGs come from one script in `brand/` (dev only), so they can be made again.
- A7 `nativeApi` goes up by one, fingerprint updated, `node scripts/native-api.mjs` passes; nothing else in the repo hardcodes the old number.
- A8 A CI job `launch` in android.yml (script `android/ci/launch.sh`) that starts the app cold on API 24, 30 and 34, records the screen, and keeps the recording, a frame strip of the first 3 s, a home-screen shot with the icon, and the notification shade if that is cheap. It fails if the mark's box on the last native frame and on the first web frame differ by more than 1 px. Do not run it yourself.
- A9 Try a local Gradle build. If the SDK cannot be had here, say so plainly; at least check every XML.

**B**
- B1 `<BrandLoader state="gallery|open|export|save">` and the small version (16, 24, 40), exactly the mockup's: list and open = still picture with the light on its edge; export = finished slides land on the stack; save = slides go into the sleeve, which closes. Real covers and real slides, never blank slabs.
- B2 Captions word for word, one file, keyed by state. Timing as in the mockup (appear, 3 s, every 2.5 s, longWait from 6 s with 5.5 s skipped, never the same twice running). A failure removes the caption at once and shows the plain error.
- B3 Nothing before 400 ms; once shown, at least 300 ms.
- B4 Export wired: "Slide 3 of 7" from the real count, a video shows its %, Cancel, the time-left note and every plain error stay. Save wired, sleeve closing 0.43 s. Export and save must not get slower: measure before and after (5 slides, and a 10 s video).
- B5 List wired: one loader past 400 ms; the card shimmer becomes a plain ink-2 tile.
- B6 Route bar component: only after 150 ms, to 80%, then 100%, 200 ms fade. C wires it.
- B7 Loader keeps moving while the page is blocked for 2 s (only transform and opacity move). Prove it with a live capture, not by stepping.
- B8 Reduced motion, `role="status"` with the plain state name (use the app's existing words, English and Hindi), caption hidden from screen readers. Captions stay English in Hindi mode (default, flagged to the owner).
- B9 `brand/preview.html`: what the brief's Acceptance list asks, dev server only, not in the built site.

**C**
- C1 Opening exactly as in the mockup: round 6 for the first 500 ms, round 4 after. 1.66 s. Static first frame in `index.html`, so it paints before React.
- C2 It ends on the app's REAL "Start with your photos" button and the real Home, wherever the button is (draft row above, no song card, Creator setup). Button missing or off screen: hold the name, then a 150 ms fade. No jump at the end: compare the last frame with Home at rest.
- C3 Cold start only. Skipped for a reminder tap, a shared photo, a return to a restored screen, and a web page opened on something other than Home. A tap = 120 ms fade to Home. Home late = wait in the still name.
- C4 It never delays the app: `notifyAppReady` (over-the-air updates roll back without it), taps, notifications and share-in work as before. Home's own speed before and after is measured.
- C5 Reduced motion: name with its dot, still, 150 ms fade at 0.7 s.
- C6 Home logo = the wordmark, lime dot on the i, same place as today's logo in the header; opening hands over to it. Not clipped at 320 px; Creator avatar beside it still fits.
- C7 Opening a template: the tapped cover comes forward from its card (360 ms) and the light goes round it from 0.4 s, with B's loader and captions; the page fades in around it. Heavy work starts only after the cover's first frame is on screen. Back during it still cancels the open. Drafts and Creator posts: same way when there is a picture to bring forward, else the route bar. Take B's loader from `feat/brand-b` when it is there; until then do C1 to C6.
- C8 Route bar (B6) on the other screen changes that take longer than 150 ms; never when a template opens.

## Defaults for open questions (go on with these, flag in the report)
- The Google Fonts stylesheet in `index.html` blocks the first paint on a slow network → leave it, measure how late the first frame is on slow 3G, report. Changing it is out of scope.
- A web update reaching an installed app from before this APK → the opening still runs; a small jump from the old launch picture is accepted.
- Desktop width → as the mockup does at 1280.

## QA, all three
`npm run build` and `npm run build:native` clean, the qa scripts that touch your screens, 0 console errors, shots at 320, 360, 390 and 412x915, English and Hindi, UI polish list in `qa.md`.
Put your result beside the mockup at the same size and time and compare; name every difference. Moving things: live capture at normal speed AND at 6x CPU slowdown AND with the page blocked, then look at the frames yourself. The simplify and code-review skills on the diff.
Report AC by AC in at most 15 lines: pass or fail, what was seen, what was not checked.
