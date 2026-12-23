# Design engine study (2026-12-23)
Proof code: `qa/design-engine/` (throwaway, branch study/design-engine). Pictures: branch design/design-engine, `quiet-r1..r3`, `table-r1..r3`.
"Measured" = run here in desktop Chromium. Nothing was run on a phone; phone times are estimates (about 5x slower).

## Recommendation in short
Make **one new data format, `Design`**, that compiles into `defineSeq`. Do not extend the Creator doc. Lift the drawing parts of the 12 w5-* designs into a shared library. An AI session writes designs as data in the studio; the phone only ranks approved designs and places photos.

## 1. Format
**Why not the Creator doc.** `TemplateDoc` is built around shop items: `job`, item name/price, kit themes, one `body` layout repeated on every page (`doc/types.ts`, `doc/compile.ts`). A photo carousel needs a different layout per slide and parts that cross edges. Adding both would touch the validator, layouts and Creator screens for no gain. Creator stays as it is.
**Why defineSeq.** It already handles add/remove, stable slide ids, words per slide, samples, Hindi, drafts and saving. The w5 designs are already about 80% data (`page()` in strip-b, `slide()` in strip-a).

    Design { schema:1, id, paper, ink, type, slides: Slide[], names, words(en/hinglish/hindi) }
    Slide  { pattern, role: head|body|tail, loud: 0..3, photos: Pic[], words: Txt[] }
    Pic    { x,y,w,h,rot, frame, bw?, dim?, blur?, same? }   x may be <0 or run past 360
A single post = one slide. `defineSeq` accepts an empty head/tail and one body by type; not tried here, slice 1 must prove it.

**Can a layer cross a slide edge today? Yes, with two limits.**
- Slides are painted one after another, so a full-page photo on slide 3 covers a print reaching in from slide 2. Fix tried: paint in 3 passes (full photos, prints, words). About 6 lines in `seq.ts`, `passes`.
- A slide is skipped when more than 48 units off screen (`onScreen`). Reaching into the next slide is safe; reaching across two is not. Fix: `reach` per design.
- Check: 8 slides drawn alone against the same slides in the strip. 7 of 8 matched within 61 differing values; one had 401 of 648,000 (0.06%, cause not looked into).

**Add, remove, reorder.** A body keeps its id and variant, and its crossing print moves with it. The new neighbour may clash (words under a print). The pair check `joinScore` works from the boxes alone: 50 of 90 ordered pairs in the proof fit. Rule: on add/remove, if a pair fails, pull the crossing print back inside its own slide. There is no reorder in `seq.ts` today; it is a later slice.
**Old drafts.** They store a template id, `seq` and words. Keep the 12 w5-* ids and code untouched. A published design is frozen: a change to its boxes gets a new id.
**Word and photo moving.** `placed.ts` stores words per field key, but `canPlace` switches it off for all carousels, and positions are in 360-wide frame units. Work needed: allow carousels, store positions relative to the slide (key `b3.note`), clamp to that slide. Photo pan/zoom in a spot (`img.pan`) already exists; moving a photo's box does not.

## 2. Library
**Lift from w5:** print, instant print, torn edge, paper tape, paper sheet, soft shadow, foot shade, words with Hindi scaling (strip-b); caption, sideways step for words, rounded tile (strip-a); booth strip (over, album); contact frames (contact); white-line grid (gutter); gallery line (whiteroom); ribbon (ribbon).
**Lift from Creator:** the validator idea (`validate.ts`), the all-combinations check (`pairSweep.ts`), the photo-crop fields. Not its layouts: they are shop grids.
**Missing:** blurred copy of a photo as the ground (done in the proof without canvas filters, which iPhones lack), loose letters (done, splits Hindi correctly by code but not seen in Hindi), 12-photo contact page (done), sticker-size season object, cut-out person (later).

**27 patterns and joins** (✓ = drawn in the proof)
| Covers | Bodies: loud | Bodies: calm | Joins and ends |
|---|---|---|---|
| full photo, tiny title ✓ | full landscape, three words ✓ | one small photo, loose letters ✓ | print across the join ✓ |
| small photo, loose title ✓ | print on its own blur ✓ | contact sheet of 12 ✓ | booth strip across ✓ |
| contact sheet cover | print on a dark b/w photo ✓ | gallery line with a stamp print | full photo peeks in ✓ |
| two prints on paper | uneven white-line grid ✓ | wide print hanging over ✓ | one photo over two slides |
| booth strip and a word | tall photo with a small print ✓ | one tiny print, empty page | grid runs on |
| | two tilted prints ✓ | half page photo, half paper | quiet end ✓ / full photo end ✓ |
| | pile of four prints | | torn edge, or ribbon, through all |

