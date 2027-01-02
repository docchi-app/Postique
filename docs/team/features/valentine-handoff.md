# Valentine carousels: four engine designs, pictures only (nothing is live)
Files: `qa/design-engine/designs/d-<id>.json`. Pictures: `docs/team/mockups/valentine-2027/` (one strip each, `covers.jpg`).
`check.mjs` passes all four. Best first.

## 1. P.S. (`d-ps`, 5 slides, 5 photos)
A love letter that is all postscript, on letter paper with taped photos and torn edges. Slide 3 has no words.
- Changed from the scout: words moved off the photos onto paper (reads on any photo, no shade needed). Photos differ in size.
  Full pages all through was too close to `w5-torn` and `w5-magazine`.
- Judge: one fault, on purpose. Wordy (words on 4 of 5): the piling P's are the idea. Owner's call (scout question 1).
- Weak: the cover is less loud than a full-page photo. The second line of each page is small. A much longer "P.S." is cut.

## 2. You, by me (`d-you-by-me`, 4 slides, 7 photos)
Two full-height photos a slide, white line in a new place each time; the next photo peeks in at the right edge.
- Changed: the last page is one full tall photo (no white foot). The peek carries each join.
- Judge fails, not all on purpose:
  - Lookalike `w5-long-view` 0.16: a real resemblance (both are rows of tall columns). The side-by-side idea needs that shape.
  - Even photos and Pace: on purpose, the pairs must weigh about the same to be compared.
  - Cut face on the test photos only (slides 1, 2): a wide group photo loses people in a narrow column.
- Weak: a wide phone photo loses most of its sides. Sample pairs show backs and one pair of shoes, not two clear faces.

## 3. Your morning, my night (`d-your-morning`, 5 slides, 5 photos) — new idea, long distance
The ground runs from morning cream to night blue across the swipe; one thread crosses all slides; photos sit in arches.
Words only on the cover and end: "your 8 am" / "my 9:30 pm".
- Judge: passes.
- Weak: it works only if the person adds photos in time-of-day order. The times are example words to change. Longer ones are cut (one line).

## 4. Just us two (`d-just-us-two`, 4 slides, 11 photos)
Two round windows, then three, then five, then one photo of everybody.
- Changed: growing circles on cobalt instead of the scout's collage (its critic's weak point).
- Judge: passes.
- Weak: 11 photos is a lot to pick. The end is a wide band, not a full page (a full page cut faces off a group selfie).
  The title has little room: much longer words are cut.

## Samples and checks
Registry photos only, none twice in a design; no animals. Some show Indian clothes, hands or backs, no Indian faces chosen.
Drawn with plain phone photos and with longer words. Not run: `saved.mjs`, a real phone.
## To go live (lead)
Move into `src/templates/designs/`, add to `index.ts` and `LIVE`, `check.mjs --add`. P.S. and You, by me also need a yes on the faults above.
