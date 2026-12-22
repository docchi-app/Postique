# Final Review DA: feat/creator-r1-fix3 @ 2b903a25 (against f12bee3)

**Verdict: not yet safe as the owner's test APK. Two BLOCKING bugs, both in Creator Reels made with Share.** The Personal side showed no regression in what was checked.
"RUN" = reproduced in Chromium with the real `buildCreatorDraft` / `renderDraft` / `switchCreatorFmt`, video decoded and looked at. "TRACED" = code path only.

## BLOCKING

### B1. A Reel with empty photo spots shares a video that cuts to blurred filler pictures (RUN)
- Where: `src/creator/share/render.ts:79` fills every empty slot with `neutralImg` (no `ph` mark); `src/engine/doc/compile.ts:111` drops an item only when its photo is `ph`, so in the export all 5 (Product Reel) or 3 (Before/after) items count as real and `compile.ts:113` cycles through them.
- Steps: open Product Reel, add ONE photo, Share as Reel. Same for a Before/after made as a Reel with one pair.
- User sees: the editor preview is right (one photo all through). In the shared video most segments show a washed-out blur of the photo with the name and price on it; Before/after shows a blurred pink frame for about half the clip.
- The Offer Reel does the same: one photo gives one real circle and three blurred ones. Its filter had the same `ph` test at f12bee3, so that part is older.
- Fix direction: in `prepare`, do not fill empty spots of a `reel916` / cut Creator doc; pass the `ph` placeholder (or an "empty" mark on `neutralImg`) so preview and export filter the same items. Add a test: 1 photo, preview items = export items. No current suite covers it.

### B2. After Reorder or Remove, the Reel puts names and prices on the wrong photo (RUN)
- Where: `src/creator/share/render.ts:45-52` (`variantOf` passes the draft on as it is) and `src/engine/doc/compile.ts:99-111` (a Reel reads words by position `b1..bN` and photos by position). A Post keeps words under the item id, and `moveItem` / `removeSlide` change the id order.
- Steps: Before/after Post, 2 pairs, "RED ₹100" and "BLUE ₹999". Reorder, then share as Reel. The Post export is right; the Reel shows the blue photo with "RED ₹100" and the red photo with "BLUE ₹999". Product Reel (Story format, Several products) does the same.
- Remove item 1 instead: the blue photo wears the deleted item's name and price, and the other item's words appear on an empty dark frame (removed items keep their words in the draft, `src/ui/seqEdit.ts:66`).
- The editor's format switch does the same between Post and Story: `src/creator/panels/format.ts:28` resets the ids to `b1..bn` while `raw` stays in display order (RUN on New in: ids b2,b1 become b1,b2, words unchanged). `format.ts` has not changed since f12bee3; the new Reels make it reach more posts.
- Fix direction: one helper that renames item words to match display order (and drops words of removed items) whenever the target has no `seq`; use it in `variantOf` and `switchCreatorFmt`. Between two `seq` formats keep the existing ids.

## SHOULD

### S1. Trying another format drops the chosen song (RUN)
- `src/creator/panels/format.ts:39`: `reel` is kept only when the target has `tpl.beat`. New in, Restock, Love, Festival and Before/after Post have none, but since transitions-core S4 they do carry a song.
- Steps: on a Post, open Music. The panel says music plays in Reel and Story. Pick a song, switch to Story to hear it: the song is gone, and switching back does not bring it back.
- Fix: keep `d.reel` for every Creator draft (`normalizeReel(..., creator)` already cleans it).

### S2. Looking at the Reel format loses Before/after photos, or adds an empty pair (RUN)
- `src/creator/panels/format.ts:40`: `raw` is cut to the target's slots. Post allows 4 pairs, the Reel 3. Post with 4 pairs (8 photos), Reel, back to Post: 6 photos, pair 4 empty.
- `format.ts:27-28` counts photos, not items. A 1-pair Post, Reel, back to Post becomes 2 items, the second empty.
- Fix: move the cut photos to `spare` (or keep them), and divide the filled count by photos per item.

### S3. The Before/after Reel never plays its reveal (RUN)
- `src/engine/doc/pairSweep.ts:16` animates only when `rt.mo` is set. `mo` is set only by `motionPainter` (`src/engine/export.ts:1015`); a Reel is painted by `renderFrame` with a beat clock (`compile.ts:116`), so the knob stays in the middle. Checked at 2.2, 2.6 and 3.4 s, inside and after the 2.0 to 3.2 s sweep: no movement.
- User sees a still split for the whole Reel; the signature move exists only in the 4:5 motion clip.
- Fix: drive `knobX` from the beat clock (time since the segment started) when there is no `mo`.

## LATER
- L1 (TRACED) Before/after Reel with only the After photo added: `compile.ts:111` tests the Before photo only, so with no name or price typed the item is dropped and the After photo does not show.
- L2 (TRACED) Twelve frames Short is a fixed 7 bars with no cap (`src/templates/wave3/wrapped12reel.plan.ts:16`, owner decision): 23.3 s at 72 bpm, longer than Long (about 17.5 s). Check the owner wants that for slow songs.

## Checked and fine
- Personal pixels against f12bee3 (`qa/same.mjs`, no-song): every Personal carousel, grid and puzzle identical; the only Personal story that changed is Twelve frames, which is intended (D-095). `cr-newin`, `cr-restock` and `cr-offer-reel916` differ (Creator, reworked in this range).
- Draft codec: `r1f2-codec` all ok; Hide name survives save and format switch. An unknown or missing `reel.motion` is ignored and reads as the default.
- Privacy: 468 draws per Customer love doc, no pixel of the cropped header or typing bar in any layout, frame or Hide name state. Crop and mosaic run in `photofx.ts` before a frame sees the picture, and preview, export and thumbnails share that path. The editor's own item strip shows the raw screenshot (never exported). Hide name is OFF by default.
- Caches: plan memo capped at 64, photo effects held weakly per source, export helper canvases freed.
- Suites: trans 59447, tc-s2 6757, doc-validate 59/59, factory-f3 14/15 (only the known AC-N5).
  tc-s4 36 ok, creator-share 91 ok, r1f2-codec ok.

## Not covered
- A real phone: speed, memory, image decode, audio sync by ear. No frame-time numbers were taken.
- Uploaded song and song-timed Creator clips end to end (code read only; preview and export build the song's beats the same way).
- Very long text, emoji and Hindi in the 4 new templates beyond what the suites draw. Festival got the least attention.
- Personal Reels with a song over 150 bpm, where the cut rate changes on purpose (D-088).
- Editor sheet and CSS fixes: read in part, not swept on screen.
