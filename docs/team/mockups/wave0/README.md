# Wave 0 mockups: three hero templates (for owner OK)
Branch `design/wave0`. Real draw code in `src/templates/wave0/` (not in `TEMPLATES`, so Home is unchanged).
Regenerate: dev server up, then `node qa/wave0.mjs docs/team/mockups/wave0`.

Per template: `<name>-N.jpg` = each slide at 1080 × 1350 (English defaults, sample photos);
`<name>-sheet-en|hinglish|hindi|bad.jpg` = all slides with that copy, or with 3 bad photos (dark + noisy, busy market, 4:1 panorama) in the first slots;
`<name>-before-after.jpg` = next to the template it replaces. All default copy fits at its designed size (the script checks).

| Template | Concept and look | Type (2 faces) and scale | Last slide's job |
|---|---|---|---|
| **Year wrapped: 5 slides** (`wrapped-*`) | The year as an album: a printed CD on the cover, then most played (one big number), tracklist (top 3 with months), the vibe (word of the year), outro. Analog "hard copy" in Royalberry (berry + violet) with one Cyber Grime chrome slide. | Anton + Space Mono · 10 / 14 / 32 / 104–152 | "your 2026 in one word?" (a comment) |
| **Photo dump: 4 slides** (`dump-*`) | Scrapbook pages: taped prints on dotted journal paper, numbered 1–8 across the post, notes and a 10/10 sticker. Moss + cream. | Caveat + Inter Tight · 11 / 14 / 28–32 / 48–56 | "which one's your fav? comment the number" |
| **Tips carousel: 5 slides** (`tips-*`) | Statement cover with a highlighter swipe; each tip on a sticky note under a big numeral. Aqua Splash (Pantone 2027) or the creator's brand colour. One photo (avatar). | Unbounded + Inter Tight · 11 / 16–18 / 32–40 / 96 | save (bookmark) + follow card |

Shared rules (kit.ts): 8-unit grid (24 px saved), 24-unit side margins (clear of seams and the 3:4 profile crop), a "01 / 05" counter on every slide,
no text on photos, balanced line wrap (no one-word last lines), Hindi lines get 1.25× leading and descenders are measured.
