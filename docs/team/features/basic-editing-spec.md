# Basic editing: build spec (D-101, D-102)
Background: basic-editing.md (plan). This file wins where they differ; it includes the Plan DA's findings (22 Dec, run on a6c431e3).
Build order: 1a, 1b, 2, 3a, 3b, 5 ("Aa"), 4 (carousels, Creator), 6a (reels), 6b (words on shapes). One builder per slice.

## Slice 1a: Enter makes a new line
1. **Input.** Every field becomes a textarea that keeps line breaks, except `oneLine` fields and fields listed for 1b. Store breaks as typed, `\r\n` becomes `\n`. Limits stay 40 (90 for today's multiline fields). On Android Enter adds a line, so the ✓ must stay visible above the keyboard.
2. **`oneLine` on Field** keeps the `<input>`: dates, times, years, ages, prices, stat numbers, handles, phone numbers, ticket from/to/seat, single-letter names, stamps, badge letters, Creator price (`parsePrice` fails on a break). Pasted breaks become spaces.
3. **Drawing.** `fitFont` measures the widest line; the shared painters split on `\n`. Trim outer breaks and collapse blank lines when drawing only. A line cap (`fitLines`: wave5/strip-a.ts:190, strip-b.ts:96 and the like) rises to the number of typed lines, max 3, then the letters shrink. A typed break must never cause "…". Split lines share one animation clock.
4. **Placement.** Room for the extra line: below, else above, else shrink. Decide from measured boxes. No new overlap with other words, nothing off the canvas, nothing newly under the app buttons.
5. **Tap and ring.** `tapWords`: whole-line match first, then nearest. Tapping any line selects the field; the ring holds all lines.
6. **Captions.** creator/share/render.ts:216 and WhatIsIt.tsx:27 compare typed text with item names: collapse whitespace on both sides.
7. **Scope.** Shared engine, 12 w5-* carousels, Creator templates, and every template the shared engine change already covers. A field that still drops or cuts its second line stays an `<input>` until 1b, in ONE list (`ENTER_LATER`), so Enter never loses words.
8. **Lab.** A script in qa/ that types a break into every field of every template and layout, at several moments (57 fields do not show at the settled frame). It fails on a raw break, a new "…", a new overlap, off canvas, or under app buttons. Start from the DA's scripts.

### Accept 1a
1. No break: 0 pixel differences against a6c431e3, Creator and Hindi included.
2. Every field that takes Enter: both halves drawn, 0 raw `\n`, 0 new "…".
3. Same run: no new overlap, off-canvas or under-button words.
4. Leading, trailing, triple Enter and `\r\n` draw the same as clean text.
5. 40-character and Hindi two-line text pass 2 and 3 in all w5 fields.
6. `oneLine`: Enter adds nothing; pasted breaks become spaces.
7. Tapping line 1 or line 2 selects the same field; the ring holds both.
8. A saved and reopened draft keeps the break.
9. An item name with a break still gives a caption with item and price.
10. Export equals preview for one story, one carousel, one reel.
11. Android Enter and ✓: CI or phone, by the lead.

## Slice 1b: empty ENTER_LATER
Plain `ctx.fillText` fields move to one shared `fillLines` helper: dumpgrid label, scrapbook n1-3, dayinlife l1-5, dump notes, panorama caption, nowplaying artist, polaroidwall c1-3, monthrecap line, glitch title, moodboard w1-2, journal c1-3, recap l1-3, birthday note, split middle, drop headline/cta, catalogue product/s1-3, w1-beforeafter kicker, w2-beatdump sub. Plus the older cut fields in plan section 1. Accept: list empty, 1a's accept list passes for all templates.

## Slice 2: drag and zoom the photo in its frame
- Pan lives in memory in `d.crop[i]` and `spare.crop`, NOT in a map by slot number: slots are reordered in many places and existing code already carries crop. In drafts/codec.ts:137,139 save it as a separate field with crop `'auto'`, so old builds stay safe.
- One `withCrop()` for the copies at Editor.tsx:545, ExportSheet.tsx:159, drafts/snap.ts:26, creator/share/render.ts:73. Export and share also need `i.info`, preview does not: make them agree.
- photofx.ts:44 and crop.ts:131 compare only `bias`: compare pan too. `cropFor` eases: skip easing when pan is set.
- Lock with a note: glitch, almanac panorama, wrapped disc, wave3/ekdor.ts:352, wave3/wrapped12reel.ts:229, plugins/chatCard.ts:48.
- Apply zoom before the softness check in `cover`; check sharpness at 4x on export.

### Accept 2
1. No pan: 0 pixel differences. 2. Zoom 1 to 4 at all four limits: no gap. 3. Preview, export, share and draft thumbnail agree (story, carousel, reel, Creator). 4. Pan follows its photo through swap, reorder, delete to spare and back, format change, draft reload. 5. Replacing a photo resets it; Put back restores auto. 6. Same photo in two slots: independent. 7. No lag while dragging. 8. A photo across a join stays aligned. 9. Hold-to-compare and swipe work when nothing is selected. 10. Locked templates show the note.

## Slices 3a to 6b
From the plan. 3a: field identity, move, drafts, export. 3b: size, side wrap, line up, remove, undo/redo. Details are written before each slice starts.
