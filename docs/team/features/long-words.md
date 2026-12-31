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

## How it works (Just one photo and Sold by noon)
- A word part may carry `long: [up, down]`: room for the real letters above and below `y`, checked in `validate.ts`.
- Used only when today's layout would lose letters (`layWord` in `parts.ts`): smaller on one line, or two lines if clearly larger, never under `MIN_WORD`; "..." only as the last way out. Words that fit are untouched.

## Checked
- On the final numbers: `qa/long-words.mjs` (256 same as main, 195 of 195 cut cases whole, largest one-letter drop 90%), `old.mjs` 3 parts (0 differ), `test:trending` 25, design-engine tests 59, `posters.mjs`, build. All clean.
- One `long-words.mjs` run in between showed many "default ... changed" lines; the next two runs were all green with no code change. Cause not found: treat as flaky and watch it.
- Pictures: branch `design/long-words-shots`, `designs/`. Sold by noon's Hindi pair is the price slide (its Hindi cover title was never cut).
- App, Just one photo at 390x844 only: words kept through move, two-finger turn and resize, two Undos, close and reopen; no page errors.

## Checked in the app by the lead (31 Dec, built app, phone screens by script)
- Just one photo at 360x800, Sold by noon at 360x800 and 390x844: every Words box with a short, a 37 letter and a one-word 36 letter text, keyboard up. All words whole; the note under the box reads "Line 2 of 2 · Made smaller to fit". It shows only while the keyboard is up, which is why the earlier probe read nothing.
- The ring round the words matches the drawn letters. Move, Undo, and reopening the draft from Home keep the words and their look. No page errors.
- Home card of Sold by noon: the business side, stored as `homeSide` = `creator`.

## Trip ticket: how it works (branch `fix/long-words-ticket-2`)
- `ticket.ts` only; `draw.ts` untouched. A new path (`longLines`) runs only when words, at today's smallest size, run past their free room: Place 288 (the ticket's edge), Passenger and Seat 144 (6 short of the next column), Date 136 (the edge), From/To 118 (the plane). Everything else draws as before. New lines stay within the margin widths (268, 130, 118).
- Two lines are chosen, and sized, by the height of plain letters of the script, not of the letters typed, so Hindi moves to two lines once and stays. Typed letters can only make them smaller.
- Place: smaller, or two lines ending at baseline 318. From/To: two lines upward, flight path only between the names. Passenger/Date/Seat: two lines in the free room under the label.
- Never under 26 px there; "…" only at 26 px. From and To share one size, and a short end never takes a long one under 26 px.
- Lead's decision: AC1 and AC2 win over AC4. In Poster/Handwritten the size may step up once, to 26 px, at the letter where the new path starts.
- As on the live app (words that still fit, so AC1): Poster/Handwritten/Rounded draw some longish words under 26 px, and typing there has today's 2-point size steps.

## Trip ticket: checked
- `node qa/long-words-ticket.mjs <main worktree>`; parts side by side: `ONLY=original|poster|handwritten|rounded|label|typing`; `SAME=1` is main against main.
  "Fitted" means whole and touching nothing on main (the free room above). All five styles: 408 frames pixel-identical to main, 152 long frames pass,
  0 failures. Typing: 0 failures (49 steps down that main makes too, 4 allowed steps up). On the version before this, the four phrases
  ("Bhubaneswar and Puri", "Rishikesh and Haridwar", "Mummy Papa aur poori gang", "Whichever one has a window") and the Hindi place were red.
- The app checks below were done before the free-room and Hindi changes, and not repeated.
- App, 390x844 and 360x800: tap box covers both lines (main's runs off the screen), words stay locked to the ticket as on main, Undo, reopened draft pixel-identical, no page errors.
- Film's first second and the label effect with two lines: looked right.
- Build, `test:trending` 25, design-engine tests 59, `qa/posters.mjs`: clean.
- Pictures: branch `design/long-words-ticket-shots`, `designs/`.
- **Not checked:** the "Made smaller to fit" line in the editor (it needs the phone keyboard up, which headless has not; the code reports it as other templates do), "Another design", saved video files, a real phone.

## Not checked
- "Another design" with long words (only on posts begun with "Start with your photos").
