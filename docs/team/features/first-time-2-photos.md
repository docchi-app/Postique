# Second first-time check: the photo arranging faults
Branch `fix/first-time-2-photos`. Checks: `qa/first-time-2-photos.mjs` (dev server, about 45 s), `arrange.test.mjs`, `line.test.mjs`.

## 1. A nearly black photo was shown big, "so a clearer one is shown big"
- Cause: it did count as poor ('dark': mean brightness under 0.05), but a poor photo on any cover print is a fault and in a big print only when it is the largest. So it left a small cover print for a big one.
- Also: 'dark' by the mean called 8 of the 145 samples poor (candles, lamps, neon, night).
- Fix: 'dark' = the brightest 2 in 100 pixels (of the 32×32 copy already read) under 64 of 255. No soft or dark photo goes from a small print or the tray to a large one (the one print on a cover is not "small"). Row 7 only when the photo now in that big spot is sharp, light and has pixels enough for it, else row 9. Stored drafts are not arranged again.
- Measured (samples poor, old mean / new): as they are 8 / 0 · at 0.6 brightness 38 / 2 · 0.45: 83 / 7 · 0.35: 130 / 31 · 0.25: 145 / 141 · 0.18 and darker: all / all. Lowest of the 145 as they are: 95.

## 2. Photos repeated, the line said only "moved for a better fit"
- Cause: rows 4 to 9 came before row 11. Fix: order 1, 2, 3, 10, 11, 4 to 9, 12. One check stated the old order (`line.test.mjs`, "pairs of rows").
- Ranking unchanged. A design that leaves no photo out and shows one twice still beats a faultless one without repeats that leaves a photo out (share left out comes before repeats).

## 3. "Another design" dropped a typed title
- Cause: words went only to the next design, which may have no such field. Fix: the editor keeps the typed words by key while it is open (not stored). What the post shows wins: a new word, or none (Undo). A typed word still opens a new draft.
- One older check now fails and was left as it is (lead's call): `swp-stuck.mjs`, "count 10, the open one and 1 other saved: after coming back every press works". It passed because the typed words were gone by then. Now the post still shows them, so a press needs a new draft and, with no room, says the drafts are full.

## 4. A photo placed by hand in the moment of "Check again"
- Confirmed (also "Arrange again"): the change was applied over an edit not yet redrawn, and one photo was in no slot and not spare. Fix: both change only the post their answer was worked out for.

## 5. An added slide repeats slide 2's words (not built)
- Words of added slide k come from the design's middle slide k, then round again (`compile.ts` `rows`), unless the design has an `added` list (`sold-by-noon`, `roll-3`). `sea-line(-b)` have none, so the 7th middle slide says what the first says.
- Smallest way: give the two designs an `added` list (their files are frozen: owner's yes). Stored drafts keep their own words; an already added 7th slide would then count as typed.

## 6. "Arrange again" fills the hole left by a removed photo (not built)
- A removed photo leaves the spot empty and nothing records that it should stay so; `again.ts` fills every spot nobody holds, with a repeat when photos are fewer.
- Smallest: grey the button while a spot is empty. Keeping the hole and the button: `arrange` must take "this spot stays empty" (it needs a photo in every spot today). Shortening the post: drop a slide only when all its spots are empty; choosing pages anew breaks "pages are fixed once open".

## Seen, not changed
- A very small photo (120 px) is not "poor", so it can be shown big with the "!" badge. Only row 7 minds its size.
