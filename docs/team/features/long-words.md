# Long words on Trip ticket, Just one photo, Sold by noon (branch `fix/long-words`)

Owner's yes: 31 Dec 2026. Old drafts with long words on these three may look slightly different. Nothing else may.

## What is wrong
- **Trip ticket** (`src/templates/ticket.ts`, the big `dest` line): a long place name stops shrinking at 30 and runs past the ticket's edge. The other lines (from, to, passenger, date, seat) stop at 10: check them too.
- **Just one photo** (`designs/just-one-photo-b.json`, id `d-just-one-photo-b`) and **Sold by noon** (`designs/sold-by-noon.json`, id `d-sold-by-noon`): a long line is cut with "…" and saved like that. Example: "Goa trip with the whole gang and more".

## What it must do
- AC1 Words that fit today draw exactly as today, pixel for pixel: default and typed words, English, Hinglish, Hindi, every type style, preview and saved files, saved drafts.
- AC2 Words that are cut or run over today are whole, for every text field of the three, up to the field's own character limit. First smaller on one line; a second line only where there is free room and it lets the letters be clearly larger. Never under 26 px in a 1080 wide file (`MIN_WORD`), never over a photo they do not already lie on, never over other words, never outside their paper or the slide.
- AC3 If 26 px on the lines there is room for is still not enough (one very long word, wide type style), "…" stays as the last way out, and the hint under the field says so as it does now. When the words only got smaller, the hint says that.
- AC4 No jump while typing: one letter more never makes the letters larger, or much smaller than the letter before did, apart from the one step to two lines.
- AC5 Moving, turning and resizing the words, "Another design", and the Words boxes work as before; the touch box matches the drawn words.
- AC6 No other template changes by one pixel. In the shared engine (`parts.ts`, `draw.ts`) the new way is something a word asks for (a key on the word part, checked in `validate.ts`), not a new default.
- AC7 Photo spots, word keys, ids, sample words and Home card pictures do not change. The retired `just-one-photo.json` is not touched.

## Proof
- `qa/long-words.mjs` (about a minute): the three designs, every field, short / at the edge / 40 letters / one long word / Hindi, before (main) against after: same hash where the words fitted, no "…" and inside the box where they did not.
- `node qa/design-engine/old.mjs <a worktree of main>` in parts, `npm run test:trending`, `node --test qa/design-engine/*.test.mjs`, `node qa/posters.mjs`, build.
- Pictures for the owner: before and after side by side, the three designs with the same long words, one with Hindi.

## Handoff 1 (builder stopped at 183K; no code written yet, AC1–AC7 all open)

State: spec read, code read, `npm ci` run, main worktree = `git worktree add <dir> origin/main && ln -s "$PWD/node_modules" <dir>/node_modules`. Next: job 1 (`qa/long-words.mjs`, BEFORE), then 2–4.
Numbers below are design units; `MIN_WORD` 8.667 = 26 px. Nothing here has been run or looked at.

**Designs, proposed way (simplest that keeps AC1):** new word key `long: [up, down]` = room for the real letters above/below `y`, used ONLY when today's layout loses letters.
- `types.ts` WordPart; `validate.ts` `word.fields` gets `long: 'list'` (see how `ink` is checked).
- `parts.ts` `layWord`, after the `fit` / `cut()` lines: if `w.long` and words are lost, call `layInk(ctx, {...w, ink: w.long, lines: 2, hang: false}, w.long, make, s, size, ~1.15, ...)` and return `{ l, dy, box, cut }` as the `w.ink` branch does (`drawWord` already uses `dy`).
  Detect "lost" for the long path by `l.lines.join('').replace(/\s/g,'') !== s.replace(/\s/g,'')`: `cut()` misses words the person typed with "…". Leave the existing `fit(min)` retry as is.
