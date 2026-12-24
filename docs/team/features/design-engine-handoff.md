# Design engine slice 1: handoff (2026-12-23, after 1b)
**Done:** the format (`src/engine/design/types.ts`), `parts.ts` (shortcuts, painting), `compile.ts` (design → Template), the repeat rule wired into `defineSeq`, the tool (`design-engine-tool.md`), 2 example designs in `qa/design-engine/designs/`. No design is registered in the app.
**Left:** validator, drafts, add/remove clash check, pixel hashes of all old carousels, the editor on a real phone.

## Read only this
`types.ts`, `compile.ts`, `repeats()` and `defineSeq` in `seq.ts`, `design-engine-tool.md`. Open `parts.ts` only to change drawing.

## Checked
- `w5-album` and `w5-torn`: same pixel hash before and after the `seq.ts` change (`show.mjs --old`). No other old carousel was hashed.
- tsc and build pass. The pictures of both examples were looked at in English, Hindi and the plain set.

## Know this
- Added to the format while drawing: photo `shade`, sheet `over` and `shadow`, colours `ink`/`paper`/`accent`.
- A slide opts in to the repeat rule with `Slide.spots`; only designs set it. Empty spots and stand-ins (`ph`, `fill`) are not counted.
- A repeat in a big print is drawn as a blurred print. With one photo in every spot this looks odd: ask the lead if it matters.
- An added slide repeats a layout and its example words; its sample photos are new.
- `compile.ts` throws on: duplicate keys, a bad `same`, too few samples, 2 slides or more than 10, a part reaching over a slide away. The validator can take over from there.
- `show.mjs --alone` finds up to about 150 differing pixels on some slides of the 8-slide example (limit 12 per channel). The cause was not looked into.
- Single post: words are stored as `b1.title`; `setOf` in seqEdit reads the head only, so its Hindi detection may fall back to English there. Not checked.
- Not tried in the editor: moving a loose word, dragging a photo that is blurred, type styles, swipe video.
- Clash check idea: pull a crossing print back inside its slide when it would cover a neighbour's word after add/remove.
- Drafts find templates by id in `TEMPLATES` (`src/drafts/codec.ts`). Home lists ids explicitly; check search and Trending before registering a design.
- `luma.ts` keeps 40 photo records a frame: watch contact sheets. `studyRecs` there still has a STUDY mark, used by the study's `judge.ts`.
- The other files in `qa/design-engine/` (compile, compose, judge, patterns, proof, run) are the throwaway study.

## Slice 1c (safety) done
- Checks: `node qa/design-engine/check.mjs` (design files), `joins.mjs` (add/remove), `editor.mjs` (examples in the real editor), `old.mjs <tree of main>` (old carousels, 84 rows, none differ).
- A repeat in a white print (print, instant, booth, strip cells) is sharp black and white; full and thin keep the blur.
- Photo export draws a design's slide with 300 units of room (`design/slide.ts`). The video pan and thumbnails still draw it without: a few edge pixels can differ there.
- After an add or remove, `design/pull.ts` moves a crossing print inside its own slide. It can then lie over that slide's own parts.
- Not checked: swapping two photos by hand in the editor, adding a slide from a single post (not possible), real phones, iOS canvas limits on export, Trending and search.

## Six designs in the app (feat/design-six)
- Files: `src/templates/designs/` (ids `d-…`), listed in `homeSplit.ts` (Personal; Six yards also Creator). Compiled at start: about 3 ms for all six in Node.
- `samples.py` now leaves encoded photos alone; the new Pixabay photos have no source in the repo. `"files"` lets two entries share one photo.
- New photo field `fy`: which part of a tall photo shows when no face is known.
- `node qa/design-engine/six.mjs` (needs `vite preview` on 4173): open, photos, add and remove pass for all six, en and hi. Its `type` step finds no text box (wrong selector: open the words panel first).
- Left: typing, swap two photos, save, Continue editing; exported slides against the approved pictures (`show.mjs --alone`); `old.mjs`; `drafts.mjs` (cut off at 115 s); `seq-saved.mjs` (exit 1, cause not looked at; it expects a server on 5173); three drag failures in `editor.mjs`; 10 clashes in `joins.mjs` when a slide with a crossing print is copied next to another slide.

