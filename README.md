# Postique

Ready-made Reels, Stories and Status.

Pick a template, add your photos, choose a filter, change the words, and save a
video or image for Reels, Shorts and WhatsApp Status. There is no editing: every
template is a finished design.

## Grids and profile puzzles

- **Layouts.** Grid templates (Bento, Classic grid, Mosaic, Side by side, Tall strip,
  Magazine grid, Polaroid scatter, and Photo dump) have a **Layout** tab: pick how the
  photos are arranged, then tap Spacing, Corners and Background. The layout follows
  how many photos you add until you pick one yourself, and photos glide to their new
  places when it changes.
- **Profile puzzle.** *Profile puzzle* and *Puzzle mix* spread one picture over 3, 6 or
  9 tiles in 3:4 (1080×1440, saved at 2160×2880). **Profile view** previews them as a
  profile page. Post the tiles in order, post 1 first: the last post lands top-left.

## Carousels: strip view, seamless templates, swipe video

- **Strip view.** A carousel opens in a strip with a **Whole strip / One slide** toggle (One slide on phones,
  Whole strip on wide screens). *Whole strip* shows every slide side by side with thin seam lines and slide numbers;
  tap a slide to zoom into it. *One slide* shows the current slide large with a dimmed peek of its neighbours.
  Drag sideways and the strip follows your finger, then springs to the nearest slide. Number chips 1..N jump to a
  slide, and pressing and holding still compares with the original photo. Switching modes glides (about half a
  second) and never replays the intro. The seam lines and numbers exist only in the preview: no saved file has them.
- **Seamless templates.** *Shoreline* (3, 4 or 5 slides), *Frames* (photo, paper or blur backdrop), *Grid run*
  (a grid slide plus a wide photo and headline, in three arrangements) and *Cut-outs* (2 or 3 slides) are designed
  to cross the seams on purpose: one photo runs over several slides and smaller prints straddle the joins. A layout
  can set its own slide count (`pages` on a layout), so Shoreline changes from 3 to 5 slides in the Layout tab.
  Text never sits on a seam; photos may.
- **Tap + to add a photo.** Until you add a photo, sample photos show so the template looks finished. After the
  first photo, empty spots turn into grey boxes with a **+**. Tap a **+** to add a photo in that exact spot, or tap
  any photo on the preview to replace it (stories, carousels, grids and puzzles all work this way; in the whole
  strip a tap on a photo zooms in, a tap on a **+** adds). The header counts "2 of 5 photos". The grey boxes are
  drawn by `cover()` only while the editor asks for them, so a saved file never has one: empty spots are saved as a soft blur of your nearest photo (never a sample), and the Save sheet says "2 spots are still empty" with an **Add photos** link.
- **Swipe video.** The Save sheet for a carousel has two tick boxes, both on by default: **Slides** (2160×2700 JPGs)
  and **Swipe video** (1080×1920, MP4 where the browser can record it, file `postique-<name>-swipe.mp4`). The video
  shows the carousel at 4:5 inside a plain feed-post mock (a generic handle line, slide dots, no app branding) on
  paper or on the blurred first photo. The first slide plays its intro, then the carousel pans slide by slide
  (about 0.6 s pan, 1.2 s hold) and rests on the last slide. The button reads "Make N files".

## Text styles (Hindi and English)

The **Text** tab has a few taps that make words look designed in both scripts. Nothing is free-form:
every choice is one of a small set.

