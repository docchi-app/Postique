# Slice 3a (drag the words): notes
Branch `feat/edit-place`. Spec: basic-editing-spec.md, "Slice 3a". Engine and screen are built; delete this file when 3a is done.
- Maths in `src/engine/placed.ts`: `wordAt` (hit), `snapBox` (snaps; `parts` limits it to one side, for 3b handles), `clampBox`, `placeAt`, `liesOnWords`.
- `Editor.tsx` `pressWord` gives LiveCanvas a `WordDrag`; the live place sits in the `WordBox` store and `liveInput`; the draft is set once, on release.
- `WordBox` takes children inside the ring: the handles of 3b go there (the ring has `pointer-events: none`).
- Words sheet open = words selected: settled frame, no hold-to-compare. Replay plays once, then settles.
- Sheet closed: a drag moves the words but the sheet stays closed, so no ring stays.
- Check: `npx vite --port 5199`, then `node qa/word-drag.mjs 360` and `412` (`MAIN=<main's dev server>` compares compare and swipe). Covers accept 4 (reopen, saved image), 6, 7, 9 to 12, photo under a word, second finger, overlap note, keyboard up.
- Open: white words on a pale photo (3b-1). Real phone (accept 13, 14) not tried.

# Slice 3b-1a (size, side wrap, line up: the engine), branch `feat/edit-size`
Engine done, Accept 9 included. Real phone not tried.
- `placed.ts` `withWraps` puts line breaks into the text before drawing (`RenderInput.wrapped`, engine only). `lines.ts` `isWrapped` tells the painters not to break, cap or cut those words. Needs `s` with `w`; `pulled` always sets both.
- For the screen: `hasSides`, `sizeNow`, `sizeRange` (ask once per gesture), `resized`, `widthRange` (once per gesture), `pulled`, `hasRows`, `linedUp`, `placedPieces`.
- `wordBoxes(input)` now depends on `input.edit` for wrapped fields: pass the input with the same edit that `placedBox` is asked about. Any memo of the boxes in Editor.tsx must list the edit, also during a size or side drag.
- No side handles: `PLACE_LOCKED`, fields without Enter (enter.ts), and `SIDE_LOCKED` = magrid.headline (draws two rows at most).
- Words too large for the area at their own size are drawn smaller (`scaleOf`); the stored `s` stays. `sizeNow` gives the drawn size.
- A mark alone ("&", an emoji) stays on the line of the word beside it.
- A template that shifts other words when one field gets more lines: unlocked words are put back; locked words, rules and shapes still shift with it (as with Enter).
- Check: `node qa/place-lab.mjs sizes` (Accept 3b 2 to 5).
## Readable words (shadow)
- `shade.ts` chooses per placed field on a small settled frame; `moved.ts` draws it. Contrast limit `NEED`, strength `SOFT`.
- `edit.live: true` on the input of a frame drawn during a drag, pinch or slider: the last choice is kept. Never store it. Set in one place, `LiveCanvas.tsx` where `liveInput` is built.
- A photo pan with moved words chooses anew each frame (a few ms more); set `live` there too if a phone shows it.
- A type pack arriving now sends `loadingdone` (typestyle.ts), so cached word widths are measured again.
- Lab: `node qa/place-lab.mjs shade`, `speed`, `sheet`. In `same`, w5 papers can differ while the machine is busy: run it alone.

