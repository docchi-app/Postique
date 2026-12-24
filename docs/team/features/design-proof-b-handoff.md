# Proof B "One more light": handoff 10 (cover hair done)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg`. No engine change.

## Done
- Slide 5: top of the man's head rebuilt round from the full-size source. Join 4 to 5: slide 4's last nail hung 14, now 16 as its neighbours. Join 5 to 6: sky of `night-dad-stands` darkened to the colour of slide 5.

## Done: MUST 1, cover hair (`night-she-stands`, source photo 5638817 at 6000 px)
- The flare was light lying over the hair, so it is subtracted (green channel, linear light, strength read just outside the head and at the flare's inner edge). Real strands and loose hairs stay. Colour comes from her unflared hair.
- Below the blond part the soft base is filled in from the shaved hair beside it; the fine detail there is weak in the source and is made stronger.
- Hood, vest and sleeve edge cut again from the source; the whole figure is made again from the source in the same colours (sharper face, no blotches).
- Still visible: a faint pink tint in the top hair at 200 %. Plain set: her hair touches an unlit bulb on slide 1, slides 5 and 6 cut people at the edges.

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
