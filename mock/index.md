# Product Reel: Items panel mockups (D-093)

Real Creator editor (Playwright, `postique.dev.creator=1`), Items panel + preview patched screen-only (as design/creator-screens does).
Reel frames are HTML mockups on app sample photos (not engine output). Rebuild: `npx vite --port 5173` then `node mock/build.mjs`.

## The choice: 2 variants
- **A: segmented control** "One product | Several products" + one-line caption that changes with the choice. Fits the half detent (about 52 + 36 px over the strip).
- **B: two option cards** with a tiny picture, title and a 2-line sub. Clearer at first sight, but about 120 px tall: does not fit the half detent, pushes the photo strip below the fold.
- **Recommendation: A.** The caption says what each does ("One product, 1–6 photos, shown one after another." / "Each product gets its own name and price, one after another."). Switching is one tap, reversible; keep the data of the other mode until Make/Share.

## States
- One product: normal Items strip (photos 1–6, Add photo) + "3 photos · about 4 s".
- Several products: cards (thumb, name, price, ×), "+ Add product", "4 products · about 8 s". Needs the full detent from the 2nd card on (list scrolls). Cap to decide: 5 (default).
Files `items-{A,B}-{one,many}-{en,hi}-{390,360}.png`. Hindi strings are mock copy for review.

## Reel frames (hook / middle / end), `reel-{one,many}-{en,hi}.png`
- One: arch hook with name + price pill; middle = full-bleed shot + benefit word; end = hook + CTA (pill swaps for CTA).
- Several: 4 arches each with its price + "4 treats · from ₹180"; middle = one product full-bleed with name + price + "2 of 4"; end = hook + CTA.
- Text kept above y 1482 and left of x 906 below y 730.

## Known mock gaps
Header "Items · 4" is stale on some shots (real app text); Hindi add-photo cell clips at 360 (scroller, as in app). Name/price fields are static; no keyboard state shown.
Task 2 (before/after photos): blocked, see `ba/CREDITS.md`.
