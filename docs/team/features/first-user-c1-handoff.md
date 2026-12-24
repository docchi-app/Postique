# first-user-c1 handoff (branch fix/first-user-c1)

Done: 1 (B#1/B3#1 warning in Share), 2 (B3 hints), 3 (B#6), 4 (B3#3), 5 (B#2), 6 (B#3), 8 (B3#6).
**Not done (context limit):** 7 (B#10, B3#9 item labels and counts, empty boxes on Reel) and 9 (B3#7, B3#8 Festival Words order and Greeting chip). Not reproduced, no code touched.

- `src/creator/missing.ts` holds the rules. Holes covered: before/after photo; offer with no number and no "what it covers"; price list with no rows; New in, Back in stock, Product reel, Festival, Customer love with an item photo missing; Festival with no greeting. A Reel's spare spots do not count.
- `src/ui/Editor.tsx` was touched (one effect before `tapSlot`, one import): it opens the box or field the button names.
- The Today card's Share sheet shows the line with no button (no editor under it).
- B#6: `ba-feed45.json` got `tailWhen: wa`, so the whole last page is left out with no number, the user's own last-page words included.
- Offer hints come from `strings-b2.ts` W through `compile.ts` (the doc placeholders for `big` and `ends` are no longer shown).
- On a Post with a Status lead, Status stays Video while Save is a photo; the Save tile then reads "Photo · To phone".
- `qa/creator-share.mjs`: its offer seed now has a number.

Checks: `qa/first-user-c1.mjs` all ok after. tsc, web and native builds, creator-check, drafts 185/185, undo ok. creator-share 95/96, the one failure was the Save tile text, fixed after that run and the suite not re-run.
Not checked: fail-before run on main (timed out), real phone, 390 and 360 pictures of every fix (four looked at, partly from before the last two edits).