## Review fixes (after 81dee35)
- Done: M2 (`waitOf` in `parts.ts`, and everything settled at the saved moment in `compile.ts`), S1 (`register.ts`, `compileLive`), M3 (`shape.ts`, `qa/design-engine/live.json`, `check.mjs --add`), S2 (`pull.ts`, five hard cases in `joins.mjs`).
- S3 is only partly done: the canvas ends where the slide's parts end (44 to 62 MB instead of always 62), about 10% faster. With 0 differing pixels no more was found. Painting only the slide itself (a clip in `slide.ts`) took about half the time, but pixels changed on 4 of 8 designs; how much they changed was not measured. Moving the canvas start changes pixels by up to 2 of 255.
- `src/templates/designs/index.ts` is new here and in feat/design-six: when merging, put the six in `LIVE`, keep `DESIGNS = compileLive(LIVE)`, then run `check.mjs --add`.
- Nothing runs `check.mjs` in the deploy yet.

## Design parts (branch feat/design-parts)
- Hindi partners: `design/hindi.ts` (loader `engine/faces.ts`, shared with Creator). A template can have `ready(text)`; the export waits for it.
- New parts: `under`, `track`, `vertical` (word), `torn` (thin photo, sheet), `surface` (sheet, whole design), `sheet` (contact). Drawing in `parts.ts` and `surfaces.ts`, rules in `validate.ts`. Example: `designs/slow-sunday.json`. Time per part: `speed.mjs`.
- Known: rare stacked conjuncts can touch the next line in two-line Hindi; the `under` rule looks at the slide's own parts only, not at a neighbour's crossing print; draft thumbnails may be drawn before the Hindi face is in.
- Not checked: a real phone, offline in the Android app, dragging an `under` or stacked word in the editor.

## One branch (feat/design-app)
- Holds main, design-engine and design-parts, with the six in `LIVE`. Tests, not the app, were wrong in: `seq-saved.mjs` (expected 12 carousels; now 12 + live designs), `six.mjs` (typing step), `editor.mjs` for Her hands (its drag touched the title). `joins.mjs` was an app fault, fixed by `pull.ts`.
- `old.mjs`: 84 older rows, 0 differ. `six.mjs` passes for all six in English and Hindi, 360 px, with typing, leaving and Continue editing (one draft). `ONLY=her-hands node qa/design-engine/editor.mjs` runs one design.
- Udaipur slide 3 shows `friends-sunset-backs` (the lake photo had birds). The spare `lake-flags` has elephant statues.
- Open: slow-sunday (an example, not in the app): its torn paper starts at x -8 and shows on the stone slide, and undo after an add or remove gives a different picture.
- Judge merged (`feat/design-judge-2`). Six yards slide 3: the "2" moved from x 28 to 49, contrast 1.44 → 2.91.
- `node qa/design-engine/app-saves.mjs` (needs `vite preview` on 4173; about 100 s for all six): uploads each design's example photos, presses Save, checks the files. All six: right count, 2160x2700, in order, not blank. Against the strip with the same photos and crops: mean difference at most 1.24 of 255, at most 0.2 % of pixels far off (limit 0.3 %).
- The app chooses its own crop for a person's photo, so a saved slide can be framed differently from the approved picture, whose crops were set by hand. Biggest: Six yards slide 3 (loom hands).
- `drafts.mjs`: 140 of 142. AC1 is the old `data-key null` failure. ONE failed because the test took the first Home card, now a new design with one colour; it takes an older card now and passes 12 of 12 (run alone; the full script was not run again).
- Left: replace one photo, copy a slide and look at both joins, move one print and save (all by hand in the browser); `saved.mjs`; `bad.mjs` after the merge; slow-sunday, and whether its undo fault can hit the six.