## 3. Composer
Rules, then scored random search. It rewards contrast between neighbours, things crossing joins, at least one quiet and two loud pages, 10 to 24 photos; it rejects clashing pairs and lowers lookalikes. Same seed, same result.
| Tries | Time measured | Fitting results | Best score |
|---|---|---|---|
| 500 | 2 ms | 7 | 12.62 |
| 2,000 | 4 ms | 40 | 12.62 |
| 8,000 | 14 ms | 150 | 14.22 |
Use 8,000: roughly 70 ms on a phone. Placing the photos took about 11 ms (6,000 swaps).
Most random tries are thrown away, so choose slide by slide from pairs known to fit. **Repeats are not solved:** 18 spots with 18 photos still showed one photo twice at full size. The build needs a hard rule: no repeat while an unused photo exists.

## 4. Studio thinking
One session per batch: read taste memory → write 20 designs as JSON → render strips → judge → look at each strip → fix → keep 12. Allow **3 rounds**: round 1 here had a drawing bug and repeated photos, round 2 fixed flat joins and words on people, round 3 changed balance. Stop after 3; a design still weak is dropped.
Each design outputs: the JSON, one strip picture, one Hindi strip, one with ugly photos, judge numbers, one line on what is new. The owner sees 12 strips on one page.
The composer supplies starting points. The AI must also place parts by hand, or every batch will be the same 27 parts shuffled.

## 5. In-app thinking
**Exists:** width/height, faces from the phone's own finder where available, else the busiest point (`focus.ts`); a 2 MB face finder on good connections; 16×16 brightness grid (`luma.ts`); crop that keeps faces off joins (`joinCrop`).
**Missing:** main colour, calm areas for words, sharpness as a ranking input, near-duplicate photos, date taken. All but the date come from one small copy of the photo.
**Ranking:** for each approved design, place photos, add up crop loss, subject near a join, words on busy areas, mismatch in photo count. Show the best 6.
**Budget on a mid-range phone, after photos are open:** reading 150 ms per photo in the background; ranking 60 designs under 1 s in a worker (1,000 swaps each, then full swaps for the top 6). First suggestion within 2 s. To be measured in slice 6.

## 6. Judge
Order: biggest cover gap between slides (spread), largest page cover (big), share of joins crossed, largest empty rectangle (dead), closest pair of slides (near), strongest background colour (sat), subject cropped out (cut), subject on a join.
| Design | spread | big | joined | dead | near | sat | cut | on join |
|---|---|---|---|---|---|---|---|---|
| album | .33 | .69 | 1 | .29 | .22 | .06 | 0 | 0 |
| torn | .40 | .98 | 1 | .20 | .12 | .10 | 0 | 1 |
| tone | .31 | .88 | .40 | .33 | .20 | .16 | 0 | 0 |
| ribbon | .21 | .48 | .83 | .39 | .14 | .04 | 0 | 0 |
| magazine | .57 | 1 | .60 | .27 | .31 | .03 | 0 | 0 |
| gutter | .25 | 1 | .80 | .22 | .03 | .02 | 0 | 0 |
| over | 0 | 1 | 1 | 0 | .03 | 0 | 0 | 0 |
| contact | .38 | .76 | .83 | .29 | .11 | .02 | 0 | 0 |
| white-room | .41 | .68 | .60 | .33 | .41 | .03 | 0 | 0 |
| long-view | .04 | 1 | .67 | .03 | .03 | .12 | 0 | 1 |
| by-hand | .80 | .94 | .80 | .44 | .40 | .06 | 0 | 1 |
| inset | 0 | 1 | 1 | 0 | .06 | 0 | 0 | 0 |
| **Bad:** same box each slide | 0 | .38 | **0** | .22 | **0** | .03 | 0 | 0 |
| **Bad:** loud orange paper | .82 | 1 | .80 | .33 | .05 | **.84** | 0 | **2** |
| **Bad:** random small boxes | .09 | **.14** | **0** | **.69** | **0** | .03 | 0 | 0 |
| Proof quiet, round 3 | .84 | 1 | .57 | .36 | .02 | .12 | 0 | **2** |
| Proof table, round 3 | .77 | 1 | .67 | .36 | .04 | .06 | 0 | 0 |

**Thresholds (reject when):** joined < .40; big < .45; dead > .50; near < .02; sat > .35; cut > 0; subject on a join > 1. All 12 w5 pass; all 3 bad ones fail; quiet fails on "on join". These were set after seeing the numbers, on only 15 designs, so treat them as a start.
**Spread is not a reject rule:** over and inset score 0 and are good. Use it only for scoring.
**Not tested:** real faces. The samples show people from behind, so "subject" means the hand-set focus point. Text size, contrast and Hindi overflow need the existing 26 px and overlap checks; the proof did not run them.
**Only an eye can judge:** mood, whether photos belong together, whether empty space feels calm or unfinished, whether it feels new, whether a word fits its photo.

