# Adding or changing a sample photo

Sample photos fill every slot in the previews until a person adds their own. They are **never saved** in a file.
Read the licence rules first; they are not optional.

## Rules

1. **Licence.** Only the standard [Unsplash License](https://unsplash.com/license), the
   [Pixabay Content License](https://pixabay.com/service/license-summary/) (never an AI-generated picture) or, if really needed, Pexels.
   Put the photo's own licence in its `license` field: the credits name it. **Never** an Unsplash+ (premium) image, anything from `plus.unsplash.com`, or anything marked Plus: that licence forbids
   use in templates. Open the photo page and check it says "Free to use under the Unsplash License".
2. **People.** Clear faces are fine, so are side-on and turned-away ones (D-105); no Indian faces in added samples (D-107); people, never animals.
   A caption that names a person ("Riya, unbothered.") must never sit over an identifiable person.
3. **No logos.** Product shots (bottles, packaging, cars, phones) show no brand mark.
4. **Meaning.** Pick a photo that makes the template's default text true ("chai before anything" is a chai).
5. **Indian context** where the subject is Indian, and vary the clichés.

## Steps

1. Find the photo on unsplash.com and open its page. Note the page URL, the photographer, and the
   `images.unsplash.com/photo-…` path from the image address.
2. Add an entry to `scripts/samples.json`:

   ```json
   {
     "id": "kulhad-chai",                       // lowercase, dashes; becomes the file name
     "photoPath": "photo-1633069683078-b180ba2afd89",
     "page": "https://unsplash.com/photos/…",
     "photographer": "Full Name", "handle": "@handle",
     "license": "Unsplash License",
     "fetched": "2026-12-14",
     "fallback": "cafe",                        // cartoon scene shown until the photo loads: portrait beach city mountain cafe product friends food
     "focus": { "x": 0.5, "y": 0.45 },          // the subject centre, 0..1: crops keep it in frame without the face finder
     "alt": "One sentence describing the photo"
   }
   ```
   A photo that is not fetched from Unsplash (Pixabay, or one cropped by hand) is committed under `qa/fixtures/` and named in
   `"src"` (a repo path) in place of `photoPath`. Once its files are made, drop the fixture and the `src` line: the files in
   `public/samples` are then the only copy (to make them again, download the photo from its `page`).
3. Run `python3 scripts/samples.py` (needs Python 3 with Pillow built with WebP, and curl). It leaves photos that already have files alone (`--all` encodes them again), downloads a new photo to
   `scripts/.raw` (not committed), writes
   `public/samples/thumb/<id>.<hash>.webp|jpg` (long side 480, aim ≤ 20 KB) and
   `public/samples/full/<id>.<hash>.webp|jpg` (long side 1440, aim ≤ 110 KB), and regenerates
   `public/samples/CREDITS.md`, `src/engine/samples.data.ts` (the registry, with an 8×8 brightness grid for instant
   text-colour decisions) and `src/engine/credits.data.ts` (names for the in-app Photo credits page). The script prints a
   warning when a file is over its aim.
   The same photo needed with another focus: a second entry with `"files": "<id of the first>"`, placed after it, shares its files.
4. Use the id in a template's `samples` array (slot order; one distinct id per slot inside a template).
5. Check the editor at 390×844 and on a desktop: crop, text readability (every text colour), the Sample chip, offline fallback.

## Budget

- Whole Home page of thumbnails ≤ 600 KB; Home only fetches cards near the screen.
- ≤ 300 KB of full images fetched per template (the editor gives big slots the full image and small slots the thumb).
- Share a photo between templates where the meaning fits: fewer files, and a cached thumb is reused.