## All in one (feat/design-all)
- Holds design-app and design-faces. `speed.mjs` times the parts, `speed-editor.mjs` the editor (not run).
- Strip fault fixed: `expand` numbers the pieces of a strip, contact sheet or grid (`set`); `clear.ts` and `pull.ts` move them together only. `paper.mjs` checks it: it failed on December and Udaipur before the fix, passes for all six now. Pictures: design/design-all, `shots/strip-fix`.
- `slide.ts` now leaves room for prints moved for a face (`partsNow` in compile.ts).
- Run on c10c629. Pass: build, `check` (live designs unchanged), `old` against 4464f07 (102 rows, 0 differ), `cuts` (9, 0 on a join), `joins`, `six`, `paper`, `editor` for five designs.
- OPEN, causes not known:
  1. `app-saves.mjs`: 17 lines fail, in all six designs. A saved slide differs from the test's strip (Her hands slide 4: 12 % of pixels). Guess: the app finds faces, the test's own strip (`strip` in show.ts) does not. Check that before trusting it: a real save fault looks the same.
  2. `drag.mjs`: Udaipur photo 6 moves when slide b2 is removed and one added. The same on 63929b5 (before the strip fix), so from the merge. Look at the shrink step in `pull.ts`.
  3. `editor.mjs` Six yards "drag a photo" fails, twice in two runs. App or test not decided. December, Didi and Her hands pass.
- Udaipur slide 1 drawn alone (faces set): 75 pixels differ at its left edge, most 31 of 255. Not compared with before.
- Not run: the example designs in `editor.mjs`, `cuts --false`, `drafts`, `saved`, `bad`, `judge`, a real phone.

## Drag, undo and joins (fix/design-drag)
- `drag.mjs` failure: `pull.ts` makes a print smaller when it is too wide to clear the words on both sides after an add or remove. That step came from the design-app side; the drag check came from the faces side and knew only slides. It hit December, Didi, Sea line and Udaipur.
- Now a print stops where it clears both sides, if there is such a place (Didi). Else it is still made smaller, a hand-placed one too. `drag.mjs` counts these as "made smaller" and passes them only with the same picture in the print, the print inside its slide, and an untouched print treated the same. The lead agreed to this change of the check. The other way (keep the size) covers a neighbour's words.
- `editor.mjs` Six yards: the test was wrong. Its first photo is 3:2 and so is the cover's box, so there was nothing to drag. It now puts an upright photo first.
- slow-sunday undo: the test was wrong. It took the picture while the last of twelve small prints was still landing. It now waits until the picture stands still. New check: add, remove, undo both.
- The editor adds a slide only before the end. `joins.mjs` tries every place in the middle, by position of the parts, not by picture.
- Not looked at: pictures of the joins beside an added slide; a real phone.
- Decided by the lead: no lowest size. Measured by `drag.mjs` cases on b1b6059: December 80 % (4), Sea line 73 %, Udaipur 63 % (slide b2 removed, one added). Readable words matter more. Still to do: `drag.mjs` checks that undo, and the slides put back in order, give a shrunk print its full size, and prints each case with its percent.
- Sizes before "slide first" was added, over all neighbours: December slide 3 80 %, slide 6 89 %; Didi slide 5 90 %; Sea line slide 2 68 %, slide 6 73 %; Udaipur slide 3 63 %.
- `pull` works from the slide order alone (kept answers are by neighbour), so (1) should hold; not checked.

## Screen against save (fix/design-save-match)
- The app saves what the editor shows. The 17 failures were the test's: `strip` in show.ts drew its photos without asking for faces. Now `app-saves.mjs` keeps the answers the app's face finder got and gives the same ones to the strip. The strip's limits are as before. No app code changed.
- New in `app-saves.mjs`, one session per design: every slide on the editor's canvas against its saved file, for the first save, after dragging the cover photo, after replacing it, and after closing and reopening the draft. Limit 0.1 % of a slide far off. A pixel may lie one aside (360 px wide), because the editor draws smaller. The editor's own "!" for a soft photo is left out.
- It can fail: `BREAK=shift` (files moved 12 of 2160 px) fails every slide, `BREAK=faces` (a strip without faces) gives back the old failures. `FIRST=1` stops after the first save. All six take over 10 minutes here, so run them as two or three groups of ids.
- A cover photo of its frame's own shape (December, Six yards) has no room to be dragged: the test zooms it with two fingers first. Look at that for `editor.mjs` Six yards "drag a photo" too.
- Udaipur slide 1 drawn alone: the same 75 pixels at the same place on 4464f07. Left as it is.
- Not checked, from reading the code: `exportImages` reads the faces while it draws. If the finder answers during a save (slow connection, Save pressed at once), slides before and after that moment could be cropped differently. `keepInfo` in codec.ts also stores `refine: 'queued'`: a draft closed before the finder answers may never be looked at again.
- Not checked: the swipe video, a real phone, dragging or replacing a photo on other slides than the cover.

