# R1 owner round 5: use the space, honest hiding, next festival
Status: review (Plan DA) · Tier: T1 · Branch: feat/r1-round5 (from feat/creator-r1-fix3 AFTER feat/teach-home and feat/teach-editor are merged)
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

## S1. Before/after: no arrow knob in what is shared
Owner: the "< >" circle looks movable, but viewers cannot move it. In the editor it may stay.
- AC1 Every shared or saved file (Post picture, Post clip, Reel video, Reel cover, thumbnails made for sharing) has the thin divider line and NO circle with arrows, also while the reveal runs.
- AC2 The editor preview keeps the knob. The share sheet's own preview shows the file as it will be: no knob.
- Default: driven by the existing preview flag (`CreatorDraw.preview`); the sweep itself is unchanged.

## S2. Product reel, several products: an end screen that fills the frame
Today: 2 to 4 products sit in the top 55%, the rest is empty; 5 products become a text list without photos.
- AC3 With 2, 3, 4 and 5 products every product shows its PHOTO, name and price on the last screen.
- AC4 The block of products fills the clear area of the Reel: from under the shop name to about y 1380 (above the WhatsApp line at 1390 when the shop has a number; to about y 1490 without one). No empty band higher than 200 px inside it.
- AC5 Words stay clear of the right rail (x > 880 from y 730). Photos may run under it.
- AC6 Default arrangement: 2 = two wide rows, photo above its words; 3 = one large on top, two below; 4 = 2 x 2; 5 = two large on top, three below. Text not under 28 px; long names two lines, then smaller, never cut or covered.
- AC7 The Status version of the same template follows the same rule in its own clear area.

## S3. Customer love: hide the right thing, and let the person correct it
Auto cut today: 32% of the width from the top, only for pictures at least 1.2 times as tall as wide. "Hide name line" blurs the top 9% of the card, which in a one-to-one chat is the praise itself.
- AC8 One control per chat card in Items, under the photo: "Cut the top", a slider from 0% to 45% of the picture, starting at the automatic value, live in the preview. "Reset" goes back to automatic. It works at every picture shape, so a near-square crop with a name bar can be cut, and a crop without one can get its lines back.
- AC9 "Hide name line" becomes "Blur a line": off by default; when on, a slider moves the blurred strip up or down over the card; it starts at the first line under the cut. Its hint says what it is for: "For group chats, where the sender's name is above the message."
- AC10 The values are saved per photo with the draft, follow the photo on reorder, replace (reset) and format switch, and an old draft opens exactly as it looks today.
- AC11 Preview and shared file show the same cut and blur. No pixel above the cut reaches a file, a thumbnail or the drafts picture.
- AC12 A near-square picture (height/width under 1.2) that is added opens with the automatic cut as today AND a one-time line under it: "Name bar still showing? Use Cut the top."

## S4. Festival (and the other paper layouts): use the full height
Owner: on Status the space is not used properly; either manual or better managed. Default: better managed, no new control.
- AC13 Festival Status, 1 to 3 products, every layout and frame: photos, greeting, order line and words fill the clear area 230..1560 (WhatsApp line at 1570 when there is a number; to 1650 without). No empty band higher than 220 px. The photo area grows first (from 690 px to about 900 px high), the greeting stays large.
- AC14 Festival Post: the same rule in its own frame (today about 25% is empty at the bottom with 2 or 3 products and no order line).
- AC15 Same cause, same fix, because the owner will meet them next: Before/after Reel views on paper (side by side, top and bottom, stacked, big After) and the New in / Restock / Offer Status only where an empty band over 220 px exists today. List what changed with before/after pictures.
- AC16 When an optional line is off or empty (order line, name, price, WhatsApp), the space goes to the photos.

## S5. Festival opens with the next festival
Owner: the next festival, neutral when none is near.
- AC17 A small table of festival DAYS for 2026-12 to 2028-12 (used only to choose the opening greeting; never printed, never shown as a date). Each day has a source noted in the file; moon-dependent days (Eid) carry a window of plus or minus one day.
- AC18 "Near" = from 21 days before to the day itself. The nearest one wins. Several on the same day (Makar Sankranti / Pongal): Makar Sankranti first. None near, or the table has run out: neutral greeting "Festive greetings" / "त्योहार की शुभकामनाएँ" with the neutral motif.
- AC19 The chips list puts the chosen one first, the rest keep their order. A draft keeps the greeting it was made with. The Home card shows the same festival as the post it opens.
- AC20 Works offline; the day is India time (`istParts`), and the QA clock (`pinNow`) drives the test.

## Defaults for open questions
Q1 Knob on the Home card's picture → no knob (it is a preview of the result). Q2 Order: S1, S3, S2, S4, S5, one commit each. Q3 Motion on the new end screen → as today.
## QA steps
Contact sheets before and after for S2, S4 (every count, layout, English and long Hindi, with and without WhatsApp number). Checks that fail today: knob pixel in exported files; empty band measure; photo count on the end screen; cut and blur in exported files at 1.0, 1.19, 1.5, 2.2; festival choice on 12 pinned days.
Gates: tsc, build, doc-validate, factory-f3/f5, creator-check, r1f2-codec, creator-share, r1-review-fix, fest-fit, r1-ux-fix, qa/same.mjs (Personal: only w1-beforeafter and w3-wrapped12-reel differ from main).
## Files owned
Split for two builders after the DA: A = S1 + S3 (pairSweep, photofx, items panel, codec) · B = S2 + S4 + S5 (docs/*.json, layouts, itemlayout, festivals, festival plugin). draw.ts and compile.ts: B; A asks first.
## DA outcome
(pending)