## 7. Taste memory
`docs/team/research/taste.jsonl`, one line per verdict:

    {"batch":"2027-01","design":"d-014","verdict":"keep|change|drop","why":"owner words","parts":["booth-join"],"about":"part|pair|photos|words|whole"}
Next batch: a dropped pair is banned; a dropped part loses score, and is retired after 3 drops; a kept part gains a little, capped so it cannot take over. "Whole" verdicts change no scores: the AI reads them as text. A quarter of each batch must use something new, or taste narrows to repeats.

## 8. Speed and size
- Size, minified and gzipped: the 14 proof patterns 1062 bytes; all of wave5 20807 bytes. 60 designs as pattern names plus small changes should add well under 40 KB. Load them as a separate file.
- Drawing a full strip at 1x: 317 ms for 8 slides, 117 ms for 7 (measured, desktop, first draw).
- Home with 60: not measured. Draw only cards near the screen, 2 slides each, keep about 12 small canvases. Ship ready-made card pictures if a mid-range phone still stutters.
- Memory: up to 24 photos in the editor. At 2048 px a 3:4 photo is about 12 MB, so 24 is near 300 MB: too much. Cap previews to the spot's size (about 1024 px, 3 MB each).
- `luma.ts` keeps only 40 photo records a frame. Fine to 24 photos with blurred copies; raise it if a design holds more.
- `seq.ts` notes a 10-slide post limit; the references run to 15. Keep 10 for now.

## 9. What could fail, and what not to build
1. **Sameness.** 27 parts shuffled look alike by batch 3. Watch: the owner says "seen this". Answer: new hand-placed parts each month.
2. **Good photos hide weak design.** Our samples are beautiful. Always judge with the ugly set too.
3. **Too few upright photos.** Crop fit makes the same tall photo win every big spot (seen in the proof).
4. **Edits break joins** after add/remove. Needs the all-pairs check on every design.
5. **Judge treated as taste.** It only removes broken ones.
**Do not build:** a blank canvas, live AI on the phone, a merge of Creator into this format, a conversion of the 12 w5 designs, a drag-and-drop design tool for us, video, cut-outs.

## Proof, honestly
- **Table (round 3) is the better one**: big photos, prints across joins, a wide print over the end. Near our weaker w5 designs, not our best. Flaws: a wide print half-hides the print before it; one page looks lopsided.
- **Quiet (round 3) is not good enough**: the sunset car fills two pages, the concert appears twice, and it lost the quiet cover that made round 1 better. The search preferred its own score over the better picture: evidence for studio eyes over a pure composer.
- Neither shows a grid, colour mood or season object. The "6 beside our 12" test is still to be passed.

## Build slices (each one builder session, about 100K tokens)
| # | Slice | Files | Needs | Accept when |
|---|---|---|---|---|
| 1 | Format, compiler, passes, validator | `src/engine/design/{types,compile,validate}.ts`, `seq.ts`, `types.ts` | – | 1-slide and 8-slide designs draw; each slide alone = strip; 12 w5 pixel-equal to before |
| 2 | Library | `src/engine/design/{parts,patterns}.ts` | 1 | 27 patterns drawn, in Hindi and with ugly photos; no word under 26 px |
| 3 | Composer and judge (studio) | `src/engine/design/{compose,fit}.ts`, `qa/design-engine/judge.ts` | 1 | no photo repeats while one is unused; same seed same result; 12 w5 pass, 6 bad ones fail; real-face photos tried |
| 4 | Studio run and review page, first 6 designs | `qa/design-engine/*`, `taste.jsonl` | 2, 3 | 6 strips beside our 12; **owner decides go or stop** |
| 5 | Move words on carousels, safe add/remove | `placed.ts`, `seq.ts`, editor | 1 | words move, survive a draft and add/remove; every pair clean |
| 6 | Photo reader and ranking in the app | `src/engine/design/{read,rank}.ts`, worker | 3, 4 | 60 designs ranked under 1 s on a real mid-range phone, offline |
| 7 | Home and picker for 60 designs, memory cap | `src/ui/*`, `photo.ts` | 4 | smooth scroll on a mid-range phone; 24 photos without a crash |
Parallel: 2 with 3; 5 beside them once 1 is merged (5 and 1 both touch `seq.ts`); 6 with 7 after the owner's go. Do not start 6 or 7 before slice 4 passes.

## Questions for the owner
1. **May the same photo appear twice when someone adds too few?** Recommend: only as a small print or its own blurred background, never big twice.
2. **Post length: stay at 10 slides or go to 15?** Recommend: 10 until the first 12 designs are approved.
3. **Which strip is closer to what you want, quiet or table?** Recommend: aim the first 6 at both, 3 each, and use your answer to weight the next batch.
