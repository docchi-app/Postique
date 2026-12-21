# Review DA: Creator R1 fix-3 (2049e2c..739162a, feat/creator-r1-fix3)

Ran the real app (vite dev, Chromium, 390x844, touch, kit with 4 photos) and clicked through like the owner. Plus code read of the diff.
Counts: **BLOCKING 2 · SHOULD 2 · NIT 3**

## BLOCKING
**B1. A Look-only first change on a new Creator post is lost on Back (no draft saved).**
Repro: Home > Creator > tap "New in" card > Look > Style > Bold (preview changes, auto-play runs) > Back to Home. Drafts store: `[]`, no Continue editing row. Same for Layout, Frame, Colours, Motion, Photo size, show toggles.
Cause: F4 made Creator posts lazy (saved on the first "real" change), but `sameEdits` (src/ui/draftEdits.ts:11-33) does not compare `d.creator` (look, layout, perFrame, show). App.tsx:290 (first save) and App.tsx:303 (`edited()` on leave) both use it, so a creator-only change never counts. Before fix-3 the draft was written on open, so this was hidden. A Words edit does save (checked).
Fix hint: compare `creator` (e.g. JSON of look/layout/perFrame/show/fmt) in `sameEdits`.

**B2. ▶ Play / auto-play clip is stretched: the overlay fills the whole preview box, not the card.**
Repro: open New in (Post 4:5) with the Items sheet at half > tap ▶. Overlay measured CSS 365x372 (AR 0.98) while the bitmap is 365x456 (AR 0.80): the clip is squashed and wider than the still card (covers the neighbour peek and dark sides). Every auto-play after a Words/Look change shows it.
Cause: `.cr-mplay-cv { inset:0; width:100%; height:100% }` (src/creator/creator.css:1099) on the strip box, bitmap sized to the clip's aspect (src/creator/MotionPlay.tsx:80-82).
Fix hint: place the overlay on the current slide's rect (the preview's view of slide `slide`), or object-fit: contain with the card's size.

## SHOULD
**S1. Today card "Edit"/"Share" open a different post than the card shows.**
Repro: open the "New in" kit card, edit Words, back. Today card (job New in) still shows the Today photo (bottle) and now "Start new"; tap Edit: opens the kit-card draft (rickshaw, "Fresh stock"). Share shares that draft. Also after "Add today's photo" the new photo never reaches Edit.
Cause: `todayDraftOf(job)` matches by job only (src/creator/draft.ts todayDraftOf; CreatorFeed.tsx:153). Suggest keying today's draft by source (Today vs card) or by first photo id, or let Today's photo start a new post.

**S2. A throw inside the clip leaves a stuck overlay (possible "black preview" after a Words edit).**
`tick` in src/creator/MotionPlay.tsx:86-93 has no try/catch: if `painter.draw(t)` throws (the same per-frame doc compile F4 guarded in LiveCanvas), rAF stops, `playing` stays true and the overlay canvas (z-index 8, cleared bitmap) covers the preview until tapped. Auto-play fires 400 ms after every Words edit, so this path matches the owner's symptom. Wrap draw in try/catch and `stop()` on error.

## NIT
- N1. Black-preview fix (F4) is plausible for the "bitmap cleared on resize" and "frame threw, loop died" classes; I could not reproduce either way headless. Not covered: 2D context loss (no `contextlost`/`contextrestored` handling anywhere; the editor loop redraws every frame so it should self-heal) and S2 above. Owner phone retest still needed.
- N2. Share intake (src/creator/Intake.tsx:329) still writes the draft on open (by design per F4: it brings new photos), and does not continue today's draft. OK by the owner rule? Worth one line to the owner.
- N3. `editKey={d}` (src/ui/Editor.tsx ~1669): any new draft object stops a running clip, including no-op `set()` calls; harmless today.

## Checked OK
- Open card + Back with no change: no draft written. Words edit: one draft, "Saved as draft"; reopen continues it; "Start new" shows on the card and on Today.
- Typing in Words: auto-play starts after the pause, textarea keeps focus and caret through it.
- Look change auto-plays at ~400 ms (none at 300 ms, playing at 800 ms).
- Layout row at 390 px: 1/frame Hero | Full bleed | Side caption; 2/frame Side by side | Stacked | Big + small; pills fit, scroll at the edge. Stacked renders correctly.
- Export/share/video all build input via `creatorDraw`, which carries `layout`. Codec keeps per-count layout, drops junk.
- Not run (time): Status 9:16 layout pass, Restock layouts on screen (L2's 936-post QA covers geometry), Hindi strings.

## Re-check @ f1dcee1 (F7), app at 390x844
- **B1 PASS.** New in card > Look > Bold > Back: one draft saved (was none).
- **S1 PASS.** With a kit-card draft of New in today, Today › Edit opens a fresh post with the Today photo ("1 of 1 photo"); opening it and going back without a change writes nothing.
- **S2 PASS** (code): `painter.draw` is wrapped in try/catch and calls `stop()` on a throw (MotionPlay.tsx tick).
- **B2 Post 4:5 PASS.** Overlay 300x375 at x 45, aspect 0.80 = bitmap, lies exactly on the still card (Items and Look sheets).
- **B2 Status 9:16 STILL BLOCKING.** With the Items sheet at half, overlay is x 112, w 300, h 533: it runs 22 px off the right edge of the screen and is much bigger than the still card (~210 px wide), so the clip jumps right and grows when it plays.
  Cause: src/creator/MotionPlay.tsx (B2 block) takes the card width from the box width (`cw = lr.width/(1+2*PEEK)`) and only clamps the height (`ch = min(lr.height, ...)`). A 9:16 card in a short box is height-limited: also compute `cw = ch*1080/plan.H` when the height clamps, and centre on that. The left offset looks wrong too (112 for a centred 300 px card in a 390 box); worth checking `lr.left - pr.left` against the real offsetParent.
- **@33a63aa B2: Post 4:5 PASS; Status 9:16 FAIL.** Post: overlay 281x351 at x 55, aspect 0.80, on the card. Status: tap Status 9:16, then the Items tab (the sheet closes and the preview grows). The clip that auto-plays from the format change is 197x351 at x 30, y 115, a small box in the top-left of a still card about 300 px wide. Cause: the overlay rect is computed once when the clip starts (MotionPlay.tsx B2 block). Auto-play starts 400 ms after the switch while the box is still resizing, and the rect never follows. Fix hint: recompute it on a ResizeObserver of `.live` (or every tick), or stop the clip when the box resizes. The full-sheet case was not measured (the drag step in my harness timed out).
- **@f12bee3 B2 PASS.** Status 9:16 after the format switch: overlay 300x533 at x 45, y 123 (live box 390x578), lies on the still card (shop line, slide label and slide edge line up). Post 4:5: 281x351 at x 55, aspect 0.80. Full-sheet case still not measured.
