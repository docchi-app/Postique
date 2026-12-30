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

## Second session (checks finished)
- `qa/example-words.mjs` is green at 360 and at 412, 86/86 each: gate 13, change 35, done 2, close 6, again 2, never 12, layout 16. `shots` not run.
- Fixed: single post and older carousel threw on Change them (`slidesOfKey`); Change them closes the whole-strip view.
- Fixed (older editor fault, not the reminder's): words on any carousel's end slide got no selection or outline (Dabba slide 7). `slidesOf` makes the end slides anew, so `pageOfKey` in `Editor.tsx` returned -1 for them.
- Also checked once, by a throwaway script at 360: end-slide words of Dabba, Window seat and Bombay, by the sea are outlined, selected by a tap, and the canvas does not change.
- Fixed: at 130% text the longest example word (78 letters) was clamped at two lines; `.exw li` now allows three.
- Script fix: the Creator line in `never` had opened a Personal post. It now sets the dev flag, reloads, and checks a Creator editor opened.
- Seen, left alone: a tap in the space between words of a widely spaced title selects nothing (Window seat, "LAST STOP").
- Not tested: a real phone and its own large-text setting (`layout` scales the sheet's sizes); Add-a-slide; older `qa/` checks against the `Editor.tsx` change; `shots`.
- Run: `npx vite --port 5191`, then `URL=http://localhost:5191 W=360 node qa/example-words.mjs <part>` (one or two parts per command).
