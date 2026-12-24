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

## Waits: only these four change
Times: desktop Chromium, one run each. "Slow" = CPU slowed 6 times (export: 4). No phone was timed.
| State | Where today | Time | Gets |
|---|---|---|---|
| gallery | Home list: no list-wide wait, only a shimmer on each card (`.live` in a card, `.card-skel`, `styles.css:201`, `:509`) | first cards 0.4 s; slow 5.6 s | one loader for the list, only past 400 ms (will rarely show). In the list the card shimmer becomes a plain ink-2 tile (shimmer is on the NEVER list) |
| open | `openNew`, `App.tsx:501`: nothing shows while it waits | 0.3 s; slow 4.9 s | route bar; `open` after 400 ms |
| export | `Progress`, `ExportSheet.tsx:511` | 5 slides + 10 s video 8 s; slow over 35 s | `export`, 40x50, "Slide 3 of 7"; video shows its % |
| save | `Progress`, `ExportSheet.tsx:547`, when saving | not timed | `save` |

Every other wait: **unchanged for now** (start with your photos, another design, arrange again, share, song and beat, type style fonts, own draft, autosave, face reader, making a silent copy).
So their shimmers and font spinner stay in the app, although both are on the NEVER list; removing them is a later, separate job.
Keep in the export sheet: Cancel, time-left note, plain errors.

