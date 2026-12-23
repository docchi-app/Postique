# Slice 3a-1 (engine): handoff
Branch `feat/edit-place`. Spec: basic-editing-spec.md, "Slice 3a". Delete this file when 3a-1 is done.

## Done (first push, no behaviour change intended; only tsc was run)
- `src/engine/placed.ts`: types `Edit`, `Placed`, `WordBox`, `WordPiece`; `PLACE_LOCKED`, `isPlaceLocked`, `canPlace`, `PLACE_AREA`, `clampBox`, `placedBox`, `placeAt`, `placeOf`, `withPlace`.
  **`wordBoxes(input)` is a stub that returns [].** Its signature is the contract for the screen builder.
- `edit?` on `Draft` and `RenderInput`; `align?`, `size?` on `LoggedBox` (declared, not filled yet).
- `src/ui/draftInput.ts` `draftInput(d, preview?)`: used at every place the spec lists, plus `motionPlan` in Editor.tsx. The caller adds photos, watermark, reel.
  Not switched: the `isLightInput` calls and `swipeSeconds` (they draw no words).

## Left (nothing below is written or tried)
1. **textlog.ts / text.ts / draw.ts**: fill `align` and `size` (frame units) in `logText` from paintText, paintUnits, `spaced` (its `align` argument) and `loggingFill`.
2. **wordBoxes**: dry run A, then one run per non-empty field with its letters swapped. Swap every letter for ONE letter unused in all fields (same case; digits for an unused digit; Hindi: swap base letters, keep the marks). "Next letter" fails when letters are drawn singly (A,B becomes B,C).
   Match B's strings to the nearest equal string in A; what is left over in A belongs to the field. Reuse A's break plan in the B runs, or every swap runs `planBreaks` again.
   Take the state saving in `planBreaks` (textLog, probe, shrinkLog, markLog, keepCovers) out into one helper and use it for both. Run at `STILL_TIME`, `edit` off.
   Key: as `planBreaks`, plus each photo's aspect ratio and `ph`; never `edit`. Clear on `loadingdone`.
3. **Drawing hook**: state in a small module of its own (text.ts cannot import placed.ts: cycle through render.ts). On in `paint()` only when this layout has places, `canPlace` is true and `breaks.collect` is null.
   - paintText and paintUnits (after the `\n` branch) and `spaced` must raise the depth guard for EVERY string, moved or not. Else the single letters they pass to `fillText` are looked up as words.
   - The map holds the pieces of unmoved fields and fixed labels too, so the nearest own place can decide between equal strings. A string not in the map: a prefix of a moved piece, only when it is near that piece's home.
   - New transform = base · move · base⁻¹ · current. Moved calls are kept (transform, font, fill, stroke, align, baseline, alpha, shadow, blend, filter, letter spacing) and run after `template.draw`, still inside `enterStyle`. Copy the options object.
   - While `textLog.on`: apply the move and log at once, so `textBoxes` and `lintText` see moved words.
   - Skip locked fields at draw too, even when a draft has a place for them.
   - Open: `PaintOpts.shade` describes the template's own gradient at home; a word moved off it may be harder to read. Judge by eye.
4. **codec.ts**: write `edit` when not empty; read defensively (unknown `v`, field, layout, non-number dropped). **draftEdits.ts**: compare `edit` in `sameEdits` whatever the key order.
5. Home card, export and share already pass `edit` through `draftInput`; check with the lab.
6. **qa/place-lab** (`.mjs` + `.ts`): copy the page setup of `qa/enter-lab.mjs` and `setup()` of `qa/enter-lab.ts`. Accept 3a lines 1 to 8 (7 and 8 drawing side) and 10. One contact sheet by eye: strips.date and one Hindi story; pictures go to design/edit-place.
7. Then tsc, vite build, qa/drafts.mjs (AC1 fails on main too), qa/enter-lab.mjs.