- **Type style.** Eight styles on top of *Original* (today's fonts, unchanged). Each one pairs a Latin
  face with a matching Devanagari face, so English, Hindi and Hinglish all look right:

  | Style | Latin | Devanagari |
  | --- | --- | --- |
  | Poster | Anton | Khand |
  | Editorial | Instrument Serif | Tiro Devanagari Hindi |
  | Handwritten | Caveat | Kalam |
  | Rounded | Baloo 2 | Baloo 2 |
  | Classic | Playfair Display (italic) | Yatra One |
  | Clean | Inter Tight | Mukta |
  | Tech | Unbounded | Rajdhani |
  | Typewriter | Space Mono | Martel |

  Small tags and labels keep Space Mono for Latin and take the style's Devanagari face for Hindi.
  A style's fonts are fetched from Google Fonts only when it is picked (a spinner shows on its chip),
  and saving waits for them. All of these are free under the SIL Open Font Licence
  (Anton, Khand, Instrument Serif, Tiro Devanagari Hindi, Caveat, Kalam, Baloo 2, Playfair Display, Yatra One,
  Inter Tight, Mukta, Unbounded, Rajdhani, Space Mono, Martel). Offline, a style that was not loaded
  yet cannot be picked and the template keeps its own fonts.
- **Effect:** None (the template's look), Outline, Shadow, Glow, or Label (a rounded box in the accent colour).
- **Text colour:** Auto, White, Black or Accent. Auto keeps the template's colour, and switches to white or
  near-black (with a soft shadow if the picture is busy) only when the text would be hard to read on your
  photo. It reads a small brightness grid of each photo, never the live canvas.
- **Animation (video):** Original (the template's own intro), Typewriter, Rise, Pop, Fade, Slide. Pictures
  always show the finished text.
- Hindi is never pulled apart: letters that join stay together in letter-spacing, per-letter animations
  (those animate whole words in Hindi) and typewriter (by letter cluster). Hindi lines get 1.25× line height.

How it works: templates ask `f(weight, size, ROLE)` for fonts and the current type style decides which face
answers for that role. Headlines are drawn with `paintText()` in `src/engine/text.ts`, which applies colour,
effect and animation in design units, so they scale to every export size.

## Smart crop, soft-photo hints, safe zones

- **Smart crop.** When a photo is added, the app looks for faces on a small copy of it, on your device. The photo
  shows at once; a moment later its crop eases (about a quarter of a second) to keep the faces in frame. A face
  never gets cut off by a wide or short spot (Bento cells, Mosaic, Side by side in rows, Shoreline and Polaroid
  prints, ...). With several faces it keeps all of them when it can, otherwise the biggest one, always with
  headroom above. A photo with no face is drawn exactly as before, with each template's own placement, so
  landscapes and objects do not move.
  - Where the faces come from, in this order: the browser's own `FaceDetector` where it exists (Chrome on
    Android); otherwise the busiest part of the picture (a cheap guess that only nudges a photo sideways); and
    on top of that MediaPipe BlazeFace short-range in a Web Worker (Apache-2.0; files in `public/vendor/mediapipe`,
    see the `README.txt` there). The MediaPipe runtime is a download of about **2 MB** (jsDelivr serves the 9.5 MB wasm
    compressed), so it is fetched only when all of these hold: the browser has no `FaceDetector`; the connection is
    not on Data Saver and not `slow-2g`, `2g` or `3g` (an unknown connection counts as fine); and a portrait or
    square photo sits in a spot that crops away more than 15% of its height (landscapes in wide cells never need
    it). It starts when the browser is idle (at the latest after 1.5 s), after the photo and preview are on screen,
    and the crop then eases to the faces. Otherwise the busiest-part guess stays. The main bundle does not change.
    Photos never leave the device. The smaller `nosimd` wasm is bigger (2.6 MB compressed), and the older
    `@mediapipe/face_detection` runtime (1.2 MB) needs a page, not a worker, so neither is used.
  - Only a confident face steers the crop (the best box must score 0.8 and the others 0.7): a face-shaped rock
    on a landscape must not move it.
  - **Photos tab, Crop: Auto / Top / Centre / Bottom** on each photo you picked. Auto follows the faces; the
    others pin which part of a tall photo shows. It is kept in the draft and used by saved files, which re-read
    the original photo and use the same crop as the preview.
  - The crop is worked out from the photo and the spot alone (`src/engine/crop.ts`), so it moves smoothly
    during a push-in zoom and is the same in every saved size.
- **"May look soft" hint.** Each photo you pick is checked for three things: how much it is enlarged in its spot in
  the biggest file saved (pixels across in the 4K story, 2160-wide slide or 2160-wide tile ÷ pixels across in your
  original, so it changes when the layout changes), how sharp it is (variance of the Laplacian on a 512 px grey
  copy), and, for JPEG, how visible its 8×8 compression blocks are. A soft photo gets an amber **!** on its
  thumbnail and, while the Photos tab is open, on its spot in the preview; tap it for a short note that says
  WhatsApp shrinks photos and to pick the original from the Gallery. The Save sheet adds "1 photo may look soft"
  and never blocks saving. Thresholds (`src/engine/quality.ts`): enlarged more than **2.4×** is flagged; between
  **1.6×** and 2.4× only if the photo is also soft (Laplacian variance under 40) or blocky (block score over
  1.2); a photo that is very soft (under 20) is flagged once it is enlarged at all. Stories are posted at 1080 px,
  so 2× means exactly as many pixels as the screen shows. A 4000×3000 phone photo is never flagged, a 1600×1200
  WhatsApp copy (JPEG 70) in a full-frame 4K story is, and a crisp 1080×2340 screenshot full-frame sits
  just under the line (2.1×) and is left alone until it is also soft or blocky.
- **Safe zones (stories).** A small **Safe zones** button under a story preview shows translucent bands where the
  apps put their own buttons: top 13% and bottom 13% for **Story**, top 10% and bottom 12% for **Status**, and top 12%,
  bottom 22% plus a right-edge strip for **Reels** (and Shorts). Plain shapes and labels, no logos. Any text the person can
  edit, and any headline, that falls in a band gets a faint outline and a hint line. It is a preview only: nothing is saved
  in the file.
  - **Where the numbers come from.** About 250 px at the top and at the bottom of 1080×1920 (13%), per common guidance for
    organic Stories (Canva's Story guide and most others). Meta's ads guidance is stricter (14% and 20%): ads need more, so a
    story that is clear of these bands is fine as a post but not as an ad. Reels is video-first; its bands are an overlay and a
    lint, not a target the templates are laid out for.
  - **Story templates keep their editable text clear of the Story and Status bands** (the Status bands lie inside the Story
    ones), at the default text and with long English and long Hindi, in all nine type styles. Each template moved only what it
    had to: text nudged, a title a little smaller, a footer moved up, the photo area a few percent smaller where a title or a
    footer needed the room. Chrome Y2K, Flash cut, Glitch and Boarding pass needed nothing. Text sits between `SAFE_TOP` and
    `SAFE_BOTTOM` (`src/engine/types.ts`: 86 and 554 of 640, a little inside the bands for the box a line really takes);
    photos, backgrounds, frames and shapes still run under the bands. Two cases are listed, not fixed: a very long handwritten
    line in Photo booth and a very long sticker text in Photo dump cannot shrink enough to clear a band without a redesign.
    Small fixed labels that are not text the person types (a film's "ISO 400 · 36 EXP" edge print, Glitch's REC and timecode,
    "LISTENING NOW", the Cover barcode and "THE ISSUE", the "MEMORIES" stamp, "NO. 014", Moodboard's colour codes and
    "saving this feeling", Year recap's "THANK YOU, <year> / → NEXT", Flash cut's "05 / 05", Side by side's "N° 01") may still
    sit in a band.
  - **How templates do it.** Titles are anchored by the box their text really takes (`reachUp` and `reachDown` in
    `src/engine/text.ts`: Hindi stands taller than Latin), not by a baseline, so English and Hindi both clear the band. A
    type style that scales its fonts is allowed for by reading the size the canvas really uses (`fontPx`).
  - **How the check works.** `lintText` in `src/engine/safezones.ts` is a dry run of the template at the moment stills
    are taken: pictures are skipped and every piece of text writes down its box. That is `paintText` and `paintUnits`
    (headlines), `spaced` (letter-spaced lines) and plain `fillText`, which also catches `textBlock`, captions and
    small labels (`src/engine/textlog.ts`). Text that is part of a field's value counts as editable, however the
    template cut it up (upper-cased, wrapped, cut with an ellipsis, split at "/").
- **Safe-zone test.** `qa/` holds a small test that needs Playwright with Chromium (it is not a dependency of the app):
  `npm run dev`, then `node qa/safezones.mjs`. It draws every story template, in every layout, with the default text,
  a long English line and a long Hindi line in every field, in all nine type styles, at 3.2 s, half way and at the end
  of the video, and fails if any editable text sits in a Story or Status band, apart from the two known long-text cases. `LIST=1` also
  prints the Reels hits and the fixed labels that remain. `qa/shots.mjs` saves PNGs (with the bands drawn, if asked), `qa/same.mjs` compares two
  builds pixel by pixel (carousels, grids and puzzles must not change), and `qa/exports.mjs` makes the 4K image and
  the MP4 through the app's own export code.
- **Whole strip** now shrinks to a low box once the strip has settled, so a phone keeps its screen space; it grows
  back before the strip moves, so nothing resizes during the glide.

## Sample photos

Until a person adds their own photos, every slot shows a **sample photo** so a template looks finished. These are
real photographs, not drawings. They are for the preview only.

- **Never saved.** A sample never reaches a saved file. With no photo of your own, **Next** still opens the Save sheet but it
  says "Add your photos first" (पहले अपनी फ़ोटो जोड़ें) with an **Add photos** button, and makes nothing. With some photos
  and some empty spots, each empty spot is filled in the file with a heavily blurred, slightly darker copy of the nearest photo
  you added (on light, paper designs, with a soft wash of the accent colour instead). The note "N spots are still empty"
  stays. This holds for story images and videos, carousel slides and the swipe video, and puzzle tiles.
- **Visible as samples.** A small **Sample photos** chip sits on top of the preview while samples show. After the first photo you add,
  empty spots turn into the grey **+** boxes as before.
- **Licence.** Every photo is from Unsplash under the standard [Unsplash License](https://unsplash.com/license). No
  Unsplash+ (premium) image is used. `public/samples/CREDITS.md` lists every file with its source URL, photographer,
  licence and the date it was fetched; the app has a **Photo credits** link in the Home footer. No clear faces of real people (backs, hands, feet,
  silhouettes, turned-away or tiny figures only) and no visible brand logos.
- **Budget (metered phones).** WebP, with a JPEG only if a browser cannot decode the WebP. Two sizes: **thumb** (long side about 480 px,
  aim 13 to 20 KB) for Home cards, and **full** (long side up to 1440 px, aim 110 KB) for the editor preview. All the thumbs
  together are about 570 KB. Home loads thumbs only for cards near the screen (IntersectionObserver). The editor loads at most
  300 KB of full images for a template: the big slots get the full image, small slots (a 9-photo grid) use the thumb. Photos are
  shared between templates where the meaning fits, so a cached thumb is reused.
- **No blank slots, no layout shift.** A sample draws its cartoon scene at once (the old drawings in `src/engine/scenes.ts`,
  one per photo as `fallback`), in the photo's own shape, then crossfades to the photo in about 250 ms. Offline, or while loading, the cartoon stays.
- **Repeat visits.** A small service worker (`public/sw.js`, filled in by `vite.config.ts` at build time) caches the app files and the thumbs:
  HTML is network first (a deploy shows at once), built files and sample thumbs are cache first, and each deploy
  gets a new cache name so the old one is deleted. It works under the GitHub Pages path `/Postique/` because it only uses paths relative to where it lives.
- **Crop and text.** Each photo has a hand-set `focus` point, so crops need no face finder, and an 8x8 brightness grid, so automatic text
  colour is right from the first frame. Samples are never face-analysed and never get the soft-photo warning (only photos you pick do).

### Adding or changing a sample photo

See `scripts/samples.md`. In short: add an entry to `scripts/samples.json` (Unsplash page, photographer, licence, focus point, fallback scene),
run `python3 scripts/samples.py` (Python 3 with Pillow, and curl), and use the new id in a template's `samples` array, one id per slot in slot order.
The script writes `public/samples/{thumb,full}`, `public/samples/CREDITS.md`, and the registry `src/engine/samples.data.ts`.

## Run it

You need Node.js 20 or newer (https://nodejs.org).

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in Chrome or Safari.

## Try it on your phone

`npm run dev` also prints a **Network** address, for example `http://192.168.1.5:5173`.
Open it on a phone connected to the same Wi-Fi.

- On the phone, the **Share** button opens the share sheet (WhatsApp, Instagram and
  so on) only over HTTPS or on localhost. Over the plain network address it
  downloads the file instead; open it from your gallery or downloads and post it from there.
- To test real sharing on the phone, run `npx localtunnel --port 5173` (or ngrok)
  and open the https link it gives you.

## What works

- **40 templates**, each animated, mostly for personal posts:
  - **Personal stories (9:16):** Photo booth, Day in my life, Bestie, Polaroid line,
    Flash cut, Now playing, Cover story, Photo dump, Film strip, Moodboard,
    Glitch, Countdown, Chrome Y2K, Boarding pass, Year recap, Birthday,
    Gallery frame, Then / Now.
  - **Carousels (4:5 swipe posts):** Seamless dump (photos run across both
    slides), Shoreline, Frames, Grid run, Cut-outs (the four seamless ones have
    layouts), Scrapbook, Magazine, Month in photos, Panorama, Weekend journal,
    Film roll.
  - **For shops:** New drop, Shop carousel.
- **How to use:** every template shows what it's best for on its card, and a short
  step-by-step guide in the editor. The guide opens the first time you use a
  template; tap "How to use" to see it again.
- Categories: Trending, Carousels, Flashy, Friends, Travel, Birthday, For shops, Recap.
- Sample photos until you add your own, so every template looks finished (never saved in a file).
- Photos: choose all at once, tap one to replace it, ⇄ to change the order.
- Filters: 8 looks. Tap the chosen one again to set its strength. Press and hold
  the preview to see the photo without the filter.
- Carousels: drag the preview, or tap the number chips, to move between slides; switch to Whole strip to see them all.
- Text: change only the words; the design stays the same.
- Colour: 4 colours for each template that suit it.
- Save:
  - Stories: **Video** (1080×1920, 6–8 sec) or **Image** (4K, 2160×3840 JPG).
  - Carousels: one 2160×2700 JPG per slide and, if you like, a swipe video, shared together.
  - Optional "Made with Postique" mark.
- English, or Hindi (हिं button at the top right). Your choice is remembered.

## Sharpness

- Every preview is drawn at the screen's real pixel density (up to 3×), so it
  stays crisp on phones and high-resolution monitors.
- Your original photo files are kept. The editor works on a 2048 px copy for
  speed, and each export re-reads the original: up to 4096 px per photo for
  images and 2560 px for video (a little less when a template uses many
  photos, so phones don't run out of memory).
- Photos are shrunk in halving steps with high-quality smoothing, so fine
  detail and text don't turn jagged.
- JPGs are saved at 97%.
- Film grain is subtle, so pictures look clean rather than hazy.
- A photo that is too small for its spot (a WhatsApp copy, say) gets an amber hint instead of a surprise.

## Motion

Everything moves with eased curves; nothing jumps or loads in a straight line.

- Opening a template: the card grows into the editor (View Transitions, in
  Chrome, Edge and Safari 18+; other browsers get a simple fade).
- A shimmer holds the place of every preview until fonts and the first frame
  are ready, then it fades in.
- Changing a filter, colour or photo crossfades the preview.
- Tabs, language switch, slide chips and toggles slide with a spring; the carousel strip pans and zooms on the same spring.
- The save sheet springs up and slides away; progress bars glide to their value.
- On Android, taps give a light vibration.
- People who turn on "reduce motion" on their device get almost no animation.

## Put it online with GitHub Pages

The project already includes `.github/workflows/pages.yml`, which builds and
publishes the site every time you push to `main`.

1. Create a new repository on GitHub, for example `postique`.
   - Free GitHub accounts can only use Pages on a **public** repository. A private
     repository needs GitHub Pro, Team or Enterprise.
2. In this folder, run:
   ```bash
   git init -b main
   git add .
   git commit -m "Postique MVP"
   git remote add origin https://github.com/<your-username>/postique.git
   git push -u origin main
   ```
3. On GitHub, open the repository's **Settings → Pages**. Under **Build and
   deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab. When the "Deploy to GitHub Pages" run turns green
   (about a minute), the site is live at
   `https://<your-username>.github.io/postique/`.
   If the first run failed because Pages was not switched on yet, click
   **Re-run all jobs**.

Every later push to `main` updates the site automatically.

The site uses HTTPS, so on a phone the **Share** button opens WhatsApp, Instagram
and the other apps directly.

## Things to know

- **Video format.** Chrome 126+ and Safari make MP4, which WhatsApp and Instagram
  accept. Firefox only makes WebM; the app warns you when that happens.
- Making a video takes as long as the video itself (about 7 seconds). Keep the tab open.
- Fonts load from Google Fonts, so the first load needs internet.
- Nothing is uploaded anywhere. Photos stay in the browser. (The face finder's runtime, about 2 MB, is downloaded from
  jsDelivr only when a photo needs it and the connection is fast and not on Data Saver; otherwise, or offline, the app uses the simpler guess.)

## Where things are

| Path | What it does |
| --- | --- |
| `src/templates/*.ts` | One file per template. Each draws one frame at time `t` on a 360×640 grid (stories) or 360 × slides by 450 (carousels). |
| `src/engine/layout.ts` | Grid layouts: cells, spacing and corners, background, picking a layout for the photos, and the glide between layouts. |
| `src/engine/typestyle.ts` | Type styles: which font answers for each role, loading a style's fonts on demand. |
| `src/engine/text.ts` | Hindi-safe text helpers, and `paintText()`: headline colour, effect and animation. |
| `src/engine/luma.ts` | The brightness grid behind Auto text colour, and where `cover()` drew each photo slot (used to tell which spot a tap landed on). |
| `src/engine/strip.ts` | Strip-view preview chrome: seam lines, slide numbers, dimming. Never saved. |
| `src/engine/placeholder.ts` | The grey "+" empty spots shown in the editor preview. Never saved. |
| `src/engine/profile.ts` | The profile-page preview of a puzzle. |
| `src/engine/photo.ts` | Loads photos (upright, even from phones) and applies filters. |
| `src/engine/crop.ts` | Smart crop: where `cover()` puts a photo (faces, the person's Top / Centre / Bottom pick, easing). |
| `src/engine/focus.ts` | Finds faces: browser `FaceDetector`, else a MediaPipe worker, else the busiest part of the picture. |
| `src/engine/quality.ts` | Sharpness, JPEG block score (measured in a worker) and the "may look soft" thresholds. |
| `src/engine/probe.ts`, `softphotos.ts` | A dry run of a template that learns how much each photo is enlarged in its spot. |
| `src/engine/marks.ts` | The amber dots on the preview. Never saved. |
| `src/engine/safezones.ts`, `textlog.ts` | Safe-zone bands per app, and the text check (every `paintText`, `spaced` and `fillText`). Preview only. |
| `qa/` | The safe-zone test, a PNG maker, a pixel diff between two builds and an export check. Playwright scripts, not part of the app. |
| `src/engine/scenes.ts` | Cartoon scenes drawn in code: the fallback while a sample photo loads, and offline. |
| `src/engine/samples.ts`, `samples.data.ts`, `neutral.ts` | Sample photos: registry, tiered lazy loader with cartoon fallback and crossfade; the blurred stand-in for empty spots in saved files. |
| `public/sw.js` | Service worker: app files and sample thumbs cached, HTML network first. |
| `src/engine/export.ts` | Image and video export, the carousel swipe video, sharing and download. |
| `src/ui/` | Home, Editor and the Save sheet. `motion.ts` holds the transition helpers. |
| `src/i18n.ts` | English and Hindi text. |

To add a template, copy one file in `src/templates/`, change it, and add it to
`src/templates/index.ts`.