# Slice 3b-1c (the screen), branch `feat/edit-size-ui`: built, its own checks pass
Built: `WordBox.tsx` (handles, store with `edit`), `WordTools.tsx` (sheet row), `LiveCanvas.tsx` (`pinchDown`), `Editor.tsx` (`changeWords`, `grabWords`, `pinchWords`, `sizeTo`).
- Check: `node qa/word-size.mjs 360|412 hands|sheet|mixed|live`, one part per run (`mixed` takes about 3 minutes; parts can run side by side, 3 at most).
- App fix: the handles' touch areas reached 4 px into the ring and covered the middle of very small words (the date at 360); they now start at its outer edge.
- Remove + undo and Put all back were right in the app. The live preview draws a photo from whichever shrunk copy is ready (`ladder.ts`), so two equal drafts can differ by pixels. Pixel checks on the preview must set `postique.flags` `ladderPrefetch: false` and wait for `data-t` 3.20000.
- A side pull that does not change the rows is still an undo step (the width is stored).
- A left pull stops 12 units from the picture's edge, so the words may keep their number of rows.
- `edit.live`: no shadow is chosen while held, one is on release, never in a saved draft (part `live`).
Left: `qa/undo.mjs`, `qa/photo-pan.mjs sheet`, word-drag 360 and 412 with the new handle areas (tester); real phone (accept 11 to 13); a slide delete in the mixed edits (this template has no slides); full code review.

# Last fixes, branch `feat/edit-size-fix2`: all done but fix 7 (photo memory, on `feat/edit-photo-memory`)
- Checks: `node qa/word-fixes.mjs photo|undo|back|pull|tools|cancel [360|412]` on the dev server. Old code for "before": a worktree at 5d8f7f98 on port 5198, `URL=http://localhost:5198/`.
- Side pull (`widthRange`, `pulled`): the first line stays while there is room below, then the words move up just enough. It stops only at the longest word or where the rows would be higher than `PLACE_AREA`.
- Words can be turned since 25 Dec: turn-words.md.
- Put back on removed words: they return where they were before Remove; a second Put back gives the template's place.
- Undo, redo and Put back set `calmFrom` (Editor.tsx): no replay. `showTools` scrolls only `.a-scroll`; scrollIntoView moved the whole screen.
- Readable words: `SOFT` in `moved.ts` has layers for a dark shadow and for a light glow. Who gets one is unchanged (`NEED`, `SHARE` in `shade.ts`).
- A finger on a picked photo moves the photo, also under words. A second finger during a word drag makes it a pinch; lifting one ends it. `word-drag.mjs` checked the older rules for both and was changed.
- Contact sheet: branch `design/edit-size-fix2`. Real phone not tried.

## After the basic-editing review (five fixes)
- `placed.ts` `carryPlaces`: when `applyAuto` changes the layout, places are copied to fields with none there. A layout the person picks keeps its own. Going back to a layout that already has places shows those.
- History compares `tpl.id`; each Undo offer has a number; only the first finger counts as a press; `hist.gather` keeps a pick's new slides and its photos in one step, after words typed meanwhile.
- The `word-size.mjs hands` one-finger-then-two check also passes without the fix (not a proof).

# Slice 4-1 (carousels, engine), branch `feat/edit-slides`: done, lab passes (feat/edit-size-ui merged in)
- `placed.ts`: `wordBoxes(input, slide)`, `placeArea`, `placeFrame`, `WordBox.area`, `takesPlaces` (engine) and `canPlace` (screen, closed for carousels until 4-2), `forSlide`, `withoutSlide`.
- `seq.ts` tells `moved.ts` which slide is drawn; moved words are clipped to their slide. `render.ts` `planOf` and `shade.ts` work slide by slide. `seqEdit.ts` `takeOut` removes places with the words.
- Lab: `node qa/place-lab.mjs` (single posts); `GROUP=car ... moves rules sizes shade` (14 carousels); `carousels` (slide out and in, ink, saved slides, Home card), `b9` (reopening; fails on 3e038113), `lookup`.
- Locked by eye: `w0-tips.title` (highlighter stays), `w5-torn.title/date/note` (empty paper scrap stays). No new `SIDE_LOCKED`.
- Not checked: end slides and most body slides by eye (one slide per template seen), middle lengths, a carousel video file, real phone. `w5-ribbon` caption leaves its print blank (left free: the print is not sized by the words).

