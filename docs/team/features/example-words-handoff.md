# Example words reminder (part C): handoff

Branch `feat/example-words` (from `fix/small-2`). Stopped at the context limit: **not finished**.

## Done
- Finder `src/engine/examples.ts` (`copyText` moved there from Editor.tsx).
- Sheet and hook `src/ui/ExampleWords.tsx`; Editor passes `examples.go` to Preview; `onExport('save' | 'share')`, App ignores it.
- `qa/example-words.test.mjs` (11/11) and `example-words-table.md` (read once; no furniture or missed price seen).
- `npx tsc -b` and `npm run build` clean.

## Not done, not tested
- **The app was never run in a browser.** The sheet, Change them (incl. non-seq carousels and the whole-strip view), Back, scrim, Escape, Save/Share anyway and asking again after Another design are untested.
- `qa/example-words.mjs` (job 5) not written.
- `qa/small-save.mjs` and other old checks that save with example words not run or updated; expect them to need one "Save anyway" tap (grep qa/ for "Save to phone", "pv-actions").
- Pictures (job 6) not taken.
- The "slide not saved" unit test is weak: it only asserts the list does not grow, and returns early if no such template.

## Rules chosen
- Counts: a saved, non-empty field equal to the English or Hinglish example. Creator: never.
- Strong (first, always counts): ₹/Rs price, 10+ digit number, @handle, "DM", "message/call ... order".
- Not counted: designs about "any" (includes plain posts); a design word equal to its plain word; w5 albums except title and date; punctuation, one letter, "swipe", "=2", "10/10", bare number on num/big/page, roman section labels; short list: before, after, now, you, me, then & now, then / now / next, three colour names.
- Retired look words (sb-3) are skipped unless the post has that look.

## Limits
- A draft whose example date was made in an earlier month no longer matches, so it is not asked about.
- A split title can name half ("planned" in d-nothing-planned).
- The sheet's strings are English only; it has no closing animation.
