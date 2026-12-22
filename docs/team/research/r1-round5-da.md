# R1 owner round 5: Plan DA
Checked against feat/creator-r1-fix3 (90cdf60) by reading the code. **NOT DONE (token budget): no renders or mocks were made, no festival day was checked on the web.**
The S2/S4 boxes are arithmetic from the layout code and nobody has looked at them. The festival days are from memory. Both have a gate below.

## Verdicts
| Part | Verdict | Why |
|---|---|---|
| S1 | CHANGE the flag | `preview` is also true in the Preview sheet (Editor.tsx:2690), draft thumbs (drafts/snap.ts:29) and Home cards (cardThumb.ts:47). The owner would still see the knob there. |
| S2 | CHANGE boxes | "Two on top, three below" cannot hold words: below y 730 the third column has x 712..880 = 168 px. |
| S3 | CUT to one control | Moving the cut also moves the fixed blur strip, so the second slider is not needed. |
| S4 | KEEP, one shared rule | Words under a photo do not shrink with a short area, photos do (`slotsOf`, layouts.ts). |
| S5 | KEEP, days gated | Table is small; the days need two sources each before merge. |

## MUST
1. **S1: draw the knob only when `htmlChips` is true** (set only for the editor canvas, Editor.tsx:1687). `drawSweep` is the one place that paints it (pairSweep.ts, last block): keep the 4 px line, skip circle + arrows. Covers export, share, Preview sheet, drafts, Home.
2. **S2: 5 products = three on top, two below** (boxes below). The top row's words end at y 718, above the rail. Also `beatWord` for "2+" sits at y 1294..1374, inside the new block: hide it on the all-products end screen.
3. **S3: one stepper, no sliders**: "Cut the top  −  +  Reset", 3% of the picture per tap, live. Keep one switch, "Blur the first line". `fxImg` caps the top cut at 30% today: the manual value needs its own cap (45%).
4. **S3: bound the `fxImg` cache.** It keeps one full-size canvas per crop value per photo and never drops any; a 1080x2400 screenshot is about 10 MB each. Keep the last 2 values per photo. The manual cut must be in the cache key.
5. **S2/S4/S5 gates before merge**: contact sheets seen by the lead for both arrangements; two web sources per festival day written in the file.

## SHOULD
- S3: the auto cut has a real hole under 1.2: it takes 12% of the HEIGHT, so a square crop loses only 12% of its width, less than a typical name bar. Show the stepper hint there (AC12).
- S3: save the cut as an optional per-slot array beside `crop` in the draft (codec.ts:82, 137, 264). Absent = automatic, so old drafts need no migration. Reorder, remove, undo, spare photos and format switch must move it with `crop`; replace clears it.
- S4: put the rule behind a layer flag (`fill: true`) so Offer and other docs do not move. Add the flag to types.ts and validate.ts if it rejects it.
- S5: put the days in a new file. The header of festivals.ts says "no dates" and must be reworded: days pick the greeting and are never printed.

## LATER
- Better header guess. Idea, UNTESTED: between the automatic cut and 45% of the width, look for a full-width row where the colour changes across most columns (end of a pinned-message or business bar) and use max(today, found). Instagram DM and blurred iPhone headers may have no such edge. Only for newly added photos. Needs about 20 real screenshots before it is trusted.
- Dragging the cut line on the photo; blurring several sender names in a group chat.

## CUT to stay small
Blur slider; AC15's Before/after Reel views (measure, list, next release). New in / Restock / Offer only if the shared rule fixes them without new boxes.

## S2 boxes (reel916, WhatsApp line on; x, y, w, h). Words right of centre stop at x 880.
| n | Photos | Name (2 lines, max 40, min 28) | Price (h 48) |
|---|---|---|---|
| 2 | 72,320,456,870 · 552,320,456,870 | 72,1204,456,92 · 552,1204,328,92 | y 1304 |
| 3 | 72,320,936,430 · 72,850,456,340 · 552,850,456,340 | 72,764,560,66 · 72,1204,456,92 · 552,1204,328,92 | first: right edge 880, y 764 · others y 1304 |
| 4 | x 72 / 552, y 320 and 844, 456x352 | same x, y 684 and 1208, w 456 / 328, h 84 | y 772 and 1296 |
| 5 | x 72 / 392 / 712, y 320, 296x250 · x 72 / 552, y 744, 456x446 | y 582, w 296, h 84 · y 1204, w 456 / 328, h 92 | y 670 · y 1304 |

No WhatsApp number: 2 and 5 = bottom photos 110 taller, their words 110 lower; 3 and 4 = each photo row 55 taller, everything below moves down.
- 2: side by side beats the spec's two wide rows: a 936 px wide row leaves a photo about 2.4:1, which cuts portrait product shots hard.
- Mock against (B): 2 = zigzag (photo 540x518, words beside); 3 = three rows (photo 440x337, words x 540..880); 4 = names on the photo; 5 = one large, then 2 x 2.
- Status version has 1 or 2 per page and no all-products end screen in its doc. AC7 as written would be a new feature: treat Status as a fill check of today's pages only.

