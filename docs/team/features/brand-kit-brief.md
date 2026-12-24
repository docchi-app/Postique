# Brand kit: the owner's brief, verbatim
The first copy was cut off at the end; the ending (Scope onward) came later through the lead.

## Objective
Build the Postique brand kit: app icon, splash screen, loaders and loader captions for Android, iOS and Web/PWA. Postique gives creators ready-made carousel and reel templates. The design and the copy are fully specified below. Execute them exactly. NEVER substitute your own concept, colours, fonts, motion or wording.

## Step 0: audit before writing anything
1. Detect the stack (Flutter, React Native, Capacitor/Ionic, Angular or React PWA, native) and where icons, splash and theme tokens live.
2. Read the existing theme: colours, fonts, radii, easing.
3. Find every loading state in the app: template list, opening a template, export, save.
4. Print a short summary. If the app already defines an accent colour or a UI font, map it to the roles below and use it instead of my default. If asset locations are ambiguous, stop and ask.

## The system: one atom
Everything is built from a 4:5 portrait rectangle, the shape of a carousel post. NEVER add any other shape or motif.

Tokens (dark only):
- ink-0 #050505 background
- ink-1 #0F0F0F raised surface
- ink-2 #1C1C1C tracks and hairlines
- bone #F2EFE8 mark and text
- mute #8A8780 secondary text
- signal #FF4D1F accent. Used exactly once per composition and under 5% of its area.

Easing: snap = cubic-bezier(0.7, 0, 0.2, 1). exit = cubic-bezier(0.4, 0, 1, 1). NEVER use bounce, spring, overshoot or elastic.

## 1. Mark (master, 1024 x 1024)
Use this geometry verbatim. A lowercase p whose bowl is a 4:5 post frame, plus one signal chip (the next slide).

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#050505"/>
  <path fill="#F2EFE8" fill-rule="evenodd" d="M352 272H628A44 44 0 0 1 672 316V628A44 44 0 0 1 628 672H432V752H352Z M432 352V592H592V352Z"/>
  <rect x="620" y="687" width="52" height="65" fill="#FF4D1F"/>
</svg>

Rules:
- Flat fills only. No gradient, shadow, glow, stroke, texture or 3D.
- At 32px and below, remove the chip.
- Monochrome variant: mark and chip in one colour on transparent.

## 2. Wordmark
- "postique", lowercase, Archivo variable (OFL) at wdth 125, wght 700, letter-spacing -0.02em, fill bone.
- Replace the dot of the i with a 4:5 rectangle of the same width as the i stem. It is signal when the wordmark stands alone and bone when the mark is beside it.
- Convert to outlined SVG paths at build time (fonttools or opentype.js as a dev-only step). Ship no font file for it.
- Vertical lockup: mark above, wordmark below, gap = 0.6 x mark width, wordmark width = 1.1 x mark width.
- Any other text uses the app's existing UI font. NEVER add a second new typeface.

## 3. Icon outputs
- iOS: 1024 PNG, opaque, square corners (the system masks it), plus iOS 18 dark and tinted variants.
- Android: adaptive icon with the mark as a transparent foreground and ink-0 as background, a monochrome layer for themed icons, and a 512 Play Store PNG. The master already fits the 66dp safe circle, so do not rescale it.
- Web: favicon.svg, 32px PNG, 180 apple-touch-icon, 192 and 512 PNGs, 512 maskable, and manifest entries with background_color and theme_color #050505.

## 4. Splash
Native launch frame (static): ink-0 field, mark without the chip, centred on both axes, 135dp / 135pt / 135 CSS px tall. Use the Android 12 SplashScreen API with no icon background and no exit animation, an iOS launch storyboard, and inline HTML and CSS in the web entry file so it paints before the framework boots.

In-app intro. Its first frame MUST be pixel-identical to the native frame so nothing jumps.
- 0-120ms: hold
- 120-300ms: chip scales 0 to 1 from its bottom-right corner (snap)
- 300-760ms: mark and chip move up 40px while the wordmark reveals left to right beneath them (snap)
- 760-1060ms: hold
- 1060-1260ms: opacity to 0 (exit), revealing the app

Rules: it plays once on cold start only. Skip it on warm start and resume. If the first screen is not ready, hold the final frame and never loop. No tagline, no version number, no progress bar.

