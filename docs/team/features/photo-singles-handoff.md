# Handoff: six single posts for "Start with your photos" (feat/photo-singles)
Pictures: branch `design/photo-singles`, `mockups/photo-singles/` (README there). The owner has not seen them yet; about 4 of 6 are expected to stay.

| id | holds | idea |
|---|---|---|
| d-round-again | 1 | one handwritten sentence runs round the photo and leads back to its start |
| d-right-here | 1 | a huge "here" stands behind the photo, which runs off the page |
| d-look-again | 1 | the photo, then itself at half the size again and again, down to nothing |
| d-this-and-this | 2 | two photos off opposite corners; "this," and "and this" fill the other two |
| d-open-book | 2 | a photo book open on cloth: one photo fills a page, one is small beside the words |
| d-both-kept | 2 | both photos printed in black and white on a long till receipt |

## What changed in code
- One slide was already allowed by the format, `compileDesign` and `defineSeq`: nothing changed there.
- `rank.ts` `seqFor`: a single post is offered only for exactly as many photos as it has spots (before: 1 spot was also offered for 2, 2 spots for 3 and 4).
- `pull.ts` `roomOf`: a word turned a quarter gets a turned room; a Hindi word `under` a print with `hindi` below 1 needs less room above. `parts.ts`: that word is lifted by its own smaller size. No live design uses either.
- `templates/designs/index.ts`: `WAITING` holds the six. Nothing in the app reads it, so they are not on Home, in Trending or in notices, and are not in the built bundle. `check.mjs` checks them too.
- `qa/design-engine/singles.mjs`: pictures of a design with any set of photos, the app's face finder run on them.

## Switch on (after the owner's yes)
1. In `src/templates/designs/index.ts` move the kept ones from `WAITING` to `LIVE`; delete the JSON of the dropped ones.
2. `node qa/design-engine/check.mjs --add`, commit `live.json`. From then on spots and word keys are frozen.
3. `node scripts/trending-ids.mjs` and `node qa/notify-ids.mjs`, commit what they write; look that no "new template" notice goes out unless wanted.
4. For a Home card as well, add a row in `src/ui/homeSplit.ts`. Without it they are reached only from the person's photos.
5. `arrange.test.mjs` expects 14 designs (`each`) and all six in `WAITING`: update both; its rules were written for carousels and have not been run on live singles.

## Checked
tsc, vite build, check.mjs (14 live, 6 waiting), arrange.test (17 pass, one new for 1 and 2 photos), old.mjs against main: 126 rows, 0 differ.
judge.mjs: no fault for faces, contrast or crops. Four are stopped by the lookalike rule (below 0.50): look-again 0.36 to w5-over, open-book 0.47 to d-since-1987, round-again 0.48 to w5-contact, this-and-this 0.49 to d-two-cities.
The rule compares them with carousels; I did not compare the pictures side by side. The lead or owner should.

## Weak spots
- A wide group in an upright spot (round-again, first spot of this-and-this, small spot of open-book) loses the people at its ends. look-again and both-kept keep most of a wide photo.
- An upright photo of people from behind, in a wide spot, can lose the lower person: no face is found, so the top is kept.
- right-here in Hindi: the word stands above the photo, not behind it.
- The DA's logic document (da/photo-logic) has the same rule (spots = photos). Its M5 asks for a mark on single posts: `tpl.seq.max === 1` already tells them apart and `spotsOf` works for them. Singles before carousels (M5) is not built here.

## After the owner's answer (feat/swp-singles)
- Live: right-here, look-again, this-and-this, open-book, both-kept. Not on Home, no notice. Their ids are in `worker/ids.json`, `first-seen.json` and `live.json`: spots and word keys are frozen.
- Tests now run with the live singles: arrange 24, pages 7, line 6, again 6, plain.mjs 521 checks, choose-faults 15. old.mjs against the tree before: 126 carousel rows the same, 15 new rows for the singles.
- d-round-again was made anew, in two versions, both in `WAITING`; the owner picks one, delete the other. Pictures: branch `design/swp-singles`, `mockups/swp-singles/`.
  - `d-round-again` (A): "more / of this / more / of this" in heavy letters is the frame, and never ends.
  - `d-round-again-b` (B): "oh, and ( photo )": the photo stands in giant brackets and ends the sentence.
- judge.mjs stops both on one rule: photos cover 28% (A) and 26% (B) of the slide, it wants 40%. Large letters were asked for, so this was left; the rule was not changed. Lookalike is a warning only (0.55 both).
- The brackets of B are words, so a person can edit them in the app.

## Both "Round again" versions to LIVE (feat/swp-round): unfinished, handed over at the context limit
The owner wants both live, after their weak points are fixed. **Nothing is in LIVE yet.** Names: A "Round again" / "थोड़ा और", B "Oh, and" / "और हाँ".

**Engine, all optional fields, no live design uses them** (old.mjs not run yet to prove it):
- `wide` on a photo or word: other places when the photo is 1.15 times as wide as tall or more. Single posts only (`widened` in parts.ts, chosen in `settle` in compile.ts). The validator checks both sets of places.
- `ink: [up, down]` on a word: the real letters stay within this above and below the baseline, or the word gets smaller. `hindiY`: Hindi baseline lower by this. `hindi` may go to 1.5.

**Seen in pictures so far**
- A: for a wide photo a closed frame, photo 220 x 204 (28 %); for others a photo of 228 x 264 (37 %, was 196 x 236). A 3:2 group keeps 72 % of its width. English looks right in both.
- A in Hindi: the same two phrases, places swapped ("और भी" above and below, "यही सब" at the sides). Fills well on a wide photo; on a tall photo the sides still leave gaps.
- B: photo 224 x 204 (28 %, was 26 %). English unchanged.

**Still wrong**
1. `ink` is too strict below: a short word with a tail ("Joy", "my guys") becomes tiny, long Hindi (हमेशा और भी ज़्यादा) too. Give more room below, or move the baseline away from the photo for such words instead of shrinking.
2. B in Hindi: "हाँ," is still clearly smaller than "और". Its limit is the ink below (ह reaches down). Raise its baseline or start the photo lower.
3. A in Hindi on a tall photo: gaps at the sides.
4. The bracket tips of B still touch the corners of the photo. Not checked against a face in a corner.
5. Not tried: words wrapped on two lines, other type styles, a crowd of six or more.

**Then**: judge.mjs exception for these two ids only (28 to 37 %, rule 40 %), LIVE + `check.mjs --add` + trending-ids + notify-ids, the counts in arrange.test, swp-home.mjs near line 85 (by reading, StartPhotos.tsx says "few" only when photos opened but no design fits, so one photo should open a post now; not run), all checks of the brief, pictures to `design/swp-round`.
**Tools**: `node qa/design-engine/own.mjs <out> 1 "name|design.json|photo.jpg or sample:id|en or hindi|{\"top\":\"typed words\"}"`. Pixabay ids used: group 6650524, 3575167; face 2306831, 8993222; tall 7679397, 2601942; place 5439227. Its picture host answers 429 unless asked about 3 s apart, with `largeImageURL`.
**Run so far**: tsc and check.mjs only (see the commit message).
