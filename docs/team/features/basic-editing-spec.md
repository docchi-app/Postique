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

## Slice 3a: drag the words (stories and single posts)
Scope: the 24 templates that are not a carousel, puzzle, Creator post or beat reel (86 fields, 113 field and layout pairs). Everything else behaves as today.

**Identity: a dry run that changes one field at a time.** Draw the frame with text logging, draw again with field F's letters changed; the pieces whose text is gone belong to F. This works through capitals, "…", wrapping and joined strings, where today's match by value (Editor.tsx:1196, 1347) guesses. Match on text; use position only to choose between equal strings (some fixed labels shift when F changes: polaroidwall "HUNG WITH LOVE"). All pieces of F are one block with one box.
1. **Map.** `src/engine/placed.ts`: `wordBoxes(input)` gives per field its pieces, box, alignment and letter size (add alignment to `LoggedBox`). Cache like `planBreaks` (render.ts), including the clear on font load. The key leaves out `edit`, so dragging never measures again. It runs with `edit` off and after `planBreaks`, so typed lines arrive already placed.
2. **Drawing.** One hook at the top of `paintText` and `paintUnits` (after their `\n` branch), in `spaced` after its width is known, and on `g.fillText` of the frame's own context (as `withBreaks` does for `measureText`). It looks the string up; the nearest own place decides between equal strings. It applies ONE fixed move and scale per field in frame units, outside the template's animation, so timing is unchanged. A depth guard stops inner calls moving twice. A string not in the map that starts a moved piece (nowplaying.lyric types itself) moves with it.
3. **Moved words are drawn last.** Keep the call with its font, colour, alignment, alpha, shadow, blend and transform; run it after `template.draw`, without the template's clip. Otherwise photos drawn later cover the words. So a word that sat behind a photo (birthday.age) comes to the front on its first move.
4. **Store.** `edit?: {v:1, place:{[layoutId or '']: {[field]: {x,y,s?,w?,al?}}}}` on `Draft` and `RenderInput`. `x` is the block's left, centre or right edge (its own alignment), `y` its top, in design units: absolute, NOT dx/dy as the plan said, so words stay where the person put them when text or template spacing changes. Longer text grows down from there.
5. **Every picture.** One helper builds the draft part of `RenderInput`, used at Editor.tsx:177, 569, 587, 1198, 1219, 1269, 1347, 1773, 1828, 1852, 2852, ExportSheet.tsx:224, 280, 355, creator/share/render.ts:166 and drafts/snap.ts:33 (Home card). A forgotten one is the main way screen and file can differ.
6. **Drafts.** Write `edit` like `reel` (codec.ts `encode`), only when not empty, no version bump. Read defensively: unknown `v`, field, layout or a non-number is dropped, never "can't open". Add to `sameEdits`.
7. **Changes after a move.** Layout: each keeps its own places; switching back restores them. Type style or text: place stays, box is measured again. Emptied field: its place is kept.
8. **Limits.** The whole box stays within x 12 to 348 and y 13% to 87% (safezones.ts `SHARES.story`), at the drag and again at draw. Words a template puts outside that area stay there until dragged. A box too big for the area is centred on that axis.
9. **Snapping** within 6 units, with a line and one haptic tick: canvas middle (both ways), its own home place, and the edges and middle of other word boxes.
10. **Fingers** (LiveCanvas.tsx `down`/`move`/`up`). A press on a movable word that travels over 9 px drags it and cancels hold-to-compare; under 9 px it is a tap, as today. Words win over the photo below them, even with a photo selected; a touch starting elsewhere drags the selected photo (slice 2). Hold-to-compare is off while words are selected. While selected or dragging, show the settled frame (as `panSlot` does at LiveCanvas.tsx:481). `touchAction` is `none` on these cards, or a vertical drag is cancelled by the browser. A second finger during a drag is ignored in 3a. One drag = one `set`, on release. "Put back" per field; a short note when words lie over words.

**Locked: typing only, with the note "These words stay on their shape".** One list, `PLACE_LOCKED` (25 fields, 12 templates):
- The shape is sized by the words: bento.tag, bestie.since, scatter.caption, moodboard.w1 w2, split.middle, chrome.title (its own outline and shine).
- On a sticker, ticket, tile or band: dump.sticker, drop.headline price cta, ticket.dest from to name date seat, recap.s1 s2 s3 l1 l2 l3 (s1, s3 also count up).
- Drawn in several places: cover.badge (ring), sidebyside.labels.
- recap.year is movable: the big year moves, "THANK YOU, 2026" stays. strips.date changed the shapes in the lab; judge by eye and add it if so.

**Tried** (throwaway code, not pushed, all 113 pairs at the settled frame, one move each): every non-empty field was found and moved by exactly the asked amount, no other words moved, none is drawn on another canvas. Without point 3 photos covered moved titles (bento, mosaic, classic, magrid); with it they show. A dry run took about 0.3 ms on this machine. By eye: scaling, the label effect and the rise animation stay right. **Not tried:** video export, drafts, fingers, Hindi, 0-pixel comparison, side wrap.

