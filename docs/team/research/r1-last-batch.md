# R1 last batch: review of 83bff5e1..924ac43f (src)

**Verdict: not ready for the owner's phone test until B1 is fixed or accepted.** Nothing else tested blocks it.

## BLOCKING
- **B1 Customer love: the chat header stays in the saved file when the screenshot was trimmed to near square.**
  Steps: a 1080 px wide screenshot that still has its name bar, bottom trimmed to height/width 1.19 or less; Customer love, Post; save.
  Test band at 10% to 28% of the width (where a name bar sits), header-coloured px in the 270 px wide export:
  0.8 = 7179, 1.0 = 4935, 1.1 = 4105, 1.19 = 3491, 1.25 = 0.
  Cause: `src/engine/doc/photofx.ts:33` cuts by width only from `TALL` = 1.2 (line 17); below that only `crop.top` applies.
  The comment there makes this a choice, and the old limit was 1.6, so this batch narrows the hole; it does not create it.
  Ways out: detect the bar, ask the person, or have the owner accept it. Lowering TALL also cuts pictures already trimmed to the bubbles.

## SHOULD
- None confirmed.

## LATER
- `src/templates/wave1/beforeafter.ts` Split in half: the tap/crop cell is half width (`splitCells`), but the photo is drawn at full
  width and then clipped, so a crop drag may not match what shows. From reading only.
- `src/drafts/codec.ts:299`: a Reel's saved perFrame skips the job's allowed list (any 1 to 8 passes). It is checked again on
  sharing as a Post (`share/render.ts:52`). From reading only.

## Checked and fine (exported files, no page errors)
- Before/after Reel with 1, 2, 3 pairs: Before then After, pair 1 rests revealed when it returns and on the end card. 1 pair: no
  second reveal. Pair 3 was seen part-way through its reveal; its finish was not sampled on the sheet.
- Motion None with 2 pairs, the second with only an After: no sweep, the lone photo fills the frame.
- Words only on the second item, no photos: the Reel exports (content not looked at).
- Post, 2 per page, Two columns: via Reel, saved, reopened, back to Post; via Story and back; Reel draft shared as Post. All 0 px different
  on the first page, same number of files.
- One photo of a pair in the saved Post (Sweep, Side by side, Split, Stacked, After first; Before only and After only): it stands alone with its own label.

## Not covered (budget)
- An old saved w1-beforeafter draft was NOT run. By reading: layout ids `ba-1` and `ba-3` still exist and take the old side-by-side numbers.
- The editor preview was not opened, so preview versus file for a one-photo pair is unchecked (by reading, the editor keeps the "+" box).
- w1-beforeafter's new views, layouts.ts (Festival), long prices, Reel views on paper, Hindi, other Personal templates: not rendered.
- Real chat screenshots (B1 used a drawn test band), real phones.
