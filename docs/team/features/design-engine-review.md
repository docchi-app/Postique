# Design engine: Review DA (2026-12-23)
Reviewed: feat/design-engine @ 81dee35 against main @ a6b8402. Line numbers are at 81dee35.

**Verdict: GO AFTER FIXES.** The engine's own changes to shared files are small (55 lines in 5 files) and I found no way they change an old post. No design is registered and nothing in the app imports `compile.ts`, so M2 and M3 hurt nobody until the first design goes live. M1 blocks the merge itself.

## Must fix
### M1. Merging this branch also ships the unfinished word editing (before the merge)
- The diff against main is 8,168 added lines; only 709 are the engine (`git diff 5d8f7f9 81dee35 -- src`). The rest is feat/edit-size-ui @ 5d8f7f9 (drag and size words, photo drag, undo, typed lines), which is not on main.
- It is the version before the review fixes. Those are in feat/edit-slides through feat/edit-size-fix2 (983062e, e37e7de, 236515e, 0cb0194), not here.
- Person sees: word editing goes live without its fixes and without the owner's OK, on every template.
- Fix: merge the finished editing to main first, then this branch on top. Or move only the engine commits (after 5d8f7f9, `src` part) onto main; `luma.ts` and `types.ts` then need care, their engine lines sit beside photo-drag lines.

### M2. The saved picture loses photos when a slide has more than 25 parts in one pass (before the first such design)
- `src/engine/design/parts.ts:81`: photo number `order` starts at 0.08 + order × 0.1 s and takes 0.7 s. A saved picture is taken at 3.2 s (`render.ts:409`), so order 25 and up is not finished, and order 32 and up is not drawn at all. `order` counts every print, tape, line and card of the pass on that slide.
- Run (contact sheet, validator says nothing in all four; saved slide against the settled frame, cell centres compared):

| Cells | Wrong in the saved picture |
|---|---|
| 24 | 0 |
| 30 | 2 |
| 36 | 8 (last ones absent, two faded; looked at the picture) |
| 64 | 37 |

- Person sees: a full contact sheet in the preview once it has played, gaps in the saved slide. Two sheets of 12 plus tape on one slide is enough to start it.
- Fix: cap the wait, e.g. `Math.min(order * 0.1, 1.8)`, or spread the pass over a fixed time. Words have the same shape (`drawWord`, 0.35 + order × 0.15): cap them too. Add a check that the frame at 3.2 s equals the frame at 9 s.

### M3. Editing a published design's JSON moves people's photos and hides their words (before the first design goes live)
- A draft stores slide ids and variant numbers, a flat photo list and words by key. It does not store the design's shape or version. `codec.ts:264` keeps the old photo count when `seq` is there; `codec.ts:272` only adds missing default words.
- Run: design saved with 1 photo on each of 2 middle slides, then slide 2 given a second photo spot and its word key renamed `note` → `caption`. Opened again with `decode`: 4 photo places for 5 spots. Slide 3's photo now sits on slide 2 and slide 3 has none. "MY OWN WORDS" stays in the draft under `b1.note` but is never drawn; slide 2 shows the example words.
- Not repaired on save: `savedDraft` (`seqEdit.ts`) tests `raw.every(Boolean)`, and the missing place is past the end of the list.
- Also from the code: a cover that gains a photo shifts every photo after it; reordered middle slides give each draft slide another layout.
- Person sees: their finished post opened next week with photos in the wrong places and their caption gone.
- Fix, simplest: a rule plus a check. Once live, a design's slide count, photo spots per slide and word keys are frozen; anything else is a new id. Keep a small shape list (id → spots and keys per slide) in the repo and fail `check.mjs` when a live one differs. Also make `decode` pad `raw` and `crop` up to `seqSlots`.

## Should fix
### S1. One bad design would stop the whole app (before the first design is registered)
`compile.ts` throws for 7 reasons (`:37` to `:50`, `:81` to `:94`). Templates are built when the module loads, so a throw inside the `TEMPLATES` list means a blank page. The validator is only run by a script, and it does not cover "a part reaches more than one slide away". By trace, not run in the app.
Fix: register through one helper that catches, logs the id and leaves that design out. Run validator and `compileDesign` over all live designs in CI before the deploy.