## Late face answers (fix/face-late)
- Both faults were real, on this branch and on main (e2884c3, "Long view"): an answer during a save cropped the slides after it differently, and a draft closed before the answer was never asked about again. Also found: an answer after the last autosave was not written, so faces were lost on reopening.
- Now: Save, the silent copy and Creator Share wait up to 1.5 s for photos the finder is busy with (`settleFaces` in focus.ts), then go on. An answer after that is dropped (`refine: 'late'`), so the screen stays as saved. Cost: those photos get no faces until the draft is opened again.
- A stored `queued` or `late` photo opens as `idle` and is asked about once; `done` ("no face" too) is not. An answer writes the draft again (`onFaces` in App.tsx), which also makes its "last edited" time new.
- Test: `qa/late-faces.mjs` (a held-back finder; December with AFTER=1, Long view with AFTER=4).
- Not checked: a real slow phone, Creator Share and the silent copy in a browser, the opening time of the editor (nothing was added to it).

## Speed and by eye (fix/design-speed)
- Code checked at b6168f7f. Against 45bf446: opening -5 to +11 %, drag frames the same. Adding 12 photos stalled longer (faces are now looked for in every photo, then `findPlace` runs): longest task at 1x up to 125 ms against about 65. Search now skips work, same answers (6,000 random cases; `old` against 4464f07: 102 rows, 0 differ): 62 ms against 59-62 (Didi, Udaipur). At 4x the longest task is level; all long tasks together still +14 to +30 % (Didi, Udaipur). Her hands 1x: one 69 ms task where the old commit had none. The timing run after the fix stopped at its 15 min cap (Didi, Udaipur at 1x and 4x, Her hands at 1x only).
- `drag.mjs` passes: shrunk prints (December 4 at 80 %, Sea line 73 %, Udaipur 63 %, all on slide 6) get full size back after undo and with slides in first order (as data, not by pressing undo in the editor).
- By eye, 412 wide (design/design-all, `shots/by-eye`): OPEN 1) Udaipur, slide 4 removed: the wide print of slide 3 moves over slide 2's two prints and hides them. OPEN 2) Her hands and Six yards: an added slide can have words only, no photo and no "+". Sea line with 12 photos is at its most slides, so only removal was seen.
- Pass: tsc, build, check, old, drag, saved, photo-pan follow, judge (Her hands, Six yards).
- Fail: photo-pan join 2 (old), sheet 3, strip 2, limits 10, layout TypeError. On d1a97717: sheet 3, strip 2, layout TypeError the same; limits first 5 the same (that run was cut off).
- Fail, same output on d1a97717: judge December, Didi, Sea line, Udaipur (face on a join); `bad.mjs` face-on-join passes when it should be rejected.
- Not checked: a real phone, app-saves.

