# Faces switch: the four review fixes are NOT started

A builder was given these after another job and reached its context limit first. Nothing on this branch's code was touched; no file
below was opened by that builder. Branch: `feat/faces-switch` (not live, must not be merged).

Read first: `faces-handoff.md` here and `faces-review.md` on branch `review/faces-a`.

1. Finding 1: Photo on photo (`w5-over-b`, `src/templates/wave5/over.ts`, `safe` only) cuts ordinary 4-word captions with "...".
   Captions of 4 to 5 ordinary words must show whole on the small prints. The finding gives a try; restart the server before drawing.
   The prints must not move.
2. Finding 2: `qa/seq-saved.mjs` line 144, 12 to 15 (three more designs are written in code). Check that 15 is the true count.
3. Finding 4: Prints on photos (`w5-inset-b`) slide 5 has uneven gaps: even them out, then measure faces again with `hidden.mjs`
   (no worse than in the handoff by more than 1 point).
4. Finding 3: the cover print of Prints on photos went from 214x274 to 116x140 and the cover looks empty. TRY one size in between
   (about 160x196), placed where faces are rarest, and measure. Keep it only if faces hidden over the whole design stays within
   2 points of the handoff's number; otherwise leave the cover and say so.
5. New pictures (samples and `faces18`, old above new) of both designs in `faces-pictures/`, replacing the same-named ones. Look at
   them at 390 wide and say plainly what still looks weak.
6. Build, `faces-same.mjs`, `arrange.test`, `npm run test:trending`. The OLD versions (`w5-over`, `w5-inset`) must not change.

Not to be touched: docs/team INDEX, NOW, decisions; `src/engine/design/rank.ts`, `arrange.ts`, `pages.ts`; the Save sheet.
Commit messages end with [skip ci].
