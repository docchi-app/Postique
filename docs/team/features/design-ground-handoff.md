# Design ground (slices A, B): handoff 1
Branch `feat/design-ground`, from main 455b7f4. **No engine code written, nothing run except `npm ci`.** Session 1 started at 96K tokens and reached 194K by reading. The plan below comes from reading the code; none of it is tested.

## Read only this (about 25K tokens, not the 98K I spent)
The spec's "Lead's decisions" and field names; `types.ts`, `compile.ts`, `slide.ts` whole; `parts.ts` from "Painting" to `drawLine`; `validate.ts` from `const PARTS`. Search the rest. Skip `clear.ts`, `pages.ts`, `strip-b.ts`, `show.ts`, `draw.ts`.

## What the code does today
- `defineSeq` (`src/engine/seq.ts:394`) calls `spec.before(ctx, w, h, accent)` once for the whole strip, before any slide. It gets no photos. Then every slide's `draw` runs once per pass (0 grounds, 1 prints, 2 words), then `after` (grain).
- `SlideArgs` has `x`, `i`, `n`, `pass`, `photos` (this slide's only). A slide far off the canvas is skipped (`reach`).
- `renderSlide` (`slide.ts`) draws a slide with 300 units of room each side, so a saved slide has the strip's pixels.
- Cover and end photos are `fixed` slots: cover first, then end. Then the middle slides' slots.
- `repeats()` blurs a photo's second big place, by `slide.spots`. `spots` has one entry per photo part; `arrange.ts:86` and `price.ts:40` index it by photo part, so an extra entry would shift them.
- `shadow(ctx, shape, w, h, blur, dy, col)` in `strip-b.ts` has no sideways offset, and old carousels use it.

## Plan (proposals, check each)
1. **fade, bands**: draw in `before`, over `w` = n × 360. Stretches with the slide count by itself, no slide knows about it.
2. **Ground photo**: `before` has no photos, and `seq.ts` is not in our files. Either ask the lead to let `before` receive them, or draw it from the slides in pass 0, each clipped to its own 360 (then check the joins for a hairline). Open: whose photo is it? The spec says "a photo spot of the post", with no field for which. Ask the lead, or take an own extra `fixed` slot; that one changes slot counts, `samples`, `shape.ts` and drafts.
   Crop: cover n × 360 by 450, middle kept, own `fy`. Scale once and keep, by photo and n.
3. **light**: optional last argument for `dx` and softness; missing = the same call as today, so the hashes hold.
4. **Openings**: `holes` on a `sheet` (boxes from its corner, maybe round or arch by `outline()`), filled with even-odd, a thin inner shadow. A sheet without `over` is in pass 0, so the ground must be under it. `validate.ts` `under()` and `covered()` must know a hole is not paper.
5. **Photo standing on a band**: frame `thin` has no edge but no shadow either; needs a contact shadow at its foot.
6. **`hindi` optional**: `Three.hindi?`, `setOf` in `compile.ts` falls back to `en`, two checks in `validate.ts` (text, plain). `wordNotes` in `qa/design-engine/show.ts` reports missing Hindi: drop that for new designs.
7. **thread (B)**: one slide's points, repeated; first y = last y, and equal slope there for a smooth join. `hang` gives top and turn from the curve in strip coordinates. `pullBack` moves prints sideways, so hang must be worked out after it, and `overhang` and `nearOf` must see the result.

## Left: everything in the brief
A: G1, G3 for ground, G5, openings, standing photos, optional `hindi`. Push, message the lead the sha. Then B: G2, G3 for thread. Per new field an example in `qa/design-engine/designs/`, and `design-engine-tool.md`.

## How to verify
- `git worktree add <dir> origin/main`, link `node_modules`, `node qa/design-engine/old.mjs <dir>`: 0 differ. It covers registered templates only.
- `joins.mjs` tests what prints cover, **not drift**. A drift check at 3, 5, 8 and 10 slides has to be written. `show.mjs --alone` compares slide with strip, but ignores differences up to 12 levels.
- `saved.mjs` (time at most 10% longer), `editor.mjs`, `check.mjs`, `show.mjs`, `npx tsc`, build.