## Files a build would replace (checked in the repo; ASK the owner before touching any)
All Android paths are under `android/app/src/main/res/`.
| File | What happens |
|---|---|
| `public/favicon.svg` | overwritten |
| `mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png`, `ic_launcher_round.png`, `ic_launcher_foreground.png` (15 files) | overwritten |
| `mipmap-anydpi-v26/ic_launcher.xml`, `ic_launcher_round.xml` | monochrome layer added |
| `values/ic_launcher_background.xml` | #FFFFFF becomes ink-0 |
| `drawable/splash.png`, `drawable-{land,port}-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splash.png` (11 files) | deleted; only `values/styles.xml` uses them |
| `values/styles.xml` (`AppTheme.NoActionBarLaunch`) | new launch frame |
| `values/colors.xml` (`postique_bg` #0B0B0C) | kept: the app window uses it too. The launch frame gets its own ink-0 colour |
| `drawable/ic_launcher_background.xml`, `drawable-v24/ic_launcher_foreground.xml` | unused starter files; leave, or delete on a yes |
| `index.html` | inline first frame, icon links, manifest link, theme colour |

New, nothing overwritten: `/brand`, PNG icons, web manifest. There is no iOS project and no manifest today.
Old mark, NOT in the brief's scope: `.logo` and `.dot` in `src/ui/Home.tsx:142` (question 2); `drawable/ic_stat_postique.xml`, the notification icon, still the italic P (question 2).

## Adjusted, and why
1. Accent lime, not orange. Lime against bone is 1.00:1 (same brightness; only hue separates the chip). Orange is 2.89:1. On ink-0: lime 17.7:1, orange 6.2:1.
2. Caption due at 5.5 s is skipped: the 6 s switch would replace it after 0.5 s. longWait then alternates every 2.5 s.
3. The export bar gives way to the loader plus the real count or %.
4. Opening is skipped for a reminder tap or a shared photo.
5. "Signal once" is judged per brand piece; the app's own lime buttons stay. Choosing orange would put a second accent beside them, which the NEVER list forbids.

## Numbers checked
- Mark corners are 288 units from the centre; the 66dp circle is 313: fits. Android shows the middle 72 of 108dp, so the mark looks 1.5 times bigger than on iPhone. Do not rescale.
- 288dp splash canvas x 480/1024 = 135dp exactly; diagonal 162dp, inside the 192dp visible circle.
- Outer bowl, chip and loaders are 4:5. The bowl's inner hole is 2:3 (kept, verbatim). Chip = 0.3% of the icon. Captions all fit 36 characters.
- Mockup: first intro frame = launch frame, 0 different pixels at 1x, 2x, 2.625x, 3x.

## Slices (each T1)
- **A Icons + launch (M, needs a new APK; not possible over the air).** `/brand` sources, wordmark script (fonttools: Archivo wdth 125, wght 700), Android icon + monochrome, favicon, PNGs, manifest. Old files: only after the owner's yes to the list above. Tests: icon files by size, emulator shots on Android 7, 11, 12+.
- **B Loaders + captions (S, over the air).** Route bar, Swipe loader, `/brand/captions`. Tests: 0.3/1/4/8 s, never the same twice, fail removes the caption at once, reduced motion, status role.
- **C Wiring + opening (M).** The four waits above and the opening; Home wordmark only on a yes to question 2. Tests: Home speed before/after, reminder tap and share skip it, warm start skips it.
- iOS icons and storyboard wait for an iOS project.

## Risks
- Launch frame to web page: the launch frame centres on the full screen, the web page starts below the status bar, so the mark would jump. Offset by the bar heights, and keep the launch frame until first paint (time limit needed; today it hides at once).
- Older Android draws the launch screen through the compat library: check on Android 7 and 11.
- Slow phones freeze the page while a template opens: the loader can keep moving, captions cannot change. Let the loader paint before the heavy work.
- The opening adds up to 1.26 s to every cold start, about 0.9 s more than Home needs on a fast device.
- `index.html` loads Google Fonts with a blocking stylesheet, so on a slow network the inline first frame may paint late. Check it in slice A; a fix is outside the scope, so ask.

## Acceptance check (mockup only, desktop Chromium)
| Item | Result |
|---|---|
| Mark path and chip, compared by script with the brief | Pass |
| Hex values | Pass for the five neutrals and for #FF4D1F in the orange setting. The default accent is the app's lime, by the brief's Step 0 rule: question 1 |
| 24 captions, same words and order | Pass |
| Icon at 1024 (scaled, labelled), 180, 48, 24 px; circle, squircle, rounded square; light and dark | Pass. The 1024 one shows one shape at a time, by the switch |
| Splash with replay | Pass |
| Route bar alone; loader at 3 sizes with reduced motion | Pass. No line at 0.1 s; full line, then gone, at 1 s |
| Button per state, swap at 3 s, longWait at 6 s | Pass, all four timed |
| One line at 320 px | Pass. Widest 235 of 286 px (Geist; Hindi has no captions) |
| Forced export failure shows no caption | Pass, in the walk through and in the loaders section |
| 24 px icon reads as a p | Pass, looked at. Squared letter with a short tail, only about 11 px tall, so it could also be taken for a capital P |
| Launch frame to first in-app frame | Browser drawing: pass, same pixels. Android phone: NOT CHECKED, needs a build (status bar offset, see Risks). iOS: not checked, no project |
| NEVER list, mockup | Pass, see below |
| NEVER list, whole app | FAIL by scope: other waits keep shimmers and a round font spinner; the rest of the app was not audited |
| `/brand/preview.html` itself, real icon files, themed icon on a phone | Not checked: not built |

NEVER list on the mockup, item by item. By script on every element: gradients none (the loader's gutter was drawn with one; now flat slabs), shadows none, blur and glass none, pure black or white none, other typefaces none, emoji none, "Loading..." none.
By reading the drawings: sparkles, stars, wands, play triangles, cameras, film strips, pens, lightbulbs none; round spinners, bouncing dots, shimmer none; one accent at a time in lime. The gear and music note in the walk through are the app's own icons.
Page at 320, 390 and 1280 wide: no sideways scroll, no page errors, no outside requests.

## Questions for the owner
1. Lime or orange? Recommended: lime, by the brief's rule.
2. The logo on Home and the notification icon still show the old P, and are outside the brief's scope. Change them too? Recommended: yes, both.
3. May the build replace or delete the files listed above? Recommended: yes.
4. Hindi. Recommended: today's Hindi words, no caption, until the owner writes Hindi captions.
