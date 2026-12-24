# Licences of the new stock photos in the carousel proofs (2026-12-24)

**Result: 24 new photos, all 24 licences confirmed on the photo's own page. No credit line is missing, and no page showed a paid, "Unsplash+" or editorial-only mark on the photo. 12 photos need an "Edited by us" note added or completed.**

Compared with `origin/main`: proof-a `ff14b04`, proof-b `6355068`, proof-c `ec3bfdc`, proof-d `9a3d6aa`, proof-f `0f6fe67`, design-fog `0795806`. Proof F adds no file under `public/samples`, so it has no rows. The six `dume-`/`shore-` photos are the same files on five branches.

## How it was checked

- Each of the 24 source pages, `unsplash.com/license` and `pexels.com/license` were opened with a page-fetch tool, which returns a model's reading of the page text. Quotes below are what it returned; it was not a person in a browser.
- Unsplash photo pages say "Free to use under the Unsplash License". The licence allows to "download, copy, modify", commercial use, no permission or credit needed. Its limits: no selling photos without significant modification, no compiling them into a competing service.
- Pexels photo pages show only "Free", linking to the licence page. The licence page says photos are free, attribution is not required, and "You can modify the photos". Its limits: identifiable people not shown in a bad light; no implied endorsement; no selling unaltered copies; no redistributing on stock or wallpaper sites; no use in a trade mark. Keep the first two in mind where a design puts words or prices beside a face.
- The photographer on each page matches `CREDITS.md`.
- Edits: our full-size JPEG was matched against the source picture for 23 photos, then looked at side by side (for `night-she-stands` the automatic match missed, so its crop was judged by eye only). `friends-mural` was not compared (the download link answered 401, not worked around); that it is cropped comes from the lead's brief and the proof C handoff.

## Photos