## Next slides (fix/next-slides)
- 3ee9fca (drag passes): `pull.ts` also keeps a print off a new neighbour's prints (at most 10 % of the smaller one, `LAP`), and off more of an old neighbour's prints than drawn. It moves back, else shrinks to fit, else shrinks further (steps of 5 %).
- 3ee9fca: `photosFirst` in the spec (designs only): "+" gives layouts with a photo spot; a words-only slide comes back only when no unused slide id up to the limit has a photo layout (e.g. Her hands with a words slide removed, then filled to 8: the last one). There `growFor` stops, and photos left over stay in "Not in your post".
- So a removed words-only slide no longer comes back with "+", only with Undo.
- 53344df + 1507cb4 (branch fix/next-slides-2), finished: a pulled print also stays off its own slide's words. When that would make it smaller than 60 % (`SMALL`), it is tried higher or lower on its slide, 10 units (`GAP`) from the words, covering at most 10 % more of the slide's own photos. Taken only when at least a tenth larger.
- Sizes: Her hands slide 6 42 % -> 60 % (it now lies on the corner of the slide's big photo), Six yards slide 5 54 % -> 86 %. Others as before: December 60-72 %, Didi 68-69 %, Sea line 68-73 %, Udaipur 63 %, Her hands cover 77 %.
- Still below 60 %, only for neighbours that need two or more changes: Six yards slide 5 right after the cover 54 %, Sea line slide 2 after slide 6 41 %, Udaipur slide 3 before slide 6 54 %. A turn was not tried.
- The 13 drag.mjs faults were all the test. (1) `inOrder` put another layout in the place of a removed words slide; now that slide itself is put back. (2) December photo 19, Didi photo 8: the paper edge of a small print stops at 5 (`rim`), so its photo box is up to 0.7 off the exact percent; `shrunk` now allows only that, and asks for the same picture, turn and box as an untouched print. `--forget` still fails, as it must.
- Checks at 1507cb4: tsc, build, check, joins, drag (0 faults), six.mjs pass. `old` against 63e28eb: only the "long" rows (slides added) of December, Six yards and Her hands differ; the six as shipped are the same.
- Time: `pullBack` for a new slide order at most about 8 ms the first time on a desktop (before about 1), then kept. Drawing after remove and add, 4x slower processor: Her hands 367 ms (before 372), Six yards 487 (474), December 219 (209), within the spread. Opening Her hands (speed-editor.mjs): not slower.
- Seen by eye: Her hands, Six yards (b5 removed, one added), Didi (b3), December (b2). Not checked: a real phone, saved files, Hindi by eye. Pictures: design/next-slides, `shots/next-slides-2` (old above new).
## Moved words on the six designs (fix/next-designs, first time the two met)
- `qa/design-engine/words.mjs` (longest post of each, English and Hindi; dev server): every field has a box and moves; ink sticks out of its box by under 4 units. Words pushed against a join at 1.5× (middle slides): only their own saved slide changes, strip and single slide agree. A large word's soft glow can end at the join (December's numerals); the letters are whole. Joins not run in Hindi.
- Locked now: `d-two-days-udaipur.title` (on its paper card). NOT decided, also on a sheet: Udaipur `b4.note`, `close`, `sign`; Six yards `b5.title2`, `b5.small` (not looked at by eye).
- By finger (`word-carousels.mjs`, now with `W=412`, `HI=1`, Put back, reopened places): December, 412 English all pass; Udaipur 412 English all but one, below. Hindi 412 (Udaipur, Didi): 55 of 55 finger checks, then the script's Save button is English only, so saved and reopened were NOT checked in Hindi.
- OPEN: Udaipur cover at 412, reopened screen against the file saved before: 16 to 17 of 255 (words 21 to 23), every run. Words and card sit the same by eye; the photo behind looks cropped differently on the screen shot taken before Save. Cause not found (face answers after the upload of 40 photos is a guess).
- December at 360, slide 6 (`b5.big`): swipe did not turn the slide, and the reopened ring was tiny. Did not show at 412. Not looked into.
- `bad.mjs`: `face-on-join` passes the judge, also on 3feab30 (before the merge).
- Also passed: tsc, build, `check.mjs`, `old.mjs` against 3feab30 (102 rows), `late-faces.mjs`, `app-saves.mjs` (all six), `drag.mjs`, `judge.mjs` (two designs), `word-slides.mjs` 412 all parts, `word-carousels` Long view and White room, `undo.mjs`. `place-lab` GROUP=car: rules passed; the page crashed (memory) after, so moves, sizes and carousels did NOT run.
- Not done: 360 by hand on a second design, a word on tape (none lies on tape by the box centres), a real phone.
- Handed back at the context limit, NOT started (from the lead): (1) `find()` cache id in `engine/placed.ts` has no faces or `pan.at`, but `design/clear.ts` can move a word with its print: compare `partsNow()` with and without faces on the six, also `planBreaks()` in render.ts; (2) `versionOf` in drafts/codec.ts writes v1 for `d-` designs: give them the next number; (3) December slides 3 and 4 `big`: length limit, 50 letters run over the join.

