# Proof B "One more light": handoff 3
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`, pictures `docs/team/research/proofs/proof-b*.jpg`.

## Done
- No shared wide photo. Slide 4 (mother, boy) and 5 (father) have a photo spot each; `night-toast` is gone. The "take two out together" plan is dropped.
- Slide 2: photo lower, nail higher, clear gap in both sets. Cover: photo lower, wire hangs less. Added slides: three lines of their own (`added`) and four spare photos.
- `validate.ts`: `added` lines may leave Hindi out, as other words may (D-124).

## Open, do first
1. `old.mjs` against origin/main is NOT proven: my run ended with a Node error (exit 1), cause not looked at (maybe only the way I called it). `validate.ts` was changed, so 0 differ must be shown before any merge.
2. `CREDITS.md`: the "Edited by us, background only" note is missing, `scripts/samples.py` writes the file anew without it. Put it back by hand, after the script: `night-she-stands` (own bulbs and cord painted out), `night-dad-stands` (the same, sky darkened), `night-mum-boy` and `night-sparks` (a bulb painted out); dark garden added above `night-dad-stands`, `night-mum-boy`, `night-pasta`, `night-hug`, `night-sparks`, `night-fire`. Nothing is painted on the people.

## Weak
- Plain end: wire and glow still touch the hair. A lower box (y 74) shows ghost crowns over the heads: not used.
- Faint red glow over the hat on slide 2. Plain slide 3 cuts the back of the hair of gran. Plain slide 5: father low, dark above him.
- 3, 5 and 5-plain pictures were drawn but not looked at. The final 8 was only looked at in part, 10 not in its final form.
- The credits link photos by number; Pexels pages answer 403 here, so licences were not read on the page.

## Checks (exit code, script, last line)
- 0 tsc -b 
- 0 qa/design-engine/check.mjs qa/design-engine/proofs/proof-b.json ok   qa/design-engine/proofs/proof-b.json
- 0 qa/design-engine/joins.mjs qa/design-engine/proofs/proof-b.json no problems
- 0 node qa/design-engine/thread.mjs ok   wire 5 slides: alone 0, bend 0.0e+0, step at a join 0.005, beside it 0.022
- 0 node qa/design-engine/shape.test.mjs ok   drawn added
- 1 qa/design-engine/old.mjs origin/main Node.js v22.24.0
Not run: `editor`, `ground-editor`, `saved`, phone.