## 5. Loaders
Route bar (every navigation):
- A 2px signal line on the top edge.
- Show it only if navigation takes longer than 150ms.
- Grow to 80% on a decelerating curve, complete to 100% when done, then fade over 200ms.
- NEVER block the screen for a route change. The route bar never has a caption.

Swipe loader (content regions that take longer than 400ms):
- A 4:5 window with ink-2 fill, radius 12% of its width, overflow hidden.
- Inside, a strip of bone slabs, each the size of the window, separated by an ink-0 gutter of 12.5% of the width.
- Each cycle moves the strip left by one slab plus gutter: 520ms snap, then 280ms hold. Loop 800ms.
- Sizes: 16x20, 24x30, 40x50.
- Once shown, keep it visible at least 300ms.
- It takes a state prop: gallery, open, export or save.

Build the loaders with SVG and CSS on web and the platform's native animation elsewhere.

## 6. Loader captions
Every time the Swipe loader appears, show one caption under it, chosen by the loader's state. Use these captions verbatim. NEVER write new ones, reword them, or add emoji or exclamation marks.

gallery (loading the template list):
- Your next banger is in here.
- Fresh templates, coming in hot.
- The feed has no idea what's coming.
- Scroll-stoppers, lining up.
- Good taste, loading.
- Pick one. Make it yours.

open (opening a template):
- Great pick.
- You have an eye for this.
- This one's going to hit.
- Setting the stage for you.
- Canvas warming up.
- Good choice. Let's build.

export:
- You nailed this one.
- Raising the temperature.
- This is going to stop thumbs.
- Packaging your banger.
- The algorithm isn't ready.
- Clean work. Almost out.

save:
- Too good to lose.
- Locking in the good stuff.
- Progress banked.
- Keeping this one. Smart.

longWait (any state, after 6 seconds):
- Big one. Worth the wait.
- Still cooking. Nearly there.

Behaviour:
- Pick at random within the current state. NEVER show the same caption twice in a row.
- One caption per loading event. If the load passes 3 seconds, crossfade to another every 2.5 seconds. After 6 seconds, switch to the longWait set.
- On failure, remove the caption immediately and show the plain error. NEVER show praise next to an error.
- During export, when real progress is known, add a second line under the caption ("Slide 3 of 7") at 12px in mute.

Style:
- The app's existing UI font, 14px, weight 500, colour bone, centred, 16px below the loader.
- One line only, 36 characters maximum.
- Entry: 120ms after the loader appears, fade in with a 4px rise over 240ms (snap).

Storage: keep all captions in one file, /brand/captions, keyed by state, so they can be edited or translated without touching components.

## Accessibility
- Under prefers-reduced-motion: the Swipe loader becomes an opacity pulse (1 to 0.4 to 1 over 1200ms), captions fade in without the rise, the splash shows its final frame, and the route bar does not animate its growth.
- Loaders expose a status role that announces the functional state ("Loading templates", "Opening template", "Exporting", "Saving"). The caption is hidden from screen readers.

## NEVER
- Gradients, glow, neon, glass or blur effects, drop shadows, bevels
- Sparkles, stars, wands, play triangles, cameras, film strips, pens, lightbulbs, emoji
- Circular spinners, three bouncing dots, shimmer skeletons
- Inter, Poppins, Roboto, Montserrat or any typeface not named above
- A second accent colour, or pure #000000 or #FFFFFF
- The word "Loading..." as visible text

## Scope
- Create /brand (sources, tokens, captions, preview.html) and platform icon, splash and loader files in conventional locations.
- Wire the Swipe loader and its state into the four existing loading states found in Step 0.
- Do NOT touch other feature code, routing logic, dependencies or build config beyond what icon and splash registration needs. Only make changes directly requested.

## Acceptance
- Mark path, all hex values and all captions match exactly.
- /brand/preview.html shows the icon at 1024, 180, 48 and 24px under circle, squircle and rounded-square masks, on a light and a dark wallpaper.
- Preview shows splash with replay button, route bar, Swipe loader at all three sizes with reduced-motion toggle.
- A button per state that shows the loader with its captions incl. the 3-second swap and longWait set.
- Every caption fits on one line at 320px width.
- A forced export failure shows no caption.
- Icon rendered at 24px and confirmed by viewing that it reads as a p.
- No visible jump between native launch frame and first in-app frame on each platform.
- No item from the NEVER list anywhere.

## Stop and ask before
- Adding any runtime dependency (Lottie included).
- Deleting or overwriting existing icon or splash assets (list them first).
- Changing anything outside Scope.