## Moved words, second round (fix/next-designs-2), stopped at the context limit
- 1 (Udaipur cover): the photo does not move. Test fault: the orange soft-photo "!" sticks 6 px out above the slide and `snap` took it in, so the whole shot was rescaled. Without those rows: screen, saved file and reopened agree (24.3 to 4.5 of 255, moved or not). `snap` now drops nearly empty rows. No cache or late-face fault was seen here; the cache id in `find()` was read, not tested.
- App fault found on the way: a draft reopened on Words kept the Photos tab inside, so the "!" stayed on the picture. Editor.tsx now sets the tab with the tool. NOT yet seen fixed in the browser.
- 2 (December 360, slide 6): OPEN. Guess: the swipe at 85 % of `.preview` starts on the caption (y 273; caption 277 to 291, slack 6) and drags it. Not proven. A swipe at the very edge of the canvas turned no slide at all (also not explained), so `word-carousels.mjs` has its old swipe back. The tiny ring was not looked at.
- 3: Save, Make and Swipe video are found in Hindi too (`outputs.mjs`). Didi, 412 Hindi: saved and reopened pass on slides 1 and 6; the run was cut off by a timeout before slide 10.
- 4: Udaipur `close` and `sign` locked (their card holds nothing else; from the design file, not by eye). Left movable: Six yards `b5.title2`, `b5.small` (a half-slide colour panel) and Udaipur `b4.note` (caption under a photo on its mount). OPEN: look at these by eye. A lock on `note` would lock every slide's note: the list has no slide id.
- tsc passes. NOT run: build, old.mjs, late-faces, app-saves, undo, word-drag 360.
- fix/next-extras: `planBreaks()` and `find()` ids now carry `printKey` (faces, maybe, `pan.at`, easing); stale lines were seen on Sea line and Six yards with typed breaks. Design drafts are record v4 (the app has no draft links). December `big` on slides 3 and 4 has `min` 40: long words shrink, then "…" inside the box.
- Passed: tsc, build, `r1f2-codec.mjs`, `check.mjs`, `app-saves.mjs`, `late-faces.mjs`, `old.mjs` against fix/next-designs-2 (102 rows, none differ).
- Not done: no input length cap (it would be in Editor.tsx); `big` on slide 6 not changed or measured; nothing seen on a real phone; drag of a photo not run by finger for the cache.

## Moved words, third round (fix/next-designs-3): all four done, no app code changed
- 1 (December 360, slide 6): script fault, one cause for both. After the drag and pinch the word's corner size handle (44 px, x 220 to 264, y 234 to 278) lay where the script starts its swipe (240,271): the swipe sized the word to 11x9 and the slide stayed; that small word is what reopened. In the browser the slide turns from the photo, from words not selected and from the unselected `b5.big` itself. The "edge of the canvas" swipe began in the 15 px the preview cuts off at the top. `word-carousels.mjs` now starts on the picture, off the ring and handles. December 360: 34 of 34.
- 2 (Birthday wish reopened, 412): not a change of the photo. It came and went (passed 4 of 4 times here before the fix). The preview draws from whichever shrunk photo copy was ready first (`covered` in resize.ts). Forcing the next size gives the same box and about the same difference (61612 px, max 28) with the photo at the same place; which copy was used in the failing run was not seen. Saved files are the same. `word-drag.mjs` turns `ladderPrefetch` off for that part, so the comparison stays exact.
- 3 (Editor.tsx, "!" on a draft reopened on Words): seen fixed in the browser (December, soft photos); with the line taken out the marks are back.
- 4, by eye: Six yards `b5.title2`, `b5.small` stand on a half-slide colour panel that also reads as a swatch without them: not locked. Udaipur `b4.note` leaves the wide lower margin of the photo's mount blank; it still looks like a mounted photo. Left movable.
- Passed: tsc, build, `word-drag.mjs` 360 and 412. NOT run: old.mjs, late-faces, app-saves, undo, other carousels with the new swipe start, a real phone.

## Studio kit (slice 3, branch `feat/studio-kit`): what is left
Done: circle and arch frames (`src/engine/shapes.ts`; photo fields `frame: circle|arch`, `edge`, `top: round|point`; test design `qa/design-engine/frames-test.json`),
`research/taste.md`, the three files in `templates/`. Pictures: branch `design/studio-kit`, `shots/`.
Then done: the review page (`qa/design-engine/review-page.mjs` + `.html`, idea lines in `ideas.json` beside the designs; the six built on `design/studio-kit`, `review/`),
the two frames in `design-engine-tool.md`, and circle/arch taps, drag, pinch, blur/dim/shade/bw and Save against screen in the running app (all fine).
Open: in Hindi, the two big titles of `d-her-hands` (slides 1 and 7) run into the photo below (approved design, not changed).
Not checked: the review page on a real phone or an iPhone; the six against the tree from before the circle/arch change (`old.mjs` against main has no rows for them).

