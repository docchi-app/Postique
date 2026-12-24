# Design fog: handoff 1
Branch `feat/design-fog`, from feat/design-ink a830371. **Done: `thicken`. Not started: the fog itself (no code, no strip of E).**
The session hit its token limit: startup and the reading list used about 166K of the 170K allowed.

## `thicken` (on a word)
`"thicken": 7`: a round line 7 wide in the letters' own colour, so each letter grows by 3.5 on every side. 0 to 12; absent or 0 = as before.
- Counted in `w`, `ink` and the measured box (`layWord` in parts.ts). Works with `ink`, `lines`, `align`, `loose`, `track`; `vertical` is written but not tested.
- Letters that shrink get a thinner line in the same proportion.
- Needs a solid colour (validate.ts says so): a clear one would show the line through the letter.
- Drawn in `paintText` (option `thick`, engine/text.ts), so words the person has moved should keep it. That path was not tested.
- Above about a tenth of the letter size the letters fill up: 12 on size 30 cannot be read. 7 on 126 looks like a fingertip. Not checked by validate.
- Test: `node qa/design-engine/fog/thick.mjs` (painted pixels against the room). Design and picture: `qa/design-engine/fog/t-thick.json`, `.jpg`.

## Checked
tsc, build, check (21 live designs), joins; old.mjs 147 rows, 0 differ; t-thick alone against the strip at 3, 5 and 8 slides, 0 px;
thick.mjs: 16 words, English and Hindi, none past its room by more than 0.33 unit.
**Not checked:** save time; the editor (moved words, type styles with effects or motion); the face `finger`; a phone; bad.mjs.

## Plan for the fog (from reading the code, nothing proven)
Field on a `full` or `thin` photo, in a new `fog.ts`:
`"fog": { "col": "#C3CED2", "k": 0.4, "clear": [ { "points": [[-20,350],[380,350]], "width": 46 }, { "circle": [180,200], "r": 48 }, { "word": "title" } ] }`
1. **Hook:** `drawPhoto` in parts.ts, right after `fill(ctx, img, …)`. Draw the sharp photo, darken it, then lay the kept fog layer over it.
2. **Same crop:** the fog must sit exactly on the sharp photo. `cover()` (draw.ts) works out the place inside itself, and `joinCrop()` only answers for the strip's own ctx (`strip.ctx !== ctx` → null), so calling `fill` on a side canvas gives another crop when a face is known. Split the placing part out of `cover()` and give the layer its numbers. This is the first thing to prove.
3. **Blur:** `soft()` is 28 px, too coarse. Copy of about 64 px, box-blurred by hand, scaled up in steps. No `ctx.filter`.
4. **Layer:** own canvas at a fixed scale from the slide's left edge, not from the canvas, or the slide-alone check will not be 0 px. Cut shapes with `destination-out`. Keep it by photo, crop, scale, shapes, text and measured text width (fonts come in late, as in `layInk`). A slide at 1080 × 1350 is 5.8 MB, so limit how many are kept.
5. **Word as a wipe:** stays in `fields`, skipped in compile.ts where `drawWord` is called; paint it into the mask with `layWord` and `paintLines` at rest, `thick` 7. validate.ts complains about a word on a photo with no `shade`: let fog words through.
6. **Face:** head box = the outer points `U`, `V` in place.ts, plus 20, through the crop of step 2. Partly wiped: wipe the whole head as a blob when most of it is clear, else fog it whole. Never decide from faces still `pending`.
7. **Edge, rim, drips:** edge from a small blur of the mask; rim = the mask moved down about 1 unit minus the mask, light; drips from a seeded number (`seeded` in wave0/kit) made from the design's id and slide, starting on the lower edge of a wiped shape.

**Open for the lead:** E's strokes leave slide 1 at y 350 and slide 2 at y 330. When slides are added or taken out, other pairs meet and would step. Simplest answer: every slide enters and leaves at one height and width. Default if no answer: that.
**For the next session:** read only the functions named above, not whole files; types, parts, clear and place together cost about 25K.
