# Final re-check: feat/creator-r1-fix3 @ dda6ce1 (changes since 2b903a25)

**Verdict: not yet. One BLOCKING privacy item, small to fix.** The first review's five fixes hold in what was checked.
**This re-check is incomplete:** the token budget ran out before the pair-view contact sheet finished, so no pair view was looked at (see Not covered).
"RUN" = reproduced in Chromium with the real draft, format-switch and export code. "TRACED" = code read only.

## BLOCKING

### N1. A chat header can still reach the exported Customer love picture (RUN, synthetic screenshots)
- Where: `src/engine/doc/photofx.ts:32` (the wider header cut applies only at height / width >= 1.6, and is 30% of the width) together with the new default crop
  `src/creator/draft.ts:94` and `freshCrop` in `src/ui/Editor.tsx:69` ('top', so whatever is left of the header is kept in the picture).
- Steps: white 1080 px wide picture with a solid magenta bar as the header, Customer love Post, one card, export, count magenta pixels at 270 px wide.

| Height / width | Header, share of width | Left with crop Top (the default) | Left with crop Centre |
|---|---|---|---|
| 2.22, 2.0, 1.78, 4.0 | 27% | 0 | 0 |
| 2.22 and 1.78 | 31% | 232 | 0 |
| 1.59 | 27% | 2088 | 0 |
| 1.5 | 27% | 2385 | 0 |
| 1.33 | 20% | 1053 | 2 |
| 1.33 | 12% | 0 | 0 |

- Real case: the person trims the bottom of a screenshot before adding it. It is now shorter than 1.6, only the top 12% is cut, and the lower part of the name / number bar stays.
- The preview uses the same crop, so the person can see it. How often a real header passes 30% of the width was not measured.
- Fix direction: apply the width-based cut at every shape (or let the person say "already trimmed"), with a little more than 30%. Add a pixel test at 1.5 and 1.59.

## SHOULD

### N2. Looking at the Reel turns a 2-pairs-per-page Post into 1 per page (RUN)
- Where: `src/creator/panels/format.ts:67`: the Reel allows only 1, and that 1 is stored in `creator.perFrame`.
- Steps: Before/after Post, 2 pairs, 2 per page, Two columns. Switch to Reel, then back to Post: per page is 1, so one page has become two. The layout choice itself is kept.
- Fix direction: keep the person's number and clamp it only when drawing.

### N3. A lone photo's label can sit in the middle of the photo (TRACED)
- Where: `src/engine/doc/pairLayouts.ts:137`: `soloPairs` grows the photo to the whole area but leaves the label where its half was.
- Case: only the After photo, layout Top and bottom or Two columns: the After label stays at the old lower half, about mid-height, where a face can be. Split and Side by side: it sits right of centre at the top.
- Fix direction: move the remaining label to the grown photo's own corner. Look at it before deciding how much it matters.

## LATER
- N4 (TRACED) A Post pair with both photos missing still exports two blurred stand-ins with labels: `src/engine/doc/pairLayouts.ts:124` treats it as whole.
- N5 (TRACED) The Recent filter for chat screenshots starts at 1.9 (`src/creator/kitDb.ts:161`); a 9:16 screenshot (1.78) stored by an earlier build is still offered.
- N6 (TRACED) A Post with 4 pairs shared as a Reel shows 3. The 4th is kept in the draft; whether the person is told was not checked.

## The first review's five items
- **B1** TRACED: the stand-in carries `fill`, and the Reel filter in `compile.ts` ignores it, so preview and export choose the same items. No new export was made here.
- **B2** RUN: 4 pairs reordered, and 3 pairs with one removed: every name and price stays with its photo in the Reel and back in the Post; removed items' words are dropped. Product Reel (3 products, reordered) too.
- **S1** TRACED: the song is kept on every switch.
- **S2** RUN: 4 pairs to Reel and back keeps all 8 photos and words, also after saving and reopening in the Reel, and with pair 3's photos cleared.
- **S3** TRACED: the reveal runs on the beat clock, once per pair for 1, 2 and 3 pairs, and rests on the end card. Not watched in a video.

## Personal templates (TRACED)
- Old w1-beforeafter drafts: layout ids `ba-1` and `ba-3` still exist with the same boxes, so the view stays. No old draft was opened.
- Not on the intended list: `grain()` in `src/engine/draw.ts:241` is now seeded. It is shared, so every Personal template with grain changes from random per session to one fixed pattern. Looks harmless.
- The credits text also changed (it now mentions photos under another licence).

## Not covered (needs a look before or during the owner test)
- Every pair view on Post and Reel with long Hindi heading, name and price; labels and price against faces and safe zones.
- 2 pairs per page with one photo missing, as pixels; page number colour on Split; the reveal and end card in an exported video.
- Hide name line on real chat screenshots; Customer love Status and motion clip.