## S4 boxes: grow the photos, order of things unchanged
Shared rule in `slotsOf` when `fill`: the photo takes the area minus its words. `under`: h = area.h - 166 (stagger: minus its largest offset too). `line`: 76 per row for words. `rows`, `zigzag`: already fill. The 2:sbs table leaves 150 px empty even at full size.
| Festival | Photo area | Greeting | Order line | Name + price (1 product) |
|---|---|---|---|---|
| Status, 1 | y 390, h 780 | y 1200, h 190 | y 1400, h 84 | y 1490, h 64 |
| Status, 2-3 | y 390, h 850 | y 1270, h 190 | y 1470, h 84 | in the photo area |
| Post, 2-3 | y 250, h 755 | y 1030, h 170 | y 1216, h 84, w 800 (counter at x 900) | in the photo area |

Order line empty: photos +90, greeting +90 lower. Name and price empty (1 product): +74. No WhatsApp number (Status): +80.
With every line on, the photo is 780 to 850 high, so the spec's "about 900" is only reached when a line is off.
Mock against (B): greeting on top (y 390..580), photos y 610..1450, order line last. It reads as a card and puts prices next to the WhatsApp line.

## S5 days: FROM MEMORY, NOT CHECKED. Source column is for the builder (two per row).
| id | 2027 | 2028 | Flag |
|---|---|---|---|
| newyear | 1 Jan | 1 Jan | fixed |
| sankranti, pongal | 14 or 15 Jan | 14 or 15 Jan | day varies by source |
| eid (Fitr) | 10 Mar | 27 Feb | moon, ±1 |
| holi | 22 Mar | 11 Mar | region ±1 |
| eid (Adha) | 17 May | 5 May | moon, ±1; confirm "Eid Mubarak" is wanted here |
| rakhi | 17 Aug | 5 Aug | |
| onam | 12 Sep | 1 Sep | |
| ganesh | 4 Sep | 23 Aug | |
| navratri | 30 Sep | 19 Sep | |
| durgapuja | about 7 Oct | about 26 Sep | uncertain; say which day is meant |
| dhanteras | 27 Oct | 15 Oct | |
| diwali | 29 Oct | 17 Oct | region ±1 |
| bhaidooj | 31 Oct | 19 Oct | |
| christmas | 25 Dec | 25 Dec | fixed; also 2026 |

- 21 days: keep. It is a judgement, not measured. "Nearest wins" means Diwali opens only after Dhanteras has passed (2 days), and Durga Puja / Navratri hide it earlier. For Dhanteras and Bhai Dooj prefer Diwali; they stay one tap away.
- Regional: Pongal, Onam and Durga Puja are not everyone's. Do not guess the region; the chips are the answer. Lohri is not in the list of 14: leave out.

## Acceptance criteria (paste over the spec's)
- AC1 The arrow circle is drawn only on the editor canvas (`htmlChips`). Post picture, clip, Reel, cover, Preview sheet, drafts thumbnail and Home card have the thin line only, also mid-reveal.
- AC2 With 2 to 5 products the Reel end screen shows every photo, name and price, in the S2 boxes; no beat word on it.
- AC3 No empty band over 200 px between y 320 and 1380 (1490 without a number). No words past x 880 below y 730. Text at least 28 px; names never cut or covered, long Hindi included.
- AC4 One stepper per chat card, 0 to 45%, 3% per tap, starts at the automatic cut, "Reset" returns to it, works at every picture shape.
- AC5 "Blur the first line": off by default, blurs the first strip under the cut. Hint: "For group chats, where the sender's name is above the message."
- AC6 The cut is saved per photo, follows reorder, remove + undo and format switch, clears on replace. A draft without it draws exactly as today.
- AC7 Nothing above the cut appears in a shared file or drafts thumbnail (heights 1.0, 1.19, 1.5, 2.2 of the width). At most 2 cropped copies per photo are kept.
- AC8 A new chat picture under 1.2 shows once: "Name bar still showing? Use Cut the top."
- AC9 Festival Status and Post, 1 to 3 products, every layout and frame: no empty band over 220 px; space of an empty optional line goes to the photos; fest-fit stays green.
- AC10 Days file: two sources per day. Opens on the nearest festival within 21 days (India time, `pinNow`), Diwali preferred over Dhanteras and Bhai Dooj, Sankranti before Pongal, else the neutral greeting. Home card and post agree; a draft keeps its greeting; no date is ever printed.

## Cost and conflicts
- Checks that name what changes: qa/factory-f3.ts (hide name), qa/fest-fit (layouts). Expect creator-diff sheets to move for Festival and Before/after.
- Files: S1 needs only pairSweep.ts. S3 needs draw.ts:274 (the `fxImg` call), owned by B: let A land S1 + S3 first, then B starts S2 + S4 on top.
