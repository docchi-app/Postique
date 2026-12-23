# Design engine slice 1: handoff (2026-12-23)
The first builder ran out of context while reading (it started at 89K). **Done:** `src/engine/design/types.ts` (format), `photos.ts` (repeat rule, not wired in). Only type-checked; nothing draws yet, no test was run.
**Left:** compile, validate, parts, seq.ts tidy, tool, 2 examples, tool doc, every Accept check.

## Read only this (saves about 60K)
`types.ts`, `seq.ts` from `onScreen` down, `qa/design-engine/{compile.ts,run.mjs}`, `strip-b.ts` lines 100-215 (`word`, `fill`, `print`). Skip strip-a, seqEdit, crop, the rest of types.ts.

## Found
- `passes`, `reach` and `SlideArgs.pass` are ALREADY in `seq.ts` and `types.ts`, marked STUDY. Defaults leave other templates alone in the code; hashes not taken. Remove the STUDY marks, keep the behaviour.
- `strip-b.ts` exports fill, print, sheet, shadow, paperTape, footShade, torn, word. `parts.ts` can import them, which leaves wave5 untouched.
- `word()` shifts text away from the previous slide's prints only for slides made by `page()`. Design slides need their own check after add/remove: pull a crossing print back inside its slide when it would cover a neighbour's word.
- `word()` lets Hindi go to 9 units; the floor is 26 px = 8.67 units (`MIN_WORD`). `fitLines` steps by 2.
- Blur: `soft()` in `draw.ts` works without canvas filters but drops `ph`, `info`, `pan` and `sample`: spread the original image first.
- Loose letters: use `graphemes()` from `text.ts`, not Intl.Segmenter. Draw through `fillText`, so `textlog.ts` sees them.

## Suggested, not tried
- Single post = no head or tail, one body, min = max = def = 1 (key `b1.title`). `setOf` in seqEdit finds the title on the head only, so its Hindi detection falls back to English there.
- Give bodies no `samples` of their own, only `samplePool` in reading order: an added slide then walks on through the pool instead of repeating its variant's photos.
- `savedDraft` (seqEdit.ts, off limits) fills empty spots with repeats and ignores spare photos. Apply `showOnce` at draw time in `defineSeq`, for designs only; name a photo by `img.info ?? img.sample?.id ?? img.el`. Whether spare photos count as "unused" is a question for the lead.
- Drafts find templates by id in `TEMPLATES` (`src/drafts/codec.ts`). Home lists ids explicitly (`homeSplit.ts`), so a registered design stays off Home; check search and Trending too.
- `luma.ts` keeps 40 photo records a frame: watch contact sheets.
- feat/edit-slides was not on the remote, so its key handling is unchecked.
