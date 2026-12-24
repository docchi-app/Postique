# Brand kit: icon, opening, loaders, captions
Status: SPEC + MOCKUP, waiting for the owner. No app code before the owner's yes. Branch `design/brand-kit`.
Brief: `brand-kit-brief.md` (design, motion and words are the owner's). Mockup: `mockups/brand-kit/index.html`.

## Audit
- Vite + React 19 web app, and the same app in Capacitor on Android (minSdk 24). No iOS project. No web manifest.
- Dark only. `src/styles.css`: bg #0b0b0c, surface #161618, raised #1c1c1f, text #f5f5f5, muted #a1a1a6, accent #d7ff3d (lime). `--spring` overshoots: never use it here.
- UI font Geist (Hindi: Anek Devanagari). Not on the brief's NEVER list.
- Icon: `public/favicon.svg` (Georgia P + lime dot). Android launcher files sit on a white background; launch theme `AppTheme.NoActionBarLaunch` still draws the old `@drawable/splash`.
- Old logo: `.logo` in `Home.tsx:142` (Instrument Serif + lime dot), favicon, Android icon and splash. "Made with Postique" on exports is plain text (`engine/draw.ts:303`).

## Roles
| Brief | App |
|---|---|
| signal | **#d7ff3d**, the app's accent (the brief's own rule) |
| UI font | Geist |
| ink-0, ink-1, ink-2, bone, mute | as in the brief, brand pieces only; the app keeps its own greys |

## Waits
Times: desktop Chromium, one run each. "Slow" = CPU slowed 6 times. No phone was timed.
| Wait | Time | Gets |
|---|---|---|
| Home, first cards | 0.4 s; slow 5.6 s | the opening covers it |
| Template list, Personal/Creator | in the bundle, no wait seen | gallery, only if ever over 400 ms; will rarely show |
| Card shimmer (`card-skel`, max 2.5 s) | photos over the network | plain ink-2 tile (shimmer is on the NEVER list) |
| Open a template | 0.3 s; slow 4.9 s | route bar; `open` after 400 ms |
| Start with your photos, 7 photos | 3.7 s including reading the files | keeps its screen, words and Stop |
| Another design, Arrange again | not timed | as today (button pulses) |
| Export, 5 slides + 10 s video | 8 s; over 35 s at 4 times slower | `export`, 40x50, "Slide 3 of 7"; video shows its % |
| Save or share a finished file (Android) | not timed | `save` for saving; "Getting your files ready…" for share, no caption |
| Draft autosave | silent | nothing |
| Open own draft | shown only when slow | loader + today's words, no caption (question 3) |
| Song loading, finding the beat; type style fonts | not timed | today's words; the round font spinner becomes the 16x20 loader |
| Face reader, first use (about 2 MB on the web) | background | nothing |
| Background removal | not found in the code | decide when it is built |
Keep: Cancel, time-left note, Stop, plain errors.

## Adjusted, and why
1. Accent lime, not orange. Lime against bone is 1.00:1 (same brightness; only hue separates the chip). Orange is 2.89:1. On ink-0: lime 17.7:1, orange 6.2:1.
2. Caption due at 5.5 s is skipped: the 6 s switch would replace it after 0.5 s. longWait then alternates every 2.5 s.
3. The export bar gives way to the loader plus the real count or %.
4. Opening is skipped for a reminder tap or a shared photo.
5. "Signal once" is judged per brand piece; the app's own lime buttons stay.

## Numbers checked
- Mark corners are 288 units from the centre; the 66dp circle is 313: fits. Android shows the middle 72 of 108dp, so the mark looks 1.5 times bigger than on iPhone. Do not rescale.
- 288dp splash canvas x 480/1024 = 135dp exactly; diagonal 162dp, inside the 192dp visible circle.
- Outer bowl, chip and loaders are 4:5. The bowl's inner hole is 2:3 (kept, verbatim). Chip = 0.3% of the icon. Captions all fit 36 characters.
- Mockup: first intro frame = launch frame, 0 different pixels at 1x, 2x, 2.625x, 3x.

## Slices (each T1)
- **A Icons + launch (M, needs a new APK; not possible over the air).** `/brand` sources, wordmark script (fonttools: Archivo wdth 125, wght 700), Android icon + monochrome, favicon, PNGs, manifest. Remove the old splash drawable. Tests: icon files by size, emulator shots on Android 7, 11, 12+.
- **B Loaders + captions (S, over the air).** Route bar, Swipe loader, `/brand/captions`. Tests: 0.3/1/4/8 s, never the same twice, fail removes the caption at once, reduced motion, status role.
- **C Wiring + opening (M).** The table above, Home wordmark, opening. Tests: Home speed before/after, reminder tap and share skip it, warm start skips it.
- iOS icons and storyboard wait for an iOS project.

## Risks
- Launch frame to web page: the launch frame centres on the full screen, the web page starts below the status bar, so the mark would jump. Offset by the bar heights, and keep the launch frame until first paint (time limit needed; today it hides at once).
- Older Android draws the launch screen through the compat library: check on Android 7 and 11.
- Slow phones freeze the page while a template opens: the loader can keep moving, captions cannot change. Let the loader paint before the heavy work.
- The opening adds up to 1.26 s to every cold start, about 0.9 s more than Home needs on a fast device.

## Questions for the owner
1. Lime or orange? Recommended: lime, by the brief's rule.
2. The brief stops at "Wire the Swipe loader and". What followed? Default: route bar and captions, placed as in the table.
3. Waits with no caption set (own draft, song, share). Recommended: loader with today's plain words.
4. Hindi. Recommended: today's Hindi words, no caption, until the owner writes Hindi captions.
