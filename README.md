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

- **27 templates**, each animated, mostly for personal posts:
  - **Personal stories (9:16):** Photo booth, Day in my life, Bestie, Polaroid line,
    Flash cut, Now playing, Cover story, Photo dump, Film strip, Moodboard,
    Glitch, Countdown, Chrome Y2K, Boarding pass, Year recap, Birthday,
    Gallery frame, Then / Now.
  - **Carousels (4:5 swipe posts):** Seamless dump (photos run across both
    slides), Scrapbook, Magazine, Month in photos, Panorama, Weekend journal,
    Film roll.
  - **For shops:** New drop, Shop carousel.
- **How to use:** every template shows what it's best for on its card, and a short
  step-by-step guide in the editor. The guide opens the first time you use a
  template; tap "How to use" to see it again.
- Categories: Trending, Carousels, Flashy, Friends, Travel, Birthday, For shops, Recap.
- Sample pictures until you add your own, so every template looks finished.
- Photos: choose all at once, tap one to replace it, ⇄ to change the order.
- Filters: 8 looks. Tap the chosen one again to set its strength. Press and hold
  the preview to see the photo without the filter.
- Carousels: swipe the preview, or use the dots, to see every slide.
- Text: change only the words; the design stays the same.
- Colour: 4 colours for each template that suit it.
- Save:
  - Stories: **Video** (1080×1920, 6–8 sec) or **Image** (4K, 2160×3840 JPG).
  - Carousels: one 2160×2700 JPG per slide, shared together.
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
- Sample pictures are redrawn at full export size, and JPGs are saved at 97%.
- Film grain is subtle, so pictures look clean rather than hazy.

## Motion

Everything moves with eased curves; nothing jumps or loads in a straight line.

- Opening a template: the card grows into the editor (View Transitions, in
  Chrome, Edge and Safari 18+; other browsers get a simple fade).
- A shimmer holds the place of every preview until fonts and the first frame
  are ready, then it fades in.
- Changing a filter, colour or photo crossfades the preview.
- Tabs, language switch, slide dots and toggles slide with a spring.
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
- Nothing is uploaded anywhere. Photos stay in the browser.

## Where things are

| Path | What it does |
| --- | --- |
| `src/templates/*.ts` | One file per template. Each draws one frame at time `t` on a 360×640 grid (stories) or 360 × slides by 450 (carousels). |
| `src/engine/layout.ts` | Grid layouts: cells, spacing and corners, background, picking a layout for the photos, and the glide between layouts. |
| `src/engine/typestyle.ts` | Type styles: which font answers for each role, loading a style's fonts on demand. |
| `src/engine/text.ts` | Hindi-safe text helpers, and `paintText()`: headline colour, effect and animation. |
| `src/engine/luma.ts` | The brightness grid behind Auto text colour. |
| `src/engine/profile.ts` | The profile-page preview of a puzzle. |
| `src/engine/photo.ts` | Loads photos (upright, even from phones) and applies filters. |
| `src/engine/scenes.ts` | The sample pictures, drawn in code. |
| `src/engine/export.ts` | Image and video export, sharing and download. |
| `src/ui/` | Home, Editor and the Save sheet. `motion.ts` holds the transition helpers. |
| `src/i18n.ts` | English and Hindi text. |

To add a template, copy one file in `src/templates/`, change it, and add it to
`src/templates/index.ts`.