### S2. Pulling a print back can push it over the neighbour on the other side
`src/engine/design/pull.ts:54`: the shift is as long as the overhang, with no look at the other edge, and a neighbour that is still the designed one is skipped.
Run: print 400 wide from x = -60, new slide on the left, designed slide on the right with a word at x = 10. The print moves to x = 0, ends at 400 and now covers that word; before the pull it did not. `joins.mjs` cannot see it: it skips designed neighbours too.
Person sees: after adding or removing a slide, a print lies on the next slide's caption. Needs a print or a chain of touching prints nearly a slide wide.
Fix: when the group is wider than its slide after the shift, or newly meets the other neighbour's words, shrink it or drop the pull. Let `joins.mjs` check both sides.

### S3. Saving slides takes about 2.6 times as long, with a 62 MB canvas for each
`src/engine/design/slide.ts:14`: every slide is drawn on a new 5760 × 2700 canvas (15.55 million pixels, 62 MB) beside the 23 MB output, only to fix a few edge pixels. Run on this computer (no GPU), 8-slide example: 2,297 ms with the room, 889 ms without; sample photos, not 12 MP ones.
iOS: under the 16.7 million limit for one canvas by 7%, so any rise in size or room breaks it. Total canvas memory on a phone was not measured. If the canvas cannot be made, `renderFrame` returns silently (`if (!ctx) return`) and the slide would be saved empty.
Fix: use one wide canvas for the whole export; set the room from the design's `reach` (many need far less than 300); fall back to the plain draw when the context is missing.

## Can wait
- **W1. Only 40 photos are remembered for taps** (`luma.ts:76`, `:118`). Run: 5 slides of 16 cells, whole strip drawn: 80 shown, 40 recorded. With one slide on screen its own 16 were all recorded. A slide with 40+ spots, or a big one after another big one, would have dead photos. Raise to 120, or cap spots in the validator.
- **W2. Swipe video and saved slides differ by a few edge pixels** (`export.ts:1150` draws without the room). Known from the handoff; too small to see. Leave it.
- **W3. The same photo picked twice as two files** counts as two photos in `repeats()` (`seq.ts:347`), so it shows big and sharp twice. By reading only.
- **W4. A pull uses the neighbour's designed places, not its pulled ones** (`pull.ts:40`). By reading only.
- **W5. `studyRecs` in `luma.ts:380`** is study code in a shared file. Move it out.

## Old posts: what I checked
- `seq.ts`: without `passes`, `reach` and `spots` the loop runs once in the same order, the off-screen margin is still 48 and `repeats()` returns nothing.
- `export.ts`: a template without `passes` gets exactly the old call. `luma.ts`: `img.of` is set only by a design's blurred photo.
- `seqEdit.ts` `setOf`: 14 Creator templates have no cover, so they now answer "Hindi" when the first item is in Hindi (before: always English). Run: true for all 14. No effect: their example words are empty in every language (`doc/compile.ts:139`, `:166`).
- The builder's 84-row pixel check of old carousels was not rerun. It compares pictures, not editing, and it covers the editing branch's changes to carousels only, not single posts or reels.

## Merging with the other two branches (trial merges, not kept)
**feat/edit-slides:** one conflict, `seq.ts`, in the draw loop.
- Keep both: `if (drawing.only !== undefined ? drawing.only !== i : !onScreen(ctx, i, spec.reach)) continue;`. Losing `spec.reach` makes crossing prints vanish at the slide's edge; losing `only` breaks finding words.
- `drawing.slide = i` must be set in every pass, with `i = q % n`, not `q`. Words are drawn in the last pass, so a wrong number there means moved words are not found.
- Loose letters are painted one by one (`parts.ts` `drawWord`), while moving finds a word by its whole text. Lock loose words (`PLACE_LOCKED`) or test them before a design goes live.
- `pull.ts` moves a caption with its print after an add or remove. Test a caption the person has moved: which place wins?
- `seqEdit.ts` merges by itself; still read `setOf` and `addSlide` after it.

**fix/known-bugs-1:** `luma.ts` merges by itself. Keep `r.img = img.of ?? img`: the new sampling then reads the real photo, not the 28-pixel blur. Its conflicts are in `WhatIsIt.tsx`, `creator/share/render.ts`, `draw.ts` and `Editor.tsx`. The engine did not touch those four; they clash with the editing branch, so they belong to M1's order.

**Order:** known bugs and finished editing first, engine last. Then run `old.mjs` against the new main, since its reference changes.

## Not checked
Real phones, iOS, memory on a cheap Android, frame rate in the editor. Very wide or tall photos and one photo everywhere (read only, no picture looked at). Long Hindi typed by a person. Undo after add or remove in the editor. The editing code inside this diff (it has its own review). Search and Trending with a design registered.
