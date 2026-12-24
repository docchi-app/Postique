# Proof B "One more light": handoff 4 (half done, NOT ready to show)
Branch `feat/proof-b`, design `qa/design-engine/proofs/proof-b.json`. New look, main set only: `docs/team/research/proofs/proof-b-draft.jpg`.
All other `proof-b*.jpg` are still the OLD drawing. Redraw them, then delete the draft.

## Done, seen in the draft (looked at only at 1400 wide)
- Lights: 1, 2, 3, 4, 5, 6 lit, counted. `thread.each` = as many bulbs a slide as the post has slides; `size` = larger bulbs; `lead` = [x, y, size], the newest light on a flex of its own (cover, slide 5). All in `wire.ts`, `types.ts`, `validate.ts`; without `each` a wire should draw as before (not proven).
- 3|4: one photo, 512 wide, 152 of it on slide 4. The join falls between girl and gran. The father has the other 208.
- Cover: person larger, title 50, own flare painted out of `night-she-stands` (background only). `night-girl-gran` is now the wide original.
- Slide 2: `skyAbove` in `wire.ts` uses only the photo's sky colours. No red smear in the main set. The plain sets were NOT drawn.

## To do, in this order
1. Slide 5: the bare wall is far too light a blue-violet (`paper` lit by the bulbs) and the photo looks like a dark box. It needs the dark of the other slides and a soft round pool of light: try `night` on a small box, or a dark ground, or `below`.
2. Cover: her face is too dark. The large bulb must light her (`lit` up, or a stronger light from a `lead`; `nightOf` ignores bulb size). Then judge at 110 px.
3. Slide 4: the "4" and "Mummy said" lie over gran and the photo edge. Move them to x 176 or more, or darken the foot.
4. Slide 3: a thin red line at the left edge (the wine bottle): move the crop. The judge also wants a "3" there (nice to have).
5. Plain end: the wire touches the hair; not looked at. Plain slides 2, 3, 4, 5 also.
6. Redraw all: main, 3, 5, 5-plain, 8, plain, cover-110. Look at each at full size.

## Checks
- Run: `tsc --noEmit` clean, `check.mjs` ok.
- NOT run: joins, shape.test, thread, `old.mjs` against a worktree of origin/main (0 may differ; must be shown, the engine changed).
- `show.mjs --alone` not run: a photo over a join plus the `lead` bulb must give the same pixels alone.
- `origin/main/qa/...` (2 files) is a real folder committed by mistake in fd54e5ab. Look, then remove.
- `scripts/samples.py` drops the "Edited by us" line of CREDITS.md. It is back, with the flare added. Pexels pages answer 403, so the licence was not read on the page.
