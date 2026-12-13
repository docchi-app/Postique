# Postique

Ready-made Reels, Stories and Status.

Pick a template, add your photos, choose a filter, change the words, and save a
video or image for Reels, Shorts and WhatsApp Status. There is no editing: every
template is a finished design.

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

- 8 templates: Cover story, Photo dump, Boarding pass, Year recap, New drop,
  Birthday, Gallery frame, Then / Now. Each one animates.
- Sample pictures until you add your own, so every template looks finished.
- Photos: choose all at once, tap one to replace it, ⇄ to change the order.
- Filters: 8 looks. Tap the chosen one again to set its strength. Press and hold
  the preview to see the photo without the filter.
- Text: change only the words; the design stays the same.
- Colour: 4 colours for each template that suit it.
- Save: **Video** (1080×1920, 6–8 sec) or **Image** (1080×1920 JPG), with an optional
  "Made with Postique" mark.
- English, or Hindi (हिं button at the top right). Your choice is remembered.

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
| `src/templates/*.ts` | One file per template. Each draws one frame at time `t` on a 360×640 grid. |
| `src/engine/photo.ts` | Loads photos (upright, even from phones) and applies filters. |
| `src/engine/scenes.ts` | The sample pictures, drawn in code. |
| `src/engine/export.ts` | Image and video export, sharing and download. |
| `src/ui/` | Home, Editor and the Save sheet. |
| `src/i18n.ts` | English and Hindi text. |

To add a template, copy one file in `src/templates/`, change it, and add it to
`src/templates/index.ts`.
