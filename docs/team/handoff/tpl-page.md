# Handoff: template page, builder B2 (the page), branch feat/tpl-page

## Done
- `src/ui/TemplateCard.tsx`: card moved out of Home; Home's `onPick(t, el)` passes the card.
- `src/ui/templateAbout.ts`: 53 texts from spec section 7. `scripts/template-words.mjs` runs in `build` and `build:native` (passes: 53/53).
- `src/ui/moreLike.ts` + `qa/more-like.test.mjs` (`node --test`, 4 pass).
- `src/ui/TemplatePage.tsx`, `template-page.css`: written and type-checked. **Never run in a browser.**

## Left
1. Dev test mount (e.g. `qa/template-page.html` + `.tsx`, outside the build): Home + TemplatePage with a small page stack; pass `from = {canvas, rect}` of the tapped card, scroll to 0 on open.
2. `qa/template-page.mjs` (spec section 9, B2 list; real touch, 360 and 412; one constant switches from the mount to the real tap).
3. Look at 2x screenshots (brief job 6), save ten JPEGs in `qa/shots/template-page/`; check Home is pixel-equal to before.
4. Last commit message starts with `ready:` (B1 merges then).

## To check when first run
- Opening movement: copy position after App's scroll, no gray tile or flash, crossfade to sharp; reduced motion.
- Joins at 2.625x density; end-of-scroller counter; at most 3 canvases with pixels.
- Story/puzzle (LiveCanvas inside `.tp-live-box`): sharp timing, `opacity: 0` while growing still draws.
- 4x slow CPU: slide draw times, preload at 300 ms against the movement.

## For B1 (App)
- `TemplatePage` is exported from `src/ui/TemplatePage.tsx`; type `PageFrom = {canvas, rect} | null`. `from` is non-null only for an open by tap (on Back pass null).
- `onUse(canvas)`; `data-off` is set when the shown slide is not the first. The page never scrolls the window itself.
- Back's 120 ms fade: the page fades itself in when `from` is null; Home's fade-in, if wanted, is App's side.

## Choices where the spec was silent
- Page-own strings are English also in Hindi mode; name, facts and cards follow the language like Home.
- D5: props carry no `preload`, so the page does the same work itself (`newDraft` + `sampleTiers`), not for beat templates.
- Full-size photos are freed 300 ms after the page unmounts unless `.editor` is on screen (the editor frees its own).
- "More like this" themes: first matching clause only (not added up).
