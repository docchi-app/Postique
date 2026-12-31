# Review: long words (branch `join/long-words`, commit 8f4b9d6)

**Verdict: FAIL, and not finished.** Two must-fix findings. Jobs 1, 2 and 3 are done; jobs 4 to 7 were not started
(the reviewer reached its token limit). A second session has to do them before a merge.

## Must fix
1. **Trip ticket redraws words that were whole on main.** `runsOver` (`src/templates/ticket.ts:29`) compares with the line's own width
   (Place 268, Passenger/Date/Seat 130). The ticket has free room past that: Place starts at 44 and the ticket ends at 332; Passenger and Seat
   start at 44 and the next column at 194. On main, words that go a little past their width are still whole and touch nothing. Here they
   jump to two lines, so a saved draft with such words looks different.
   - Steps: Trip ticket, Original style, all other words as they come. Type one of these; compare with main.

   | Field | Words | Main: one line, whole | This branch: two lines |
   |---|---|---|---|
   | Place | Bhubaneswar and Puri | size 30, ends at 315 of 332 | size 33.3 |
   | Place | Rishikesh and Haridwar | size 30, ends at 330 of 332 (nearly at the edge) | size 33.3 |
   | Passenger | Mummy Papa aur poori gang | size 10, ends at 177 of 194 | size 14 |
   | Seat | Whichever one has a window | size 10, ends at 180 of 194 | size 14 |

   - Proof: different pixels, different line boxes, and seen by eye in side by side pictures. 30 everyday words tried in Original, Poster,
     Handwritten and Rounded: these 4 only, all in Original. From/To were not tried.
   - Why the checks missed it: `qa/long-words-ticket.mjs` uses the same widths (`FIELDS.w`) to decide what "fitted", so it counts these as too long.
   - The new look is arguably nicer. If the lead reads "ran over" as "past its own margin", this is a decision for the owner, not a bug.

2. **Trip ticket, Place, Hindi: the words flip between one and two lines while typing** (against AC4: one step to two lines only).
   - Steps: Original style, type तिरुवनंतपुरम और कन्याकुमारी in Place, letter by letter. After कन्याकु: two lines at 29.5. After the next letter
     (म): one line at 28. Then one line at 26.3. After र: two lines again at 26. Main stays on one line at 30 (and runs off the ticket).
   - Proof: `ONLY=typing node qa/long-words-ticket.mjs ../main-wt` is red both times I ran it ("2 steps to more lines"); a separate script
     gave the sizes above, the same in two rounds. The feature file reports 0 typing failures, but says that after the last change
     (Place block 76 to 68 high) only frames were rerun, not typing. That change is the likely cause; I did not test it.

## Small
3. `qa/long-words-ticket.mjs` is not steady. ONLY=label gave 6 "pixels changed" once, then 0 on the same code; main against main (`SAME=1`)
   gave 4 of the same kind. The feature file says main against main shows no pixel differences: not so for label.
4. The same tool tries typed line breaks only on Place and Passenger. Reading the code: the other four do not take Enter, so no fault there.

## Was there before (main draws the same)
5. Just one photo and Sold by noon: a long line with a typed Enter ("Goa trip with the whole", Enter, "gang and friends") sits on the photo's
   edge on several slides, and on Sold by noon's last slide the two texts nearly touch. It was not cut on main, so it keeps main's look.

## What ran
- **Job 1.** Read the diff of `src`. No fault found in: the ink cache key (`floor` and `up` added, nothing dropped), the `shrinkLog` reset, `ink`
  with `up` (no design has both on one word). Just one photo and Sold by noon: 16 kinds of words in all fields at once (empty, spaces, emoji,
  own "…", double and no-break spaces, typed breaks, one 39 letter word, Hindi, mixed) x 10 styles = 320 cases. Nothing cut, nothing changed
  that main drew whole, nothing newly under 26 px. The check can fail: main cuts up to 9 of 9 lines in the same cases. Three of the word kinds
  looked at by eye in Original.
- **Job 2: pass.** All 45 other designs (Round again with `ink`, `apart`, `hang`; Look again, Out all day, Still up with `up`), 19 cases each,
  4 type styles, English and Hindi: 855 pictures, 0 different from main. One differed at first and was the same after a fresh redraw.
- **Job 3.** handwritten: 74 same, 18 long, 0 failures. label: 0 failures on the rerun (42 same, 50 long). typing: RED twice, finding 2 (Original, Handwritten, Poster typed).

## Not run
- Job 4: the hint, the ring and the feel of typing at 390x844 and 360x800.
- Job 5: "Another design" with long words.
- Job 6: saved pictures and the Trip ticket video.
- Job 7: old drafts opened in the app. Finding 1 says a draft with such words will differ; it was shown on drawn frames, not on a stored draft.
- From/To in the range of finding 1; a real phone.
