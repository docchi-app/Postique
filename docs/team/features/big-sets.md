# Carousels for many photos (17 to 20)
Lead 17, 30 Dec 2026. Version 2, after the Plan DA. On the list since D-130. New designs: nothing goes live before the owner has seen the pictures and said yes.

## Why
A person can pick up to 20 photos. "Start with photos" offers a design only when it has room for at least half of them (`pages.ts`, `fits`). Counted today on the code, carousels with neutral words only:

| Photos picked | 4 to 8 | 9 to 10 | 11 to 12 | 13 to 16 | 17 to 18 | 19 to 20 |
|---|---|---|---|---|---|---|
| Designs offered | 16 or 17 | 15 | 11 | 7 | 3 | 1 |

Only December kept has many spots (19, nine of them tiny in one contact sheet). Every other design has 4 to 9. With 18 photos the other two offered designs leave half the photos out.

## Aim
- With 17 to 20 photos: at least 3 designs that show 17 photos or more: December kept and **two** new ones. At 19 and 20 photos, 18 spots leave 1 or 2 photos out: accepted.
- Every photo is large enough to know a face in it: no spot narrower than 120 or flatter than 2:1 on the 360 x 450 slide. December's tiny cells are what we do not want.
- The same designs still look good with 10 to 12 photos, when pages are taken out.
- `pages.ts`, `rank.ts` and `arrange.ts` are not changed. If the designs can't be made to work without that, stop and tell the lead.

## Three ideas (rough first, then the best two or three are finished)
All: 8 slides (cover, 6 middle, end), 18 spots, photos first, words on at most 3 slides (D-127), `"about": "any"` only for a design with no words (without it a wordless design is never offered); a design with words needs `plain` on every word instead, and `plainName`, `"keepTop": true`, `"pulledClear": true`, neutral words in `en`, `hinglish` and `hindi` (`hindi` repeats the Latin text, D-124). No white prints, no drawn props, no jokes. Every slide has a different layout and one photo clearly larger than the rest. The judge calls two wordless designs on flat grounds lookalikes: give each its own kind of ground, or one of them a small title.

| Id | Idea | Ground |
|---|---|---|
| d-all-of-it | **A wall that keeps going.** Borderless photos edge to edge with thin gaps. Each column splits at its own height, so no two photos share both top and bottom, or both left and right. A photo crosses every join by at least 12. Photos run exactly to the slide edge or stay 12 clear of it. The largest photo of a slide is by turns at least 60 % and at most 40 % of it. | warm off-white in the gaps |
| d-one-then-many | **Loud, then quiet.** A slide with one big photo, then one with three to five smaller ones and a lot of air, each time arranged differently. At most two slides are covered edge to edge; the other loud photos fill 60 to 90 %, each open on another side. At every join the loud photo runs into the quiet slide, or a quiet one crosses. | deep green or clay, not black (Roll 3) |
| d-what-was-around-it | **The big one, and what was around it.** A large borderless photo runs over a join: nearly all of one slide and about 40 % of the next. Beside it, never on it, one or two smaller photos with air. Side and heights change each time. No overlap, no turning. | one calm colour |

Dropped: small photos lying over a big one (`d-between-the-big-ones`). It repeats Photo on photo and Prints on photos, and overlap hides the most faces when the photos are unknown.

Spots per slide:

| Idea | Cover, middle, end | `needs` pairs (middle slides, both ways) |
|---|---|---|
| d-all-of-it | 2, 3 1 4 3 1 3, 1 | 1+2, 4+5 |
| d-one-then-many | 1, 3 1 4 1 5 1, 2 | 1+2, 3+4, 5+6 |
| d-what-was-around-it | 1, 3 2 3 2 3 2, 2 | none |

A page with one full photo and its partner name **each other** in `needs`: without that the one-photo page, the best one, is the first to be taken out.

What must not happen: What we ate again (thin-line grid, food), Roll 3 again (black film strip), Everyone stayed again (white prints over a blurred photo), December kept again (contact sheet, numbers).

## Steps (in this order: later ones can't run before the earlier)
Start from `feat/oad-b` (it has `hidden.mjs`).
1. **Spots first.** Stand-in designs with the counts above: print the first three `pageSets` for 5 to 20 photos. Two full pages in a row or a lost best page: change the counts before drawing.
2. **Rough round:** all three as JSON in `qa/design-engine/designs/`, drawn with `show.mjs`, people as samples (registry photos only, D-107). Look at each strip and each slide at 390 wide. A design that repeats an older one is dropped, not adjusted. At least two go on.
3. **Finish.** `check.mjs` and `judge.mjs` clean **before** the id enters `live.json` (live ids skip some rules, so a pass after that proves nothing). `joins.mjs` no worse than main.
4. **Register hidden:** `designs/index.ts` (`LIVE`) and `RETIRED`, worker ids, first-seen, notify ids, `live.json`, `DESIGNS.length` in `arrange.test`, as `faces-handoff.md` describes. A short description each for the template page goes into the handoff, not into `templateAbout.ts` (the build refuses hidden ids).
5. **Real photos.** `hidden.mjs` for the full design (it fills every spot in the picked order, so it can't show fewer photos). For 10, 12, 17, 18 and 20 photos a small script that runs `rankOne` and draws the result. Per design: photos shown, left out, shown twice; faces hidden, cut, on a join.
6. **Who comes first.** Hidden designs are not in `OFFERED`: add them by hand in the script. For 1 to 20 photos and 30 draws: first place and top three, before and after. One design first in more than half the draws at any count from 5 to 16: tell the lead.
7. **Speed:** `rankOne` with 20 photos that have faces: aim 0.35 s on this machine, stop at 0.6 s and tell the lead. (The app gives up after 10 s of silence and a cheap phone is about six times slower.)
8. **Pictures for the owner:** per design one sheet: samples on top, 18 real-test photos below. In `docs/team/features/big-sets-pictures/`.

## Done when
Build, `arrange.test`, `test:trending`, notify ids, `check.mjs`, `judge.mjs` pass; `old.mjs` shows only new ids differing; the aim's numbers are met or the shortfall is written down plainly.
The owner then picks from the pictures. When they go live: recheck the exact counts in `arrange.test` (P5).
