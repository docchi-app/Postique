# Faces in the older photo carousels (spec v2, 30 Dec 2026, after the Plan DA; checked again by the lead)

Problem: in the first photo carousels (`w5-*`) prints lie on top of faces and photos are cut narrow. Goal: faces show, same look and feel.
**Nothing goes live without the owner's yes on before and after pictures. Saved drafts must look exactly as they do now.**

## What v1 had wrong
Passing `near` to `cover()` is worth about 1 point: a 3:4 photo in a full slide has no spare room sideways, so a centred face cannot leave a print
that lies in the middle. Moving and shrinking the prints is worth up to 20 points. So: **layout only**. Not touched: `strip-a.ts`, `strip-b.ts`,
`crop.ts`, `place.ts`, `hidden.ts`. No `near`, no cache.

## Measured (`qa/design-engine/hidden.mjs --step 2`, lead's own run): hidden / cut / no whole face / on a join, per cent
| Design | old | numbers below |
|---|---|---|
| Inset ("Prints on photos") | 36 / 31 / 23 / 7 | 16 / 11 / 5 / 7 |
| Photo on photo | 24 / 19 / 8 / 10 | 19 / 15 / 4 / 10 |
| Long view | 25 / 13 / 12 / 14 | 21 / 10 / 8 / 12 |

A bare full-slide photo with nothing on it already loses about 14 % (groups do not fit a portrait frame), so 0 is not possible.
**Target: these numbers or better, same `--step` for old and new, no column worse than the old, and no spot worse than the old by more than 2 faces.**

## The new layout (x, y, w, h; tilt, edge, foot, everything else as today unless given)
`inset.ts`
- cover: 22,206 124x158
- a: -18,272 126x126
- b: -96,262 108x108 foot 20; 204,286 126x126 edge 8
- c: -16,272 126x126
- d: -104,270 122x122; 48,308 92x92 foot 18; 210,288 122x122
- end: -18,256 126x126

Lead's worry, seen in pictures: every print is now about the same size, in one row at the bottom, and the post goes flat; the old one had rhythm.
So start from these numbers, then bring rhythm back: different sizes (about 92 to 158), square and portrait mixed, and at least one print high up over a join
(the old `b` first print and `c` print were at the top). Measure every try; the whole design may give back at most 2 points in any column.
The cover print must not touch or crowd the title (it does at y 224 with a square), also with a two-line title. Captions (baseline 424, up to two lines) must not touch the prints.

`over.ts`: `inst` 250,300 98x124; `wideP` 222,318 150x108 (still crosses the join); `tallP` 252,304 96x124. Cover and booth strip stay.
The words on the white foot of the smaller prints must stay readable (min size) and must not be cut.

`longview.ts`: c 575 → 500; d `run(0, 145, 210, true)`; e second photo 270 → 220. All three belong together.

## Ids
`w5-inset-b`, `w5-over-b`, `w5-long-view-b`. One `make(safe: boolean)` per file gives the old and the new template: the flag only picks numbers, no copied layout.
On the branch the new ids sit in `RETIRED` (nobody sees them). After the yes the lead flips it in one commit: old ids into `RETIRED`, `REPLACED[new] = old`. Prepare that as a patch file outside the repo or as exact lines in the handoff, not as a commit.
Places: `ui/templateAbout.ts`, `ui/homeSplit.ts`, `engine/placed.ts`, `templates/retired.ts`, `templates/wave5/index.ts` (with `DRAFT_COPY`), `notify/seen.ts`, `qa/notify-known-ids.json`, `qa/design-engine/live.json`,
`worker/ids.json`, `worker/first-seen.json`, `src/creator/Intake.tsx`, `src/ui/Editor.tsx`, `qa/join-crop.mjs`, `qa/seq-saved.mjs`, `qa/design-engine/arrange.test.mjs`, `docs/team/features/template-page.md`; then grep each old id once more.
`engine/examples.ts` works by prefix, no change. `RETIRED` must stay on one line (two checks read it by regex). Every retired id must be in `qa/notify-known-ids.json`.

## Proof
1. Old ids byte-equal to main: with faces, without faces, with a moved photo (a small new script; `old.mjs` alone has no faces). `old.mjs <main checkout>` unchanged.
2. `hidden.mjs` old and new side by side, `--step 2`, default length and `--long 8`, with the per-spot list.
3. Words: a long two-line title, long captions, no words at all: nothing touches a print, nothing is cut. Also 3 and 4 photos, and the longest post.
4. Slides moved, added and removed in the editor; save and reopen gives the same picture; preview equals the saved file.
5. tsc, build, all53 at 360 and 412, drafts.mjs, same.mjs for the new ids, `npm run test:trending`, `qa/notify-ids.mjs`.
6. Pictures: old above new, same photos, whole strip, 3 sets of photos per design (one set with the app's own sample photos), no marker boxes, plus one phone-size picture of each new cover.

## Not now
- Torn: neither way helped (22/15/7 → 21/14/7). It needs a redrawn layout.
- Out all day: its slice on slide 4 (x 318, w 84) shows a quarter of a photo and the join runs through it; smallest try x 244 w 110 in the design's own JSON as `d-out-all-day-b`. The ground photo over all six slides shows only 16 % of its height on purpose: leave it out when measuring.
- Magazine, White room, Album, Gutter: layout pass later, only if the owner likes this one.
- `near` for the ground photos of Photo on photo (cover 15 → 10 of 42 faces): only if the owner wants more.
