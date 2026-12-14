# Architecture (short; the full file map is the "Where things are" table in the app README)

- `src/templates/*.ts`: one file per template; draws a frame at time `t`. Registry: `src/templates/index.ts`. 40 templates.
- Design units: story 360×640; carousel slide 360×450 (strip = 360·N × 450); puzzle tile 270×360.
- Export (`src/engine/export.ts`): story image 2160×3840 JPG 97%; story video 1080×1920 MP4 (WebM on Firefox), 6–8 s,
  real-time MediaRecorder; carousel slides 2160×2700 + optional swipe video; puzzle tiles 2160×2880.
- Photos (`photo.ts`, `resize.ts`): original File kept; editor uses 2048 px copy; export re-reads original
  (≤4096 px image, ≤2560 px video, less with many photos); halving-step downscale (`fitted()`) to avoid aliasing.
- Layouts (`layout.ts`): cells/gaps/corners/background per layout, `pages` for multi-slide, glide between layouts.
- Text (`text.ts` `paintText()`, `typestyle.ts`): Hindi-safe shaping, 8 type styles + Original, colour/effect/animation, contrast halo.
- Smart crop (`crop.ts`, `focus.ts`): native FaceDetector → MediaPipe BlazeFace worker (lazy, ~2.1 MB brotli from jsDelivr,
  only if not saveData, not 2g/3g, a portrait photo needs cropping; waits for idle) → saliency fallback.
- Quality hint (`quality.ts`, `probe.ts`, `softphotos.ts`, `marks.ts`): amber dot if scale >2.4, or 1.6–2.4 with Laplacian <40 or blocky >1.2.
- Safe zones (`safezones.ts`, `textlog.ts`): Story 13%/13%, Status 10%/12%, Reels 12%/22% + right strip (overlay only).
  Constants SAFE_TOP=86, SAFE_BOTTOM=554 (design units). Preview-only overlay.
- Preview-only, never exported: strip chrome (`strip.ts`), placeholders (`placeholder.ts`), marks, safe-zone overlay, sample photos.
- Samples (`samples.ts`, `samples.data.ts`, `neutral.ts`, `scenes.ts`): 48 Unsplash-License photos in `public/samples` (WebP+JPEG, ~11 MB);
  cartoon fallback offline; with 0 user photos the Save sheet says "Add your photos first"; empty slots export as a blur of the user's photos.
  Build: `scripts/samples.py` + `scripts/samples.json`. Credits: `public/samples/CREDITS.md`, "Photo credits" in Home footer.
- Service worker `public/sw.js`: app files + sample thumbs cached, HTML network-first.
- UI: `src/ui/` (Home, Editor, Save sheet, `motion.ts`), `src/i18n.ts` (English/Hindi, remembered), `src/styles.css` (tokens).
- Deploy: `.github/workflows/pages.yml` on push to main. Vite copies only `public/` into dist.

## Hot spots (don't run two builders here at once)
`export.ts`, `render.ts`, `draw.ts`, `layout.ts`, `text.ts`, `templates/index.ts`, `ui/Editor.tsx`, `ui/ExportSheet.tsx`, `sw.js`.
