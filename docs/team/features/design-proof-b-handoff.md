# Proof B "One more light": handoff 9 (after proof-judge-6; the cover hair is NOT done)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg`. No engine change.

## Done
- Slide 5: top of the man's head rebuilt round from the full-size source. Join 4 to 5: slide 4's last nail hung 14, now 16 as its neighbours. Join 5 to 6: sky of `night-dad-stands` darkened to the colour of slide 5.

## Open: MUST 1, cover hair (`night-she-stands`, source photo 5638817 at 6000 px)
- The pale lump is the photo's lens flare lying over DARK shaved hair, not blond hair. Do not lighten or smooth it: paint it as shaved hair.
- Output = source x 0.36 (6000 px wide source), then x -520, y -20. Coordinates below: source crop from x 2500, y 430.
- Real outline of the back of the head: (400,45) (300,60) (220,88) (175,118) (140,168) (113,220) (110,245) (114,285) (119,360) (132,435) (142,465). Ear starts at (150,385).
- Edge of the flare over the hair: (195,150) (212,200) (210,260) (195,290) (186,320) (182,380). Left of it: blond above y 235, shaved dark below (colour as at (230,300)).
- Texture is there, in the blue channel: keep the fine detail (times 3 to 4), replace only the soft base colour. Fine loose hairs at (150-260, 60-140) are real, keep them.
- Hood and vest: pale rim at the left edge, take that edge from the source again.
- Not tried: plain set slides 5 and 6. `proof-b-cover-110.jpg` not redrawn (cover unchanged).

## Changed since handoff 7
- Slide 1: garden behind the person darkened, right side and top run into the dark of slide 2; less orange, highlights held back.
- Slide 4: `night-hug`, "only because it is cold"; larger number, words in the title face (the slide that breaks the pattern).
- Slide 5: new `night-toast`, three faces, clear dark above for the string.
- Slide 6: `night-dad-stands` made again, wider, at dusk, with the woman at the table; all bulbs lit. `night-sparks` and `night-pour` moved to the added slides, `night-clink` removed.

## Photos (Pexels License: commercial use and changes allowed; edits listed in `CREDITS.md`)
- `night-toast`: https://www.pexels.com/photo/5638814/
- `night-dad-stands`: https://www.pexels.com/photo/5638818/ (same photo as before, new crop)
- Pexels pages answer 403 from the build machine: the photographer of 5638814 is taken from the same people and shoot. Open the page once to confirm name and licence.
- `night-toast`: a bulb hid a small edge of the man's head; that edge is filled in.

## Known limits
- Slide 2 shows a boy alone in the frame (older photo, not replaced).
- Plain set: slides 5 and 6 cut people at the edges.
- `scripts/samples.py` rewrites `CREDITS.md` without its Pexels header line and the "Edited by us" notes: put them back by hand.
- From 9 slides on `added` runs out: some slides have no number or words.

## Checks
Pass: `tsc --noEmit`, `check`, `joins`, `shape.test`, `thread`, `old.mjs` against origin/main (147 rows, 0 differ). Not run: `show.mjs --alone`, the app.