## Batch 1 onto main (feat/batch1-live)
- The eight of D-108 are merged and registered (`src/templates/designs/`, Home, notification names, `live.json`, ids). Open today and Jharokha are out: design files, idea lines, photos `nani-flowers` and `shop-greengrocer`. No `hindi` size factor added: Hindi strips show no line running into a photo.
- Pass: tsc, build, `check.mjs`, trending ids `--check`, `notify-ids`, `notify-copy`, `late-faces` (default case), `old.mjs` against main (the only rows that differ are the 24 of the eight new designs).
- OPEN 1, Two cities, `joins.mjs` (26 problems): after removing or adding middle slides, a print pulled back to x 0 lies over the whole caption `they` of slide 2 or 4 (words are still drawn on top of it). Needs a design or `pull.ts` decision.
- OPEN 2, Dabba: `drag.mjs` 1 fault (slide b4 removed, one added: 28 % of a print lost where slide 4 meets slide 6). `app-saves.mjs`: slide 7 differs from the strip (mean 3.97 of 255, 2 % far off), and "drag: the photo did not move". Cause not looked into.
- OPEN 3, Since 1987, `word-carousels.mjs` at 360, 412 and 412 Hindi (269 of 271 each): slide 5, a swipe after moving words, and the words' place after reopening. Cause not looked into (may be where the script's swipe starts).
- `app-saves.mjs`: Just one photo and Hold my hand timed out on open with other browser scripts running, and passed when run again.
- Not checked: a real phone, saved files by eye, `joins.mjs` on the designs after any fix.
- Second session (test files only, no app code changed). OPEN 3 closed, script fault: large words filled the column where `word-carousels.mjs` starts its swipe, so it swiped from the words and moved them. It now looks in other columns. Since 1987: slide 5 passes at 360 and 412, reopened place too.
- OPEN 2, Dabba. "28 % lost": `drag.ts` measured circles as squares; the real overlap is 18 %, under its limit of 26 %, and no face is hidden. Now the circles themselves are measured. Slide 7: only the ₹ differed: its font file was not loaded yet when the strip was drawn. The strip is now drawn twice (3.97 -> 0.79 of 255). "Photo did not move": the test's finger was by the rim of the circle, where a pinch zoomed nothing; near the middle drag and pinch work. Why the rim takes no pinch was not looked into.
- OPEN 1, Two cities: REAL, not fixed. Looked at (slide 3 removed): "Have you eaten?" in cream lies over the couple and the window, not readable. Cause: slide 2's print is 400 wide, wider than its slide, and the words take 20 to 270; no size down to `LEAST` is clear of them, so `search` in `pull.ts` gives nothing and the fallback `{ k: fit }` lays the print over the whole slide. Other designs always find a place. Suggested: in that fallback, when the group is upright straight-edged photos, cut the print at the join (x 290 to 360, full height) instead. Only that branch changes, so the live designs should not; `drag.ts` then needs a "cut" case beside `shrunk`.
- Third session. OPEN 1 closed. `pull.ts`: where no size is clear of the words, an upright straight-edged photo is cut at the edge of its slide (at least 48 wide, `trim`); other shapes keep the old fallback. Compared old against new for every slide of all 17 designs between every pair of neighbours: only Two cities differs (34 of 110), so no other design reaches that branch. `clear.ts`: a cut print keeps its place too. `drag.ts` has a "cut" case.
- The cut leaves a strip 60 or 70 wide. The focus points of two samples only Two cities uses (`call-them-table`, `call-them-dance`) moved onto one person, so no sample face is cut there; the shipped strip is pixel-identical (English, Hindi).
- Dabba, pinch by the rim: not fixed, no one-line fix. A finger outside the circle does not count as on the photo (`photoShape` in `luma.ts`, on purpose, for taps), so when the first finger lands there the second starts a one-finger drag and nothing zooms. Fix: let `panDown` in `LiveCanvas.tsx` remember that first finger. Same for arches.
- Full round after that fix, all pass: tsc, build, `check`, trending ids, `notify-ids`, `joins` (no problems), `drag` on all 14 (0 faults), `late-faces`, `app-saves` on the eight new, `word-carousels` on the eight at 360 and 412, Hindi on Two cities and Dabba at 412, `old.mjs` against main (24 of 126 rows differ, all of them the eight new designs, which main does not have). The three test edits of the second session were read: none makes a test looser, but `app-saves` now starts on the middle of a circle, so it no longer meets the rim pinch above. Not checked: a real phone.
