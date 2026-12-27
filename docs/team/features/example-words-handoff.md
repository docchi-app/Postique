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

## Second session (stopped at the context limit)
- New `qa/example-words.mjs` (parts gate, change, done, close, again, never, layout, shots). Only `gate change` were run, once, at 360, BEFORE the fixes below: 32/44.
- Passed then: every gate line; Change them on design posts Dabba and Roll 3 (closes, right word selected, keyboard down; Roll 3 visible).
- Fault found and fixed (NOT re-run): single post and older carousel threw in `slidesOfKey` (slide-list templates only) on Change them.
- Fixed, NOT re-run: Change them now closes the whole-strip view, which hid the selection.
- Open: Dabba slide 7 (price, what, order) gets no outline, also when the box is tapped by hand with no reminder involved (title on slide 1 does). So it looks like an older editor fault (WordBox not drawn on that slide), cause not found. The "visible" line stays red for it.
- Another design only offers any-photo designs, whose words never count: the `again` part uses the festive card's other occasion instead (selectors there are guesses, never run). Add-a-slide is not covered.
- Not run at all: done, close, again, never, layout, shots; W=412; old checks (job 3); small-save.mjs; unit test fix (job 2); pictures (job 4).
- Run: `npx vite --port 5191`, then `URL=http://localhost:5191 W=360 node qa/example-words.mjs <part>` (one or two parts per command).