- `layInk` needs two things for this: (a) `up` words: `rise = w.up ? (rows-1)*lead : 0; top += rise; foot -= rise` (no design has `ink` with `up`; checked for words with a design `slides`, a last script errored on one json without `slides`, so re-check); (b) floor = MIN_WORD even with typed breaks (today 8). Its "one more line must be worth it" (1.15) then gives AC2; a flip back to one line can only drop ≤13% (AC4: test typing letter by letter). `lead`: Hindi needs more than 1.15 (try 1.4 = today's).
- `l.typed` / user line breaks: typed lines are practically never cut today, so they stay as now. Wrap-width (placed) words are `isWrapped` → never cut → unchanged.
- The editor hint "smaller"/"cut" comes from `shrinkLog`/`fitRuns`/"…" in `Editor.tsx` `wordInfo`; `fitLines` already reports, so no Editor change expected. Verify (AC3).

**Free room per word (`long` values to try; photo frame sheets reach 5 past the photo).**
| word | y / size / w | free band | long |
|---|---|---|---|
| JOP cover title | 412/48/334, x14 | frame ends 349 | [57,28] |
| JOP say s2 | 68/42/300 | 0..93 | [58,22] |
| JOP say s3 | 412/40/316 | 367..450 | [41,28] |
| JOP say s4 | 72/34/320 | 0..99 | [60,24] |
| JOP say s6 | 96/36/320 | 0..129 | [66,30] |
| JOP end | 412/42/334, x14 | 349..450 | [57,28] |
| SBN title (`up`) | 428/34/320, min 20 | photo ends 384 | [38,18] |
| SBN hour s2 | 424/22/276 | photo ends 390 | [30,16] |
| SBN hour s4 | 48/22/276 | photo starts 68 | [38,16] |
| SBN price | 358/44/276 | photo ends 300; `order` top ≈374 | [50,10] |
| SBN order | 388/18/270 | price foot ≈368 | [16,56] |
SBN `added` lines land in the first word of a repeated middle layout (`hour` or `price`): same `long` covers them.
AC risks to check: `pull.ts` `roomOf` (used to keep neighbour prints off words, `pulledClear`) knows nothing of `long`; do NOT change `roomOf` for short words (AC1). JOP slide 2's photo spills to x≈29 on the next slide (y 93..427): after pages are removed it could meet the JOP end/cover words (x 14), today too.

**Trip ticket** (`ticket.ts`, 360×640, all fields `PLACE_LOCKED`, max 40 chars, `dest`/`name` take Enter):
- `fitFont` floor is 30 for `dest` (15 with a type style: `packActive`), 10 elsewhere (6 with a style: under 26 px, so use MIN_WORD as the floor of the new path). Change nothing when the text already fits at today's floor.
- `dest`: x0+16=44, baseline 318, room w-36=268, tear line 330, route baseline 242. When 30 still runs over: shrink on one line, or two lines (free band ≈252..326) if clearly larger; "…" (`ellipsize` from draw.ts) only at MIN_WORD.
- from/to: 118 each, one shared size, baseline 242; photo ends 208 so room above is free. name/date/seat: 130 wide, columns 150 apart, rows 50 apart from y=384 (`cy+22`), barcode top = 528-50=478; second line possible below seat/passenger only if it clears the next label (cy+50-8).
- The dry run must still log the words (use `paintText`/`fillText` as now) or the hint and touch box break.

**QA notes:** hashes: copy the pattern of `qa/design-engine/old.ts`+`old.mjs` (vite server per root, `renderFrame` at t=9, `samplesOf`/`seqText`, `loadSample`); ticket is a plain template (`photos` from `t.samples`, 360×640). Long example: "Goa trip with the whole gang and more". Field limit 40 (90 if `multiline`). `drafts-lib.mjs` / `qa/design-engine/show.ts` are further starting points.

## Trip ticket handoff 2 (branch `fix/long-words-ticket`, builder stopped at 180K)

**Done:** `ticket.ts` has a new path (`longLines`) used only when words are wider than their place at today's smallest size; `draw.ts` untouched.
`dest`: smaller, or two lines ending at baseline 318. `from`/`to`: two lines upward, flight path only between the names. `name`/`date`/`seat`: two lines at cy+17.
Sizes never under 26 px, "…" only there; the editor gets "smaller" through `fitRuns`/`shrinkLog`. `tsc` clean.
**Check:** `node qa/long-words-ticket.mjs <main worktree> [--v] [--shots dir]`; `ONLY='original d'` runs some styles/fields and skips typing.
Only run since the script's last fixes: `ONLY='original d'` = 14 frames as before, 18 long, 0 failures. **No full run since**, so AC1/AC2 are open for the other fields and styles.

**Left, in order**
1. Full run. The last one (before the script fixes) had 52 "pixels changed" (not reproduced alone: taken to be Chromium's letter cache, now rechecked in fresh pages, unproven)
   and from/to "outside" (the ink diff caught the moved flight path; now measured from text boxes). It took 195 s: bring it near a minute.
2. Typing failures: "2 steps to more lines" on from/to is probably the script counting the other end's word as a row when it moves (`lines()` in the .ts): check.
   "much smaller" under handwritten/poster is probably today's `fitFont` 2-point steps near 8 to 6 on words that fit: confirm on main (point the first root at it), do not assume.
3. Known corner, by reasoning, not seen: in a type style, today's floor (6) is under 26 px, so a long word with no space may get **larger** at the letter where the new path starts (AC4 against AC2). Lead's call.
4. Nothing has been looked at: AC3 hint, AC4 in the editor, AC5 touch box and ring on two lines, move/turn words with two lines, first second of the film, label effect.
5. Pictures on `design/long-words-ticket-shots` (folder `designs/`): not made. `--shots` writes before/after PNGs for the long cases.
6. Not run: `npm run build`, `test:trending`, `node --test qa/design-engine/*.test.mjs`, `qa/posters.mjs`.
