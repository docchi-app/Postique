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

## Second builder (stopped at the token limit)
Done and pushed, one commit each: last page keeps typed words with no number (Before/after, Customer love, New in); Festival Words greeting first and chosen line on screen; Reel shows filled boxes plus one "Optional", one product counts photos.
- `src/ui/Editor.tsx` touched: Last frame boxes, greeting order, Items sheet title and count.
- A new draft with no number still has no Last frame box (nothing typed, so no page). Decide if that is wanted.
Results: tsc, web and native builds ok; creator-check 1263/1263; qa/first-user-c1.mjs all ok; creator-share alone 95/96 (B1: chip y differs by 0.1 px, cause not checked); drafts 184/185 with a preview server (AC1b2 cold-start preview screenshot differs, not re-run, cause not checked).
Not done: fail-on-main run of the new sections; AC1b2 and B1 re-run on main; real phone; Share sheet and Offer hint pictures looked at (only Before/after typed page, Festival Words, item boxes).
