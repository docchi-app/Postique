# Carousels for many photos (17 to 20)
Lead 17, 30 Dec 2026. On the list since D-130. New designs: nothing goes live before the owner has seen the pictures and said yes.

## Why
A person can pick up to 20 photos. "Start with photos" offers a design only when it has room for at least half of them (`pages.ts`, `fits`). Counted today on the code, carousels with neutral words only:

| Photos picked | 4 to 8 | 9 to 10 | 11 to 12 | 13 to 16 | 17 to 18 | 19 to 20 |
|---|---|---|---|---|---|---|
| Designs offered | 16 or 17 | 15 | 11 | 7 | 3 | 1 |

Only December kept has many spots (19, nine of them tiny in one contact sheet). Every other design has 4 to 9. With 18 photos the other two offered designs leave half the photos out.

## Aim
- With 17 to 20 photos: at least 3 designs offered, and at least 3 that show 17 photos or more.
- Every photo is large enough to know a face in it: no spot under 100 x 100 of the 360 x 450 slide, except at most 4 in a design (never under 80 wide).
- The same designs still look good with 10 to 12 photos, when pages are taken out.
- `pages.ts`, `rank.ts` and `arrange.ts` are not changed. If the designs can't be made to work without that, stop and tell the lead.

## Three ideas (rough first, then the best are finished)
All: 8 slides (cover, 6 middle, end), 18 to 20 spots, photos first, words on at most 3 slides (D-127), English and Hinglish, neutral words, `keepTop`, no white prints, no drawn props, no jokes. Every slide has a different layout and one photo clearly larger than the rest.

| Id | Idea | Photo shape | Ground |
|---|---|---|---|
| d-all-of-it | **A wall that keeps going.** Two rows of photos of unlike widths, thin even gaps, edge to edge; the split between the rows moves up and down from slide to slide. Twice the wall opens for one full-height photo. Photo edges fall on the slide joins, except for one wide photo that crosses. | borderless cells | none, warm off-white in the gaps |
| d-one-then-many | **Loud, then quiet.** One photo fills a slide; the next slide holds four or five smaller ones with a lot of air, each time in another arrangement; then full again. | full page, then small borderless | near black |
| d-between-the-big-ones | **Small ones lying over the big one.** Each slide has one big photo, off to one side and running over the join, with two or three small ones overlapping its quiet corner, slightly turned. | borderless, light shadow | one calm colour |

What must not happen: What we ate again (thin-line grid, food), Roll 3 again (black film strip), Everyone stayed again (white prints over a blurred photo), December kept again (contact sheet, numbers).

## Steps
1. **Rough round:** all three as JSON in `qa/design-engine/designs/`, drawn with `show.mjs`, people as samples (registry photos only, D-107). Look at each strip and each slide at 390 wide. Drop or redraw what looks weak. A design that repeats an older one is dropped, not adjusted.
2. **Finish** those that hold up (at least two). `check.mjs` and `judge.mjs` clean, `joins.mjs` no worse than main.
3. **Real photos test:** the faces test sets (`faces0`, `faces18`) with 10, 12, 17, 18 and 20 photos. Per design: photos shown, left out, shown twice; faces hidden, cut, on a join (`hidden.mjs`). A face covered by a small photo in d-between-the-big-ones is a fault: measure it.
4. **Offered table** as above, before and after, for 1 to 20 photos. For 1 to 16 no old design may leave the list.
5. **Speed:** time to arrange 20 photos per design on this machine, next to December kept. Slower than twice December kept: tell the lead.
6. **Register hidden:** `designs/index.ts` and the `RETIRED` line, worker ids, first-seen, notify ids, `live.json`, as `faces-handoff.md` describes. A short description each for the template page goes into the handoff, not into `templateAbout.ts` (the build refuses hidden ids).
7. **Pictures for the owner:** per design one sheet: samples on top, 18 real-test photos below. In `docs/team/features/big-sets-pictures/`.

## Done when
Build, `arrange.test`, `test:trending`, notify ids, `check.mjs`, `judge.mjs` pass; `old.mjs` shows only new ids differing; the aim's numbers are met or the shortfall is written down plainly.
The owner then picks from the pictures.
