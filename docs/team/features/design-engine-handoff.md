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

## Moved words, third round (fix/next-designs-3): all four done, no app code changed
- 1 (December 360, slide 6): script fault, one cause for both. After the drag and pinch the word's corner size handle (44 px, x 220 to 264, y 234 to 278) lay where the script starts its swipe (240,271): the swipe sized the word to 11x9 and the slide stayed; that small word is what reopened. In the browser the slide turns from the photo, from words not selected and from the unselected `b5.big` itself. The "edge of the canvas" swipe began in the 15 px the preview cuts off at the top. `word-carousels.mjs` now starts on the picture, off the ring and handles. December 360: 34 of 34.
- 2 (Birthday wish reopened, 412): not a change of the photo. It came and went (passed 4 of 4 times here before the fix). The preview draws from whichever shrunk photo copy was ready first (`covered` in resize.ts). Forcing the next size gives the same box and about the same difference (61612 px, max 28) with the photo at the same place; which copy was used in the failing run was not seen. Saved files are the same. `word-drag.mjs` turns `ladderPrefetch` off for that part, so the comparison stays exact.
- 3 (Editor.tsx, "!" on a draft reopened on Words): seen fixed in the browser (December, soft photos); with the line taken out the marks are back.
- 4, by eye: Six yards `b5.title2`, `b5.small` stand on a half-slide colour panel that also reads as a swatch without them: not locked. Udaipur `b4.note` leaves the wide lower margin of the photo's mount blank; it still looks like a mounted photo. Left movable.
- Passed: tsc, build, `word-drag.mjs` 360 and 412. NOT run: old.mjs, late-faces, app-saves, undo, other carousels with the new swipe start, a real phone.
