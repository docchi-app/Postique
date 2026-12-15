# Wave 1 mockups: six templates and the Personal | Creator Home (for the owner's OK)
Branch `design/wave1`. The draw code is real and lives in `src/templates/wave1/`. These templates are not in `TEMPLATES`, so Home is unchanged.
Shared rules come from `kit.ts`, copied from the approved wave-0 kit and extended. Merge the two kits once feat/wave0 lands.
To regenerate, start the dev server, then run `node qa/wave1.mjs docs/team/mockups/wave1` for the templates and `node qa/wave1-hifi.mjs docs/team/mockups/wave1/home` for Home and the post previews.

Files per template:
- `<name>-N.jpg`: each slide at 1080 × 1350, with English defaults and sample photos (no identifiable faces).
- `<name>-sheet-en|hinglish|hindi|bad.jpg`: all slides with that copy, or with 3 bad photos (dark and noisy, a busy market, a 4:1 panorama) in every slot.
- `<name>-sheet-looks.jpg`: every colour swatch. For the festive card, each swatch is an occasion, shown in EN and Hinglish.
- `<name>-before-after.jpg`: the new template next to the one it replaces.

`qa/wave1.mjs` checks every draft and prints OK for both checks on all of them:
- **Default copy fits** at its designed size: nothing shrinks.
- **Feed safe zones**: all text, including Hinglish, Hindi, very long text and every swatch, stays inside the slide's 24-unit side margins (clear of seams and the 3:4 profile crop) and at least 16 units from the top and bottom.

`qa/safezones.mjs` covers stories only. All wave-1 drafts are 4:5 feed posts, so the second check above stands in for it.

| Template (file prefix) | Concept and look | Type (2 faces) · scale | Body unit (A / B), for variable slides | Last slide's job |
|---|---|---|---|---|
| **Scrapbook page: 1 slide** (`scrapbook-`) + **3-slide variant** (`scrapbook3-`) | One memory as a journal page: a big hero print, 2 small prints, a ticket stub (place and date), washi tape, one handwritten line. Kraft graph paper with aqua tape and a tomato accent, so it reads differently from the photo dump's dotted moss pages. | Caveat + Inter Tight · 11 / 14 / 22–28 / 44–48 | A: 3 prints + note with arrow · B: 2 prints + stub | 1 slide: "tag who was there" in the corner. 3 slides: "send this to who was there" (a share). |
| **Trip: 5 slides** (`trip-`) | Ticket cover: hero photo in the window, from → to with a plane, the title, who / when / days. Then 3 day slides, then the map: the stops on a dotted route. A dotted route runs along the foot of every slide and across the seams. Aqua + sand, deep teal ink. | Instrument Serif + Inter Tight · 9–11 / 14 / 18 / 28 / 40–44 | A: one big photo · B: two tall photos; each has "DAY 0n" and a caption | "where should we go next?" with a prompt to comment |
| **Besties: 3 slides** (`besties-`) | Cover: a photo-booth strip (4 frames that flash in one after another) next to a stacked statement. Then the group slide: one big print and a line. Then the end: an empty strip with "@" frames. Berry on deep violet with halftone dots and doodles. | Unbounded 900 + Caveat · 10 / 22–26 / 30–32 / 40 | A: one big print + line · B: two prints + line | "tag your 4" (a tag) |
| **Birthday: 4 slides** (`birthday-`) | Cover: the age in huge silver-pink foil numerals, with the photo in a cake-box arch over their lower half. Then 2 memory slides. Then the wish slide: a candle-lit photo under an icing edge. Cake pink and cherry with sprinkles. | Anton + Instrument Serif italic · 12 / 16 / 32 / 44 / 304 numerals | A: one print + line · B: two prints + line | "drop a wish in the comments" |
| **Before / after: 2 photos** (`beforeafter-`) + **3-pair variant** (`beforeafter3-`) | A bold hook, then the 2 photos side by side at the same size (an honest comparison), with opaque BEFORE (chrome) and AFTER (brand colour) chips and an arrow badge between them. Chrome on near-black. The labels can be edited (THEN / NOW, PEHLE / BAAD). | Anton + Inter Tight · 11 / 14 / 16 / 32 / 40 | The pair is the unit: kicker, label, pair, foot | CTA: "DM 'GLOW' to book your date" |
| **Festive card: 1 photo** (`festive-`) + **3-slide variant** (`festive3-`) | Greeting card: one photo in a jharokha (Mughal arch), the date, a bold greeting, one line. Each swatch is an occasion with its own motif: Lohri (fire sparks), Sankranti (kites), Republic Day (saffron, white and green bunting, no flag or emblem), and a rani + marigold toran look that Holi, Eid and others use through copy alone. | Unbounded 900 + Instrument Serif italic · 10 / 20–24 / 32 / 34–36 | Body: two arches + a line | 3 slides: "send this to the family group" (a share) |
| **Home: Personal \| Creator** (`home/`) | The real app (`src/ui/Home.tsx`, real cards, live thumbnails drawn by the real templates) behind a branch-only flag: **`/?mock=home-split` on the dev server**. Lists are in `src/ui/homeSplit.ts`. A segmented control under the top bar shows each side's card count (Personal 18, Creator 9). The badge says slides and the subline says photos, using real counts today ("5 slides", "1 or 3 slides", "Story · 4 photos"); they become ranges such as "3–10 slides" once variable slides ships. Legacy cards whose copy still has sample names or a sample @handle (ticket, cover, birthday, bestie, drop, catalogue) show the D-029 copy ("you / me", no names, empty handle) in the preview only; their template files still need that copy pass. Wave-1 cards carry a "New" chip. Shared templates appear on both sides. Tapping a card opens the real editor with the draft. Screens are at deviceScaleFactor 2 in an Android frame: `home-personal-top`, `home-personal-scrolled`, `home-creator-top`, `home-editor-trip`, and `home-lowend-360` (360 × 800, 3-button nav). `home-split.webm` records switching tabs, scrolling and opening a card. `post-<template>.jpg` shows each wave-1 hero slide as a feed post (generic feed UI, no app logos). The app is dark-only, so there is no light theme. | the app's Geist | – | – |

Shared rules (`kit.ts`):
- Layout sits on an 8-unit grid with 24-unit side margins.
- Every carousel slide has a "01 / 05" counter; a 1-slide post has none.
- No text sits on a photo; chips and stubs are opaque.
- Wrapped lines are balanced.
- Hindi lines get 1.25× leading.
- Handwritten Hindi starts at 80% size, because the Anek fallback is much taller than Caveat.
- Anton's Hindi fallback uses weight 700.
- An @handle starts empty and is hidden when blank (birthday and festive).
- Default copy uses "you / me" and has no sample names.

Variable slides (`features/variable-slides.md`): each body slide is already one function with an A/B look (`day()`, `memory()`, `pair()`, the scrapbook body). Default counts are fixed for now, and Home shows real counts until variable slides ships.