| Photo | Branch | Source (photographer) | Licence in CREDITS.md | Read on the page | Edited note | Verdict |
|---|---|---|---|---|---|---|
| `dume-cliffs` | a, b, c, d, fog | [Andre Frueh](https://unsplash.com/photos/1pkXE0wcIAA) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `shore-hands` | a, b, c, d, fog | [Katrina Berban](https://unsplash.com/photos/man-in-blue-long-sleeve-shirt-and-brown-shorts-walking-on-beach-shore-during-daytime-yneAy8qJl7w) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `shore-hug` | a, b, c, d, fog | [Omar Lopez](https://unsplash.com/photos/woman-hugging-other-woman-while-smiling-at-beach-0-uzdU3gUYw) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `shore-blanket` | a, b, c, d, fog | [Omar Lopez](https://unsplash.com/photos/man-in-black-jacket-sitting-beside-man-in-orange-jacket-0xpe1lKjYXw) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `shore-walk` | a, b, c, d, fog | [Andre Frueh](https://unsplash.com/photos/two-people-walking-on-a-beach-next-to-the-ocean-FUgXzcrdFCY) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `shore-picnic` | a, b, c, d, fog | [Roberto Nickson](https://unsplash.com/photos/two-person-sitting-on-blue-mat-beside-beach-roLsntkQbis) | Unsplash License | "Free to use under the Unsplash License" | none needed (not cropped) | OK |
| `night-she-stands` | b | [Askar Abayev](https://www.pexels.com/photo/a-woman-in-gray-zip-up-jacket-standing-in-front-of-people-sitting-at-table-holding-glass-of-wine-5638817/) | Pexels License | label "Free" (Pexels License) | background painted; no crop note | Fix: add crop |
| `night-pasta` | b | [Askar Abayev](https://www.pexels.com/photo/boy-having-pasta-during-family-dinner-5638838/) | Pexels License | label "Free" (Pexels License) | garden added; no crop note | Fix: add crop |
| `night-girl-gran` | b | [Askar Abayev](https://www.pexels.com/photo/loving-family-chatting-during-dinner-in-garden-5638828/) | Pexels License | label "Free" (Pexels License) | **none**, but cropped | **Fix: note missing** |
| `night-pour` | b | [Askar Abayev](https://www.pexels.com/photo/cheerful-family-having-party-in-backyard-5638676/) | Pexels License | label "Free" (Pexels License) | **none**, but cropped | **Fix: note missing** |
| `night-mum-boy` | b | [Askar Abayev](https://www.pexels.com/photo/5638812/) | Pexels License | label "Free" (Pexels License) | painted, garden added; no crop note | Fix: add crop |
| `night-dad-stands` | b | [Askar Abayev](https://www.pexels.com/photo/5638818/) | Pexels License | label "Free" (Pexels License) | painted, darkened, garden added; no crop note | Fix: add crop |
| `night-hug` | b | [Askar Abayev](https://www.pexels.com/photo/5638842/) | Pexels License | label "Free" (Pexels License) | garden added; no crop note | Fix: add crop |
| `night-sparks` | b | [Askar Abayev](https://www.pexels.com/photo/5638840/) | Pexels License | label "Free" (Pexels License) | painted, garden added; no crop note | Fix: add crop |
| `night-fire` | b | [Askar Abayev](https://www.pexels.com/photo/5638829/) | Pexels License | label "Free" (Pexels License) | garden added; no crop note | Fix: add crop |
| `night-clink` | b | [Askar Abayev](https://www.pexels.com/photo/5638820/) | Pexels License | label "Free" (Pexels License) | **none**, but cropped | **Fix: note missing** |
| `friends-mural` | c | [Christian Agbede](https://unsplash.com/photos/four-friends-laughing-together-in-front-of-mural-Oohrji8xGKI) | Unsplash License | "Free to use under the Unsplash License" | **none**, but cropped | **Fix: note missing** |
| `rain-her-window` | fog | [Ron Lach](https://www.pexels.com/photo/woman-looking-through-window-at-home-9870242/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-mug-hands` | fog | [Emel karkın](https://www.pexels.com/photo/a-person-wearing-a-knitted-sweater-while-holding-a-mug-by-the-window-7993284/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-two-rug` | fog | [Pavel Danilyuk](https://www.pexels.com/photo/snow-man-holiday-couple-6549824/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-her-laugh` | fog | [Mizuno K](https://www.pexels.com/photo/portrait-of-smiling-woman-13740384/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-two-laugh` | fog | [Pavel Danilyuk](https://www.pexels.com/photo/a-happy-couple-sitting-close-together-on-the-floor-6549803/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-two-floor` | fog | [Pavel Danilyuk](https://www.pexels.com/photo/a-happy-couple-sitting-close-together-on-the-floor-6549802/) | Pexels License | label "Free" (Pexels License) | none needed (not cropped) | OK |
| `rain-two-hug` | fog | [Pavel Danilyuk](https://www.pexels.com/photo/a-couple-embracing-each-other-while-sitting-on-the-floor-6549793/) | Pexels License | label "Free" (Pexels License) | **none**, but cropped (about 10% off the width) | **Fix: note missing** |

## Lines to add or correct

`public/samples/CREDITS.md`, below the table. No table row needs a change. Nothing was changed on the proof branches.

**feat/proof-b**: replace the paragraph that starts "Edited by us, background only:" with:

```
Edited by us: all ten `night-` photos are cropped. Background edits: `night-she-stands` (the photo's own bulbs and cord painted out, and the large flare beside her), `night-dad-stands` (the same, sky darkened), `night-mum-boy` and `night-sparks` (a bulb painted out). Dark garden added above `night-dad-stands`, `night-mum-boy`, `night-pasta`, `night-hug`, `night-sparks` and `night-fire`. Nothing is painted on the people.
```

The painting and the added garden are as that paragraph already states them; this check confirms the crops and that the backgrounds differ from the source, not each retouch.

**feat/proof-b**: the header names only Unsplash and Pixabay, though ten rows are Pexels. Replace its first paragraph (the three lines from "Sample photos are from" to "no permission or credit needed.") with the design-fog wording:

```
Sample photos are from [Unsplash](https://unsplash.com) under the standard [Unsplash License](https://unsplash.com/license),
or from [Pixabay](https://pixabay.com) under the [Pixabay Content License](https://pixabay.com/service/license-summary/),
or from [Pexels](https://www.pexels.com) under the [Pexels License](https://www.pexels.com/license/): each row names its own.
All are free to use, including commercially, with no permission or credit needed.
```

**feat/proof-c**: add after the table:

```
Edited by us: `friends-mural` is cropped.
```

**feat/design-fog**: add after the table:

```
Edited by us: `rain-two-hug` is cropped.
```

**feat/proof-a, feat/proof-d**: nothing to change.

When the branches are merged, keep one copy of the six `dume-`/`shore-` rows.
