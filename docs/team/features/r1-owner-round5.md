# R1 owner round 5: use the space, honest hiding, next festival
Status: building · Tier: T1 · Branch: feat/r1-round5 (from feat/creator-r1-fix3 AFTER feat/teach-home and feat/teach-editor are merged)
Report to: session_01DKV8riVgfU8UeVER97FWnd (send_message, not "@parent")
Token limit: first reading + 80K, never above 190K, measured with the counter in the brief

## Goal
The owner's review answers of 2026-12-22 (review page, version of 924ac43f). Approved as is: Personal before/after, Customer love (with the check in S3).
Year wrapped ships with this release (nothing to do). The eight smaller editor items stay next release. "Remember products" is dropped.
## Non-goals
Free drag-anywhere editing (product rule: no free editing). New templates. Any change to Personal templates. Festival dates printed on a post (D-093 stays).
## Context to read
src/engine/doc/{pairSweep,draw,itemlayout,layouts,photofx,compile}.ts · src/creator/festivals.ts · src/templates/plugins/festival.ts · docs/{reel-reel916,reel-status916,fest-status916,love-*}.json
under src/templates/creator/docs · src/creator/panels/items.tsx · src/engine/safezones.ts (app bars: Status clear 192..1690 px; Reels clear 230..1498 px, right rail x > 907 from y 730).

## What the owner asked (summary)
S1 no "< >" circle in anything shared, fine while editing · S2 the Product reel's all-products end screen fills the frame, every product with its photo · S3 Customer love hides the right thing by itself AND by hand ·
S4 Festival uses the full height · S5 Festival opens with the next festival, neutral when none is near.

## Acceptance criteria (Plan DA version, final)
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

## S5 days (lead's cut)
Table for 2026-12-25 to 2027-12-31 only; after it runs out the neutral greeting is used (later days come by an app update). Two web sources per day, agreeing within one day; if they differ by one day take the later one
and note it; if they differ by more, find a third or leave the festival out of the automatic choice (its chip stays). Starting values to verify: newyear 1 Jan, sankranti + pongal 14 or 15 Jan, eid (Fitr) 10 Mar, holi 22 or 23 Mar,
eid (Adha) 17 May, rakhi 17 Aug, ganesh 4 Sep, onam 12 Sep, navratri 30 Sep, durgapuja 5 to 7 Oct, dhanteras 27 Oct, diwali 29 Oct (one site says 26), bhaidooj 31 Oct, christmas 25 Dec (2026 and 2027).
Neutral greeting: "Festive greetings" / "त्योहार की शुभकामनाएँ".

## How to build it (Plan DA)
- S1: draw circle + arrows only when `htmlChips` is true (set for the editor canvas only); `preview` is also true on the Preview sheet, draft thumbs and Home cards. Keep the 4 px line. pairSweep.ts only.
- S2: hide `beatWord` on the end screen. S4: one shared "fill" rule in `slotsOf` behind a layer flag, so Offer and the other docs do not move.
- S3: one stepper, no sliders: "Cut the top  −  +  Reset", 3% per tap. `fxImg` caps the top at 30%: the manual value gets its own cap of 45%, is in the cache key, and at most 2 copies per photo are kept. Saved as an optional
  per-slot array beside `crop`; absent = automatic, so old drafts need no migration. The switch "Hide name line" is renamed "Blur the first line".
- Cut from this round: the blur slider, Before/after Reel views on paper, New in / Restock / Offer unless the shared rule fixes them without new boxes.
## QA steps
Contact sheets for S2 and S4 on design/r1-round5 (r5/): today, version A (the boxes above) and version B (S2: 2 = zigzag, 3 = three rows, 4 = names on the photo, 5 = one large then 2 x 2; S4: greeting on top, photos, order line last), real photos,
English and long Hindi, with and without the WhatsApp number. The lead picks from the pictures before the final commit.
Checks that fail today: circle pixels in exported files; empty band; photo count on the end screen; cut and blur in exported files at 1.0, 1.19, 1.5, 2.2; festival choice on 12 pinned days.
Gates: tsc, build, doc-validate, factory-f3/f5, creator-check, r1f2-codec, creator-share, r1-review-fix, fest-fit, r1-ux-fix; same.mjs by the lead.
## Files owned
A = S1 + S3 on feat/r5-hide: pairSweep.ts, photofx.ts, creator/panels/items.tsx, drafts/codec.ts, strings, the `fxImg` call in draw.ts (one place).
B = S2 + S4 + S5 on feat/r5-space: docs/*.json, layouts.ts, itemlayout.ts, compile.ts, the rest of draw.ts, festivals, festival plugin, types.ts, validate.ts.
## DA outcome
da/r1-round5 45cc02f. MUST 1 to 5 all taken. Changed by the lead: festival table 2027 only. Not done by the DA, so gated here: pictures of S2/S4, festival days on the web.
