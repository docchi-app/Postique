# Brand kit: icon, opening, loaders, captions
Status: SPEC + MOCKUP, waiting for the owner. No app code before the owner's yes. Branch `design/brand-kit`.
Brief: `brand-kit-brief.md` (design, motion and words are the owner's). Mockup: `mockups/brand-kit/index.html`.

## Round 6 (current for the mark and the first 500 ms of the opening): a flash that looks like one

Owner on round 5: "does it seriously even looks like a camera flash?" It did not: a lime block on the corner is a green rectangle. Twelve ideas were drawn and judged at 48 px (bolt reads as fast charging, a dot with light all round as a sun, a star as a sale badge). Chosen: the P's top right corner is cut and three bursts of light fly off it.

**Mark**, on 1024, drawn with `translate(512 512) scale(.89) translate(-556 -490)`, all inside the 313 safe circle. P `M352 294H602L672 364V650A44 44 0 0 1 628 694H432V774H352Z M432 374V614H592V374Z`. Bursts: 38 wide, square ends, lime #D7FF3D, all from the point 610,356; angle from upright / start / end: 8° 92-160, 45° 92-200, 82° 92-160. At 32 px and below: P with the cut corner only, no bursts: `M352 272H602L672 342V628A44 44 0 0 1 628 672H432V752H352Z M432 352V592H592V352Z`. One colour (notification): the same shape.

**Opening, first 500 ms** (1.66 s in all, unchanged): from 80 ms the bursts fly outward. The two outer ones shrink to nothing in 200 ms, in width too, so no slivers are left. The middle one flies over the letters, turns upright and lands as the dot of the i. From 500 ms on it is round 4's.

The save sleeve's P carries the bursts. The numbers in `mockups/brand-kit/index.html` win over this text.

## Round 5: export and save loaders of round 2 are back (current); its mark and opening start REPLACED by round 6
Owner approved the opening and the round 3 loader for the list and opening a template.

**Mark (REPLACED by round 6).** The P is the camera body, its hole the lens, the flash sits on the top right of the body in its own seat. On 1024: P `M352 294H540V330H672V650A44 44 0 0 1 628 694H432V774H352Z M432 374V614H592V374Z`; flash x 560, y 250, 112 x 60, square corners, gap 20. Far corner 307 from the middle (safe circle 313). Flat and still. At 32 px and below: the plain P, no flash, no seat. One colour (notification): same shape, the gap keeps it apart.
Drawn and dropped: cut into the corner (P falls apart, reads "rj"), beside the P (badge), upright on top (antenna), on a foot (water tap), inside the body (too small at 48 px).

**Launch frame** = the mark with its flash (before: no dot). The flash is there from the first frame, nothing grows in.

**Opening, only the start changed (REPLACED by round 6)** (1.66 s as before): 80-500 ms the flash pops up off the body, swings out to the right over the letters, comes down on the i and turns from a wide flash into the 4:5 dot. It does not fire. Everything from 500 ms on is round 4's.
**New build note:** the dot needs TWO elements, one per part (`.fd`, then its twin `.tw` from 800 ms). With a movement in each part on one element, the browser holds both back while the page is blocked and the dot sits still. Round 4 had this fault too.

**Export and save:** round 2's pictures (Deal, below), with "Slide 3 of 7", Cancel, captions, and the sleeve's 0.43 s closing. The captions keep round 3's type and fade, so all four waits match.

**Decided (D-119):** accent lime, final (older lines on orange no longer count). Old icon, opening files, Home logo and notification icon: replace all four.

Checked: see the handoff.

**Decided (D-119):** accent lime, final; the orange setting is gone from the mockup, older mentions of it below are history. Old icon, launch picture files, Home logo and notification icon get replaced. **Open:** the owner's yes to the flash on the P; nothing goes into the app before that.

## Round 4 (opening current from 500 ms on; its start, mark and launch frame REPLACED by round 5): one opening, "the dot becomes the button" (1.66 s)
Replaces Line and Dot of round 3. Icon, loader and captions of round 3 stay. Code to copy from: `mockups/brand-kit/index.html`, from `/* opening: one object` to `/* captions and waits */`.

| ms | What moves | Curve |
|---|---|---|
| 0-100 | launch frame (mark only, 135 px tall, centred); the chip grows from its corner | .2,0,.1,1 |
| 80-500 | the dot leaves first, passes beside the bowl, floats over the letters, lands on the i | .3,0,.3,1 |
| 100-500 | the mark shrinks and slides left and is the p. At 250 ms the letter p is shown over it, at 262 ms the mark is cut: two hard cuts at top speed, no fade | .6,0,.12,1 |
| 152-502 | the letters come out from behind the mark, one letter gap away from it | .6,0,.12,1 |
| 500-800 | name still, 62% of the width, 268 px at most. **Home late = wait here** | |
| 800-1040 | letters slide into the i with a clear gap at both sides of its stem; the stem goes up into the dot; the dot grows to chip size | .55,0,.75,.35 |
| 1040-1090 | breath | |
| 1090-1200 | dip 15 px, a hair flatter; square corners become round, accent becomes button lime; the ground becomes Home's | .4,0,.5,1 |
| 1200-1550 | springs up as a 4:5 slide (y .34,0,.3,1.1, about 2 px past), opens sideways into the button from 36% on (.5,0,.16,1) | |
| 1248-1658 | Home rises from below the screen in full colour: song, tabs, tagline, cards; right column 90 px further away | .3,.1,.12,1 |
| 1390-1590 | Home's logo and gear fade in | |
| 1550-1650 | lime fades off the real button, so its words appear | |

Build notes
- `transform` and `opacity` only, all worked out before it starts; one start time for every animation of a part. Part two gets its own only if Home is late.
- Measure the real "Start with your photos" button. It moves: a draft row can sit above it, and without the song card it is full width. If it is missing (Creator setup) or off screen: hold the name, then a 150 ms plain fade.
- The slide is three pieces (two round ends that scale evenly, a middle that stretches, 6 px overlap), so corners stay true. Use the button's own corner radius (20).
- Keep Home's scroller locked until the end, then remove every animation and the stage. Before it starts only the mark may be drawn, or the name flashes behind it.
- **One animation per property per element in each part, and a hard cut runs on to the end of the opening.** Two transforms (or two opacities) on one element, or a 1 ms step, look right when stepped by seek but not when played: the slide stayed hidden and the dot hung low on a slow phone. Always check with a live capture, including one with the page blocked.
- Letters start 4 px further out and fold 4 px further in, or specks show beside the p and under the dot.
- The third opening of round 3, "Through the P", is kept in `mockups/brand-kit/through-the-p.html` (not chosen, not to build).
- Tap = 120 ms fade to Home; if Home is late the tap is remembered. Cold start only. Reduced motion: name with its dot, still, 150 ms fade at 0.7 s.

Measured (desktop Chromium, no graphics chip, 2x, 60 a second; other checks were running beside it, so read as rough)
| | Name (0-510 ms) | To Home (800-1660 ms) |
|---|---|---|
| Normal speed, 390 | 31 of 31 drawn | 49 of 52 |
| 6x slower, 390 | 27 of 31 | 50 of 52 |
| 6x slower, 412x915 | 25 of 31 | 49 of 52 |
| 6x slower, page frozen 2 s / 1.2 s | 26 of 29 | 45 of 49 |

The longest gap was 82 ms (frozen, name) and about 50 ms on the way to Home. The browser's own "dropped" mark is high in the frozen run (28 and 47), as it also counts frames the frozen page could not add to.

Checked at 320x568, 360x640, 360x800, 390x720, 390x844, 412x915, 430x932: dot at least 3.8 px clear of the letters; slide never over "Personal"; it lands within 0.13 px of the real button. Launch frame = first frame, 0 different pixels at 3x. Replay, half speed, skip, slow phone, reduced motion, full screen and close: no page errors.
Weak points: at 320x568 the slide touches the song card for about 4 ms; at the swap a thin line of edge pixels on the button differs at 3x (not looked at closely); at 390 the button's words take two lines in the mockup, not compared with the app. No real phone was used.

## Round 3: what I studied
Pages read on 24 Dec 2026. One thing taken from each, principles only.
| Source | Taken |
|---|---|
| [Google Design, Evolving the Google identity](https://design.google/library/evolving-google-identity) | A brand dot can speak for the app if it always follows the same few paths and curves. Ours has one: land on the i |
| [Android, splash screens](https://developer.android.com/develop/ui/views/launch/splash-screen) | Launch animation at most 1,000 ms, start delay at most 166 ms, everything inside a 192 dp circle |
| [IBM Carbon, motion](https://carbondesignsystem.com/elements/motion/overview/) | Expressive motion only at rare moments (the opening). Waits get the quiet kind |
| [Atlassian, motion](https://atlassian.design/foundations/motion) | One focal point at a time, exits faster than entrances |
| [Emil Kowalski, Great animations](https://emilkowal.ski/ui/great-animations) | Only transform and opacity, run by CSS or the browser's own animations, stay smooth when the main thread is busy |
| [Rauno Freiberg, Invisible details of interaction design](https://rauno.me/craft/interaction-design) | A thrown thing keeps its speed and angle; an animation seen a hundred times becomes a burden |
| [Robb Owen, CSS blend mode shaders](https://robbowen.digital/wrote-about/css-blend-mode-shaders/) | A hologram convinces when colour shows only where the light hits |
| [Memodo, motion design guide](https://www.memodo.de/m/motion-design-guide/) | A settle loses energy: each bounce is shorter than the one before |
| [Yeti for Semiotic, loader](https://contra.com/p/L63k7LQB-three-states-one-seamless-experience-or-semiotic) | The loop must have no seam, whether it runs two seconds or two minutes |
| [Nielsen Norman Group, response times](https://www.nngroup.com/articles/response-times-3-important-limits/) | Up to 1 s needs little; past 10 s people need real progress and a way out |

Blocked, so not used: Plaid's Threads logo case study (Medium, 403), Viget on skeleton screens (429), UX Collective on skeleton screens (403).

## Round 3 (with 3b): list and open loaders and captions current; icon, export and save REPLACED by round 5; the openings Line and Dot REPLACED by round 4
Replaces round 2's openings and loaders. Words that count: `brand-kit-round3-brief.md`, then `brand-kit-round3b-brief.md`. 3b replaced the dot that walked round the cover.

**Launch frame.** Mark 70 dp tall, name 204 dp wide, 26 dp apart: 16% larger than before, compared standing still; the larger one looks sure of itself, the smaller one lost on the screen. Catch: Android cuts the launch icon to a 192 dp circle, and the larger name is wider than that. So the phone's own frame shows ONLY the mark, same place and size (by calculation its far corner is 95.7 dp from the middle, just inside: check on a phone). The name fades in under it, 0-180 ms, during the opening, no time added. If the owner wants the name in the phone's frame too, the size must go back to 176 dp.

**Line, 1.12 s.** 120-880 ms one line, 13 px wide, leaning 34 degrees, passes the name from top left to bottom right, curve (.42,.08,.4,.94). Pink, violet, white core, blue, mint; cut to the letters. 940-1120 fade to Home.

**Dot, 1.19 s.** Starts at 60 ms, one path of 900 ms, worked out once (`dotPath`, three joined curves):
| ms in the path | Where |
|---|---|
| 0-388 | in from the top left edge down to the dip, beside the name |
| 388-536 | up out of the dip, round the corner of the p, over the letters and under the mark |
| 536-690 | down onto the i |
| 690-895 | two bounces, 10 px then 3.4 px |

It touches no letter: at least 3.5 px clear all the way at 320, 360, 390 and 430 wide, 5.6 px clear of the mark. Size goes from 2.3 to 1 along the way. 1010-1190 fade to Home. No flash; it can come back as one faint blink on landing.
Home late: the finished name waits, still. Reduced motion: name with its dot, still, then a short fade.

**Loader: the cover comes forward, then a light on its edge.** Three ideas drawn, 12 frames each at phone size:
- A, light on the edge: kept. Calm, no stops, and the cover stays the hero.
- B, a light sliding on a line under the cover: lost, it could be any app. Its first half, the cover coming forward, is kept.
- C, a soft glow breathing behind the cover: lost, heavy, and it greys the ground behind the caption.
- Colour: lime with a pale head. The Line's colours were drawn too; round a colourful cover they compete with it.

| Part | Numbers |
|---|---|
| Cover comes forward | from its place in the list to its place on the page, 360 ms, curve (.3,.05,.1,1), `transform` from the top left corner. The one in the list hides. Ground fades in 0-200 ms, bars 140-360 ms |
| Light | from 0.4 s, fades in 400 ms. 2 px wide, 3 px outside the cover so it reads on pale covers too, on a still ring of white at 10%. 3.6 s a round, bright head, tail about 40% of the round |
| Even speed | a turning layer 1.68 times the cover's width in a rounded clipped box. 40 angle steps in `@keyframes turn`, worked out for a 4:5 slide with corners of 6.4% of its width, so the light keeps one speed along sides and corners. Another shape needs its own steps |
| End | light and caption fade in 240-400 ms; the page can already be used. The cover never moves or changes |
| Caption | 15 px, weight 450, 22 px under the cover. Changes by fading only: 220 out, 360 in |

- List: a plain slide with the mark, 128 wide, same light. Export: the slide being made, 128 wide, real "Slide 3 of 7". Save: no new picture; the light goes round the first finished slide already on the sheet, the caption takes the buttons' place. Small, 16 to 40 wide: a plain slide with the light on its edge, 1.5 px.
- Kept: nothing before 0.4 s, then at least 0.3 s; plain error without caption; line at the top for other screen changes, NOT when a template opens (one moving thing is enough).
- Reduced motion: no gliding, the page fades in 160 ms; the light is a still ring that slowly fades up and down (3 s).

**A build needs:** the opening and the gliding through the browser's own animations; the cover's first frame on screen BEFORE the heavy page work starts; the list left in place under the page until 380 ms; solid lime values with alpha if old WebViews lack `color-mix`; captions cannot change while the page is stuck, the light can.

**Checked, desktop Chromium**
| Check | Result |
|---|---|
| Page blocked 2 s during the light | 111 to 112 different frames, longest gap 17 ms, two runs; same at 6x CPU slowdown |
| Page blocked 350 ms during the gliding | 20 to 21 different frames, longest gap 17 to 33 ms, two runs; same at 6x |
| Cover before and after the page is ready | same place and size at 320, 390, 1280 |
| 0.3 s wait | no light, no caption |
| Widest caption | 249 px, one line at 320 |
| Mark in the launch frame = mark in the opening | same pixels at 320, 390, 1280 |
| Sideways scroll, page errors, outside requests at 320, 390, 1280 | none |
| Reduced motion (loader, opening), failure when opening, slow Home | looked at, fine |
| Failure of list, export and save | plain error, no light, no caption (checked by script) |

Not checked: a real phone; the light over real, heavy page building.
Question: Line or Dot? Recommended: Dot. It finishes the name.

## Round 2, REPLACED by round 3 (owner's word on round 1: hologram over logo and name; the loader "has nothing in it"; "mediocre")
**Overrides the brief:** gradients and light in the opening, a foil edge in the loaders, the opening's moves, the blank Swipe slab and its 40x50 size, the lockup scaled up 1.36 in the opening.
**Still as in the brief:** mark, wordmark, lockup proportions, captions and their timing, flat icon, no spinners, dots, shimmer or sparkles, plain error without a caption, first frame = launch frame.

### Opening, two designs to choose from (question 5)
The mockup has a switch, Hologram / Dot and flash. Same launch frame, same hand-over, same length.

### Opening 1, Hologram: a foil card in the light (1.30 s, plus 0.03 s to clear)
| ms | What happens |
|---|---|
| 0-100 | Launch frame, flat |
| 100-620 | One light edge crosses the card, starting as a long bright line already at the mark's corner. Where it has passed, a 4:5 card and foil exist: mark first, name last. Chip grows 250-430 |
| 100-960 | The card turns away and back. Colour follows the angle; 4:5 frames engraved around the bowl light up outward; tiny 4:5 cells in the letters flash one by one |
| 900-980 | Foil calms to flat bone |
| 980-1300 | Mark shrinks into the p, chip lands as the dot of the i, name takes its place on Home while Home fades in |

First screen late: the card waits, still, and answers to a finger (mockup: also tilt, where the browser allows it). It never loops. Reduced motion: one still foil frame, then a fade.
How: one 2D canvas. Colour is worked out on small buffers (two of 55x68 points, one of 50x50), stretched, then cut by masks made once. No WebGL, no library. If early frames are slow, the canvas redraws itself at lower resolution.
The hand-over needs the new logo on Home (question 2). With the old logo there, end on a plain fade.

### Opening 2, Dot and flash (1.30 s, plus 0.03 s to clear)
| ms | What happens |
|---|---|
| 0-100 | Launch frame, flat |
| 100-560 | Mark rises and grows to 1.8 (name 178 px wide), the room dims (mark to 42%), the name comes up at 30% with no dot on its i |
| 180-680 | The 4:5 dot falls from above the screen, speeding up, passes behind the P (seen through its bowl) and shrinks to the size of the dot of the i. A short streak behind it follows its real speed |
| 680 | It stops dead. The i and its neighbours give 3 px and ease back; no bounce. One flash: the dot is a hard white tile, up to 1.9 times its size, for two or three frames; the letters near it go white, falling off with distance. Gone in about 0.15 s |
| 680-920 | The name, then the P, stay lit, nearest first |
| 980-1300 | The same hand-over to Home |

Why: the name waits unlit, so the missing dot is noticed and the small flash has something to light. The mark shows **no chip** here: the launch frame has none, and one dot is one accent. No light on the background: tried, it read as a round glow. Light only on letterforms.
Overrides the no-glow rule for the flash only. The whole picture is worked out from the time, so there cannot be a second flash. Reduced motion: the finished logo, still, then a fade; no flash. "Hold it and turn it" is for the hologram only.
How: one 2D canvas behind the page's own mark; letters are filled with one radial gradient centred on the dot.

### Loaders: three ideas
1. **Deal.** The person's real slides are dealt, lifted, stacked and tucked. Each wait has its own action, so the picture says what is happening.
2. **Foil press.** A blank slide, and the opening's light edge prints it. Close to the opening, but says the same thing for every wait and starts blank again.
3. **Contact sheet.** A wall of tiny frames, one lit at a time. Calm, but reads as a grid placeholder and tells nothing.

Picked 1, with a thin foil edge from the opening so it is one family. The edge belongs to the middle card: it lights when the card arrives and is gone before it leaves. Captions change one after the other, never on top of each other (old out 0.12 s, new in 0.22 s).

| State | Picture | End beat |
|---|---|---|
| gallery | 8 template layouts dealt past, one each 0.9 s, 7.2 s round | cards fly from the middle to their places |
| open | the tapped cover lifts off its card at once; after 0.4 s it comes apart in layers that settle and rise (3.2 s) | layers close, 0.43 s |
| export | current slide turns in the foil edge, finished ones land on a stack, next ones wait. Moves only on real progress | last slide, then Ready |
| save | slides drop into a sleeve with the mark (3.3 s round) | sleeve closes, foil edge lights, 0.43 s |
| small, 16x20 and 24x30 | five plain two-colour layouts, one each 0.9 s | none |

The end beats of open and save add 0.43 s after the work is done. Only transform and opacity move, in CSS, so list, open, save and small should keep moving while the page is busy (not tested on a phone). Only the export stack needs the page.
In the app: list pictures come from template definitions already in the app; open and export use the real cover and slides. If a cover is not drawn yet, use the template's colours and layout, never a blank slab.

### Measured (desktop Chromium without a graphics chip, 390 wide, 2x)
| | Normal | CPU slowed 6 times |
|---|---|---|
| Opening, time between frames | middle 16.7 ms, slowest 5% 16.7 | middle 16.7, slowest 5% 66.7 (dropped frames, mostly at the start) |
| Opening, drawing per frame | 1.8 ms | 12.1 ms |
| Each of the four loaders | 16.7 / 16.8 ms | 16.7 / 16.8 ms |

Passed: launch frame = first frame and the frame at 80 ms, 0 different pixels at 1x, 2x, 2.625x, 3x; no sideways scroll or page errors at 320, 390, 1280; no outside requests; widest caption 235 of 286 px at 320; reduced motion; a failed list, open, export and save each show the plain error and no caption.
Round 2b, both openings: first frame and 80 ms frame = launch frame, 0 different pixels at 2x, 2.625x, 3x; at 1x at most 40 pixels differ by 1 step of 255, all on the drawn phone's rounded corners. Replay and switching at 0.3, 0.7 and 1.1 s, slow Home, orange, reduced motion, 320 / 390 / 1280, and failing all four waits: pass, no page errors.
Fixed on the way: Home's logo stayed hidden after the opening ended.
Not checked: a real phone, tilt on a phone, 60 s waits by eye, drawing time of Dot and flash on a slow phone. The round 1 tables below cover the icon, line and captions; their loader and "gradients none" lines no longer hold.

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
| export | `Progress`, `ExportSheet.tsx:511` | 5 slides + 10 s video 8 s; slow over 35 s | `export`, "Slide 3 of 7"; video shows its % |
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
- **B Loaders + captions (S, over the air).** Route bar, the four loaders and the small one, `/brand/captions`. Tests: 0.3/1/4/8 s, never the same twice, fail removes the caption at once, reduced motion, status role.
- **C Wiring + opening (M).** The four waits above and the opening; Home wordmark only on a yes to question 2. Tests: Home speed before/after, reminder tap and share skip it, warm start skips it.
- iOS icons and storyboard wait for an iOS project.

## Risks
- Launch frame to web page: the launch frame centres on the full screen, the web page starts below the status bar, so the mark would jump. Offset by the bar heights, and keep the launch frame until first paint (time limit needed; today it hides at once).
- Older Android draws the launch screen through the compat library: check on Android 7 and 11.
- Slow phones freeze the page while a template opens: the loader can keep moving, captions cannot change. Let the loader paint before the heavy work.
- The opening adds up to 1.33 s to every cold start, about 0.9 s more than Home needs on a fast device.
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
1. The flash on the P: yes, or what should change?

Answered by the owner (D-119): the accent is lime, final, orange is out; the old icon, opening files, Home logo and notification icon may all be replaced (not done yet, app work).