**Build split** (two builders, about 80K tokens each; the types in 1 and 4 are the contract):
- **3a-1 engine:** placed.ts, text.ts, draw.ts, render.ts, textlog.ts, codec.ts, draftEdits.ts, snap.ts, ExportSheet.tsx, share/render.ts, `qa/place-lab`. In Editor.tsx only the `Draft` type and the input helper: push these first.
- **3a-2 screen:** LiveCanvas.tsx, a new `src/ui/WordBox.tsx` (box, snap lines), the tap, ring and Put back parts of Editor.tsx, strings. Starts after that first push.

### Accept 3a
Script: 1. No `edit`: 0 pixel differences against the slice 2 build, all templates, Creator and Hindi included. 2. Every field and layout not locked: moved by the asked amount (within 0.6 units), other words unmoved, no ink left behind, at the settled frame and five other moments. 3. Same with typed breaks, Hindi, each text effect and each animation. 4. Preview, saved image, Home card and three video frames agree for a moved story. 5. Draft saved and reopened gives the same picture; an old draft opens unchanged; a damaged `edit` opens with own places. 6. Layout A moved, B untouched, back to A: the move is there. 7. Drag to all four corners: whole box inside the limits. 8. Two fields with the same words: only the dragged one moves. 9. Tap selects the same field before and after a move. 10. Locked fields do not move and show the note. 11. Photo drag, hold-to-compare and swipe work as in slice 2 when no words are touched. 12. No dry run during a drag.
Real phone: 13. Drag feels immediate, no page scroll, and the next tap after a fast flick works. 14. Small phone (360x640): the word stays visible under the finger.

## Slice 3b: size, side wrap, line up, remove, undo and redo
1. **Size** `s` is the letter size in design units, not a multiplier: templates refit letters when text changes, and touched words must keep their size. Scale = `s` / the measured size of the field's largest piece. Corner handle, pinch (starts on the selected box) or slider with − and +, around the box's middle; then store the new `x`, `y`. Range: 8.7 units (26 px in the saved file) up to the size where the box fills the area in 3a point 8, at most 6 times the template's size. Words already under the floor stay until resized, then start at the floor.
2. **Side wrap** `w`: pulling a side sets a width and we put line breaks into the text before drawing, using slice 1a's machinery, so all templates get it. Break at spaces only (Hindi too); the narrowest width is the longest word. `MAX_LINES` (lines.ts:19) joins line 4 onward: lift the cap for fields with `w`. `planBreaks` must see the wrapped text; its shrinking is undone by the absolute size. If the size changes, wrap again at the same `w`. Fields that take no Enter (engine/enter.ts) get no side handles. **Try this first; it is the untested part.** If a field breaks, hide its side handles and list it.
3. **Line up** `al`: left, middle, right. Shift each row inside the block (pieces on one row move together) and keep the box where it is. Show it only when the block has two or more rows.
4. **Remove** clears the words and closes the box; place and size stay. Undo or typing brings them back. A field whose template shows something else when empty behaves as it does today.
5. **Undo and redo.** New `src/ui/history.ts`: a list of whole drafts (they are never changed in place, photos are shared), 50 steps, for this editing session only. One step per drag, pinch, slider release, colour, layout, style, filter, photo swap or slide change; typing is one step per visit to a field. Skip steps where `sameEdits` is true. It replaces the one-step undo at Editor.tsx:621-665; its message keeps an Undo button that calls history. When going back, keep the newest `info` of a photo with the same `src`: it arrives later (faces, sharpness) and must not be lost. Music is not covered. A new edit clears redo.
6. **Put all back** clears `edit.place` for this layout, as one step.

**Build split:**
- **3b-1 words** (about 100K): placed.ts, lines.ts, render.ts, WordBox.tsx, LiveCanvas.tsx pinch, the Words sheet in Editor.tsx. After 3a.
- **3b-2 undo** (about 60K): history.ts, the `set` and undo parts of Editor.tsx, the two top bar buttons. Needs only slice 2, so it can run beside 3a-1; not beside 3a-2 (both change Editor.tsx).

### Accept 3b
Script: 1. All of Accept 3a still passes. 2. Every unlocked field at the smallest, 1.5 times and largest size: inside the limits, nothing cut, never under 26 px in the file. 3. Typing more words or changing the type style keeps the letter size (within 1%). 4. Side wrap at three widths: every word drawn once, no "…", no split word, Hindi included. 5. Left, middle, right: row edges line up within 0.6 units and the box does not move. 6. Remove, then undo: the same picture. 7. Twenty mixed edits (move, size, wrap, photo pan, colour, layout, slide delete), undo all, redo all: each picture equals the one seen on the way. 8. A late photo check during undo is not lost. 9. Draft and all outputs agree, as Accept 3a 4 and 5. 10. No `edit`: 0 pixel differences.
Real phone: 11. Pinch on words changes the words, pinch on a selected photo the photo. 12. Handles can be hit with a thumb on a small phone. 13. Undo stays usable with the keyboard up.

Owner questions: none.

## Slices 5 to 6b
From the plan. Details are written before each slice starts.