# Slice 4-2 (carousels, the screen), branch `feat/edit-slides`: built, checks not finished
- `canPlace` is open for the 14 `defineSeq` carousels. Boxes, places and the ring count from the slide's corner (`wordSlide` in Editor.tsx adds the strip position); points from LiveCanvas are in strip units (`seen()`).
- `heldKey` / `held` (Editor.tsx): the words the fingers change. Set by a tap on them, their text box or the tool row; cleared when the strip moves, on another slide, in the whole strip and when Words closes. Opening Words by its button shows the plain ring without handles: a swipe there still turns the slide.
- Locked words: ring, no handles; a drag shows `wordsFixed` and sideways the strip follows.
- "+" gives a removed slide's id again: `removeOne` forgets that slide's words kept for Put back.
- Very small words (39 px wide, album b1 at 360): both fingers of a pinch land on the handles, so it does nothing; the corner handle works.
- Check: `node qa/word-slides.mjs 360|412 hands|undo|ten|locked` against the dev server, 412 is Hindi. `hands`, `undo`, `ten` pass at both sizes (album template), `locked` at 360 (torn). seq-editor and word-drag 360 pass.
- `place-lab same` is unsteady: the older build against itself also failed 1 run of 4 (80 frames, one page's share). Rerun on a FAIL.
Left: `locked` at 412; merge origin/feat/edit-size-fix2 again; `place-lab sizes` (single and GROUP=car) after the merge; undo.mjs, drafts.mjs, word-size 360 mixed, word-fixes, photo-pan strip, join, follow, seq-saved; contact sheet on design/edit-slides (w5-album, w5-torn, w0-tips); real phone; code review.
# Slice 4-3 (Creator, engine), branch `feat/edit-slides-creator`
What the screen must do to open Creator:
- `canPlace`: drop `!isCreator(t.id)` (Creator Reels stay out through `takesPlaces`).
- Pass `creator` (with `fmt`, `type`, `perFrame`, `show`) in every input, and `d.creator` to `placeOf`, `withPlace`, `placeLayout`: places are kept per format.
- `wordBoxes(input, slide)` gives keys like `head@body`: use the key as it is for places, `fieldOfKey(key)` for the text, the Words box and the tap. `slidesOfKey` lists its slides; show "Moves on every slide" when there are several.
- Ask `isLockedNow(input, key)`, not `isPlaceLocked`: item words are locked at 2 or more per frame.
- Memos of the boxes must list `d.creator` and the kit.
- Check: `node qa/creator-lab.mjs [template]` (OUT=file.jpg: contact sheet).
- `price` is locked everywhere, also alone in a joined line.

## Proven for Creator (engine), and what the screen calls
- Side handles: `widthRange(input, key)` once at the start, then `pulled(input, key, side, w, range)`. Size: `sizeRange`, `resized`. Always pass the input with the current `edit`; `hasSides` false = no side handles.
- Shadow or glow is chosen by itself (`shade.ts`); set `edit.live: true` during a drag. Creator uses the firmer layers `FIRM` in `moved.ts` (thin serif letters lost the glow); other posts keep `SOFT`.
- Undo needs nothing more: whole drafts in `history.ts`. Hide name: place kept, no box while hidden.
- Files: `renderDraft` reads `draftInput`, so Share, saved images and motion already carry the places.
- Check: `URL=<dev server> node qa/creator-proof.mjs [sides] [shade] [images] [motion] [history] [hide]` (ONLY=ids; OUT=folder: contact sheets). All pass, English and Hindi.
  images and motion compare pixels for cr-newin, cr-love-status916, cr-fest at the file's own size: no shift, difference under 1 (images) and 4 (motion) of 255, about 75 to 105 for words at home.
  A preview painted at another size than the file can be 1 px different (letters are set on whole pixels).
- Contact sheet: branch `design/edit-slides-creator`, `design/creator-moved-words.jpg`.
- Not checked: fingers and the screen, a real phone, motion with a song, words over stripes by eye beyond the sheet (small words that only partly cross dark stripes can get no glow, as in single posts).
- Moving one price sticker (not built): the badge is a shape sized by its words, so the painter must draw badge and price as one group that takes the `Move`; today only strings are moved (`intercept`).
  Then a sticker box in `find` (badge, not letters), its own limits and hit area, and `price` freed in `isPlaceLocked` for posts with a lone sticker, still locked in cr-prices rows and at 2 or more per frame.

# Slice 4-3 (Creator, the screen), branch `feat/edit-all`: built, saving and shared words not checked
- `canPlace` is open for Creator posts and Statuses (not Reels). `Editor.tsx`: `placeKey` / `fieldOfKey` go between a text box (`head`) and its place (`head@body`); `sharedOn` is the slide shared words are edited on; `onMany` shows "Moves on every slide" (its Hindi line needs a reader).
- A post of one slide answers like a single post (`strip` is false). A tap on words that can be moved no longer plays the motion: the clip lay over the handles. With words selected, fingers go through the clip and a drag stops it (`fingers` in MotionPlay.tsx).
- Check: `URL=<dev server> node qa/word-creator.mjs 360|412 <template id> [slide] [field]`: tap, drag, pinch, wrap, undo, redo, reopen. It passed for cr-newin (412, asked for slide 1), cr-ba (360) and cr-love (360), English, one item field each. It does not check how many slides the post had, nor any saved picture.
- Also passed: tsc, build, creator-proof, creator-lab, word-slides (360 hands and undo, 412 ten and locked), word-drag 360, drafts. undo.mjs failed once with three other browser jobs running ("each picture as on the way", undo and redo), then passed beside one: cause not looked into.
Left: the saved picture against the screen for a post, a carousel and a before/after; each of those at both widths; words shared by slides (a drag, the note, a swipe between slides); price locked, and item words at 2 per frame, on the screen; one Save in Hindi; word-drag 412; screenshots to design/edit-all `shots/creator-words`; code review; a real phone.

# Slice 4-3, what is saved (Creator), branch `feat/edit-all`: test only, no app change; ONE FAULT OPEN
- `qa/word-creator.mjs` has parts: `PART=hands|save|shared|locked|play` (see its header; `PHOTOS`, `SLIDES`, `LANG_=hi`, `VIDEO=1`). It compares pixels of the screen (panel closed) with the saved files.
- **OPEN FAULT: undo leaves the old picture.** Move words, undo: the draft has no place any more, the ring goes home, but the picture still shows the words where they were moved. Seen for `label` and `b1.name` of cr-newin (2 slides, 412), undo with the panel open and closed, also after a slide change and a resize. Cause not found; not checked: redo beyond that, other post types, single posts, whether it was there before 61ba0cf. `hands` misses it, as it looks at the ring only. Repeat: `PART=shared PHOTOS=2 SLIDES=2 DUMP=<dir> node qa/word-creator.mjs 412 cr-newin 0 label` writes was/now/back.png. Start at what `LiveCanvas` paints when `edit` goes from a place to none.
- Passed at 412, on app code 61ba0cf (the script was changed a little after all but `locked`): save for cr-newin 1 slide, cr-newin 4 slides (word on slide 2), cr-ba (3 slides from 4 photos), cr-newin 4 slides with the app in Hindi; video of cr-newin 1 slide (first and last frame); play; locked (price, name at 2 per frame).
- Shared (`label`): moves on every slide, the note shows. FAILS: undo (above). Redo on some slides and the saved small words also failed their limits: under 0.1 of 255 off with a few pixels over 40, and 1 px of shift at dpr 2. The limit for saved words was loosened after that (best fit under half of the unmoved difference) and has not passed as a whole run.
- For the lead: `cr-newin.label` is drawn twice (corner, and by hand on the print's edge). One drag moves both, so the lower one leaves its print. Fields "drawn in several places" are locked in `PLACE_LOCKED`; this one is not. Left as it is.
- A tap on a locked word also no longer plays the motion (`placing && hit` in `onTapAt`), only opens its box.
- Left: the undo fault; everything at 360; build, creator-proof and word-drag 412 (not run); the shots were not looked at by eye.

# Slice 4-3, undo picture (Creator), branch `feat/edit-all`: cause fixed, the rest NOT done
- **Cause:** `LiveCanvas.tsx`, strip view only. One `frameInput` was reused with `Object.assign(frameInput, inp)`. `draftInput` leaves the key `edit` out when a draft has no place, so after an undo the old `edit` stayed in it and was drawn for good. Now the object is made anew when the input changes.
- Main: not affected, by reading the code (no run). The strip path is for carousels only, and `canPlace` on main refuses carousels and Creator; single posts draw the input itself. No `fix/undo-stale` branch was made. The `defineSeq` carousels of this branch take the same strip path, so they had it too (not run).
- Run: `PART=shared PHOTOS=2 SLIDES=2 ... 412 cr-newin 0 label`, fa9b30f beside the fix. Undo, mean difference from home: 0.9 on both slides before, 0.0 after. Both runs: 14 of 18.
- **Still failing in that run, with the fix, cause not looked into:**
  - slide 2, undo: a spot of about 5x15 px over 40 of 255 (box 152,547 to 157,562), mean 0.0. Slide 2, redo: a spot of 2x7 px (540,546 to 542,553). Both lie at the height of the handwritten line. The redo was clean on fa9b30f.
  - saved words against the screen, slides 1 and 2: best 2.4 and 2.0 at shift -1,0, over the limit of half of 4.3 and 3.8. Same numbers on fa9b30f. Whether it is rounding of the double size is open.
- Left, 1: compare undo, redo, Put back ("reset the word") and a reopened draft with a fresh draw of the same draft (reload, open, `screen()`), on Creator, a `defineSeq` carousel and a single post. The script does not do this yet.
- Left, 2: lock a field drawn twice on one slide. Nothing built. Found so far:
  - the second drawing is `printCaption` in `engine/doc/draw.ts`: only with the frame `print`, in lower case, cut at `·`, first part left with a ✦, last part right. So it depends on the look, the photo's sharpness and the words; the strings are not equal to the typed ones.
  - `find` in `placed.ts` already gives every string of a slide with its field. A lock read from it must not search again on each render: `isLockedNow` is called in render, for each frame (`placesNow`) and with plain keys (`label`, not `label@body`) at the text box in `Editor.tsx`.
  - the line there is `wordsFixed` ("These words stay on their shape"); a reason of its own needs English and Hindi. `PART=shared` uses `label` by default and needs another shared word once it is locked.
- Left, 3 and 4: all parts of word-creator at 412 and 360 (video, locked, Hindi too), build, creator-proof, word-drag 412, undo.mjs, the shots. Only tsc and the one run above were done.

# Slice 4-3, label on the print, specks, small words (Creator), branch `feat/edit-all`
- **Lock:** `isOnPrint` in `placed.ts` (list `ON_PRINT`: `cr-newin.label`, post and Status), used by `isLockedNow`; its own reason `wordsOnPrint` (the Hindi line needs a reader). A place saved on another frame waits and comes back. By reading the docs, no other Creator template has both a photo with `caption` and a `label` field (`cr-prices` has the field, its rows never call `printCaption`).
- **Left open:** with the frame Full bleed or garland and a photo that is not sharp, the engine falls back to the print by itself. The label is then on it twice and can still be moved, as the lock looks at the chosen frame only (asked for so).
- **Specks: not a fault, the test.** They came with nothing changed too. The strip's camera comes to rest over seconds (0.02 units off after 1 s), which shifts a letter of the tilted handwriting by a quarter of a pixel. `screen()` now takes its pictures with reduced motion, where the camera is exact. `FRESH=undo|redo` compares with the post opened anew: 0.0 on both slides.
- **Small words saved: the test.** Its clip was cut on whole pixels and the file laid over the clip, not over the slide. Laid exactly: shift 0,0 at home and moved; off by 2.7 and 1.8 at home, 2.9 and 2.2 moved (of 255). The limit is now: same shift as at home, no more than 1 further off. No app change.
- **FAULT FOUND, NOT FIXED (outside this slice):** a frame outside the job's own list is lost when a saved post is opened again. Torn on cr-newin is saved as `deckle` and opens as Print: `drafts/codec.ts:192` takes `job.options.frames` only, while Look offers more. Not compared with main.
- Checks, all at 412 on cr-newin, English: `PART=shared` (also FRESH), `PART=locked` (`ONLY=price|label|two` splits it). Not checked: 360, Hindi, video with a waiting place, cr-newin-status916 on the screen, the shots by eye.
- **Result on 4 slides, whole `PART=locked` in one run: 39 of 41, two FAILS open** (split with `ONLY`, each piece passed on slightly earlier versions of the script; `label` with 2 slides only). `PART=shared` 19 of 19, tsc and build pass.
  - "slide 4: back on the print, the label is at home": 0.3 of 255 over the slide and one pixel over 40 (248,267). Cause not looked into.
  - "name at 2 per frame: no place is kept": finds `label@body`, the waiting place the label check left just before. By reading, the script's order, not the app: look only for the name's own key there.

# Growing words, the corner handle, undo check, branch `fix/edit-grow` (from `feat/edit-all` 61ba0cf)
- A narrower box grows away from what is nearest: `pulled` in placed.ts, for single posts, carousels and Creator. `widthRange` now also gives `room`, looked at once when the drag starts (other fields where they are now, fixed labels, the end of the area; for words on several slides the neighbours on each). When that side is full the rest goes to the other side. A wider box gives the room back the same way.
- The store is unchanged: `y` is still the top, only its value after a side drag differs. Nothing that reads a place was touched. Typing more words into placed words still grows them down.
- The corner handle (`cornerAt` in WordBox.tsx) goes to the top right when 44 px do not fit below, and is kept inside what is in view. It keeps its corner while words change. The side handles are as they were: at the left or right edge of a slide part of their 44 px can still be cut off.
- `undo.mjs`: the check read too early. With the CPU 10 times slower, 5 of 40 steps were read while filtered photos were still coming; each was right a moment later. Quick undo/redo at 1, 6 and 10 times slower always came to rest on the right picture. The check now waits for the picture it expects, and has a part for quick taps on a slow phone.
- New check: `node qa/word-edges.mjs 360|412 album|story [grow]`. Pictures: design/edit-all, `shots/grow`.
- `word-fixes pull` asked for the old rule (rows grow down onto the name, the note shows); it now asks for the new one.
Left: a real phone; words shared by slides pulled narrower on the screen.

# Moved words in Creator, test pass for the test app, branch `fix/next-words`
- **Passed:** tsc, build, creator-lab, creator-proof (`sides` after a test fix), drafts 185 ok (the old AC1 `data-key` failure did not show), drafts-export 25/25.
- **word-creator, English:** cr-newin hands, save, locked, play at 412 and 360; shared at 360; save cr-ba and cr-love at 360; cr-newin-status916 hands and save at 412. Hindi: cr-newin hands and save at 360. `VIDEO=1 PART=locked ONLY=label` at 412: 30 of 30.
- **Open:** cr-newin `shared` at 412: slides 2 and 3 "words where the screen has them": saved file best at shift 0,1 (dpr 2), at home 0,0. Same when run alone. Best is 0.2 of 255 better than no shift, so likely the limit and not the app; not proven, limit not changed.
- **For the lead (not from this branch, not changed):** the share sheet's "Save / To phone" always writes the job's first format (`share/targets.ts`), so a Status 9:16 saves as the 4:5 Post, without the words moved on the Status. The Status button with "Photo instead" saves what the screen shows.
- **App change:** `isOnPrint` now follows the fallback: Full bleed or garland with a soft photo locks the label when the kit's own frame is the print. Compared with `autoFrameDoc` over 312 frame, kit and sharpness cases; not seen on the screen.
- **Test changes:** creator-proof `sides` asks for the growing rule (top never goes down, bottom never up, inside the area); it still asked for a fixed top. word-creator: "name at 2 per frame" looks for the name's own key only (was the test); `-status916` ids open the job and pick Status, and save by the Status button. "Back on the print" passed at both widths, not reproduced.
- **Not run:** undo.mjs, word-drag, word-edges, word-slides; status916 at 360; Hindi at 412 and Hindi shared or locked; a real phone.
