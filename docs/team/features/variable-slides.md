# Variable slide count (templates-v2 step 2)
Status: LIVE 99f9dee (merged 2026-12-15, owner approved; D-031) · Tier: T2 · Branch: feat/variable-slides
Report to: session_01DKV8rfyozw15ghc9a3tFzj   (use this id with send_message, not "@parent")

## Goal
Carousels whose concept is a sequence (tips, photo dump; later product, recap, BTS, wrapped bodies) get "add / remove slide" in the editor, 1 cover + N body + end, without ever losing a user's photo or text.
Owner complaint that started it: "12 months of…" with 3 slides and no way to add more.

## Non-goals (P0)
Reorder, insert-at-position, duplicate slide, wrapped/monthrecap bodies (need a designer mockup + owner OK first), stories, puzzles, and any template whose prints cross slide seams (shoreline, panorama, cutouts, seamless): those keep `layout.pages`.

## Context to read
- docs/team/START.md, features/templates-v2.md (step 2, design bar, copy rules), qa.md, architecture.md (pipeline + export sections only).
- src/engine/types.ts, render.ts, strip/pagesOf, export.ts (exportImages, swipePainter, swipeSeconds), platform nativeSave.
- src/ui/Editor.tsx (chips pager ~L528, draftEdits/sameEdits, Photos + Text tabs), LiveCanvas.tsx, strings.ts.
- src/templates/wave0/tips + dump (as merged from feat/wave0), catalogue (stretch).

## Design (from Plan DA, accepted)
- `Template.seq?: { head: Slide[]; body: Slide[] (variants); tail: Slide[]; min; max; def }` (min/max/def count BODY slides; total slides ≤ 10).
  `Slide = { slots, fields, samples, draw(SlideArgs) }`; SlideArgs = DrawArgs + `{ i, n, k, bodies, photos, num0 }`.
- `defineSeq(spec)` returns a normal Template: draw() loops slides (save, translate(i*360), clip 360×450, slide.draw; optional `under()` for paper across seams). Missing `DrawArgs.seq` → def count, so Home/Thumb/probe/harness work unchanged. With a view, draw only the slides the view touches.
- `Draft.seq: {id, v}[]`: stable instance id + variant fixed at creation (cycle A,B,A…). Never derive variant from position. Text keys `${id}.${key}`. Displayed numbers come from position.
- Slot order `[head, tail, bodies…]`; one helper `slotMap(tpl, seq)`; splice raw + crop together. Clear Editor slot-indexed state (busy[], note, marks) on add/remove.
- `pagesOf(t, layout, n)`: all ~9 call sites pass n from seq length. A template uses seq OR layout.pages, never both (qa assert).

## Acceptance criteria
AC1 +/− in the chips pager: "+" chip after the last body chip (appends, camera moves there); "Remove slide" when the current slide is a body slide. Disabled at min/max with a hint ("up to 10 slides"). Cover and end can't be removed.
AC2 Removing never loses a photo: the slide's user photos go to `Draft.spare` ("Not in your post (n)" row in Photos, tap to place); new slides fill from spare first; export ignores spare. One-level undo snackbar ("Slide 4 removed · Undo", ~6 s) restores the exact previous Draft.
AC3 Numbering and the engine-drawn counter ("04 / 06") are right after any add/remove. Copy with `{n}`/`{photos}` tokens updates while the field equals its default; once edited, the Text tab shows "Your cover says 3; you have 4 tips" (en/hi).
AC4 New body copy comes from a per-template bank in en, Hinglish and hi with ≥max entries (never blank, never Lorem). Hindi labels for buttons, hints and field labels ("स्लाइड 4 · टिप").
AC5 Export: n JPEGs in order, names zero-padded `-01…-10`, short slug; one reused 2160×2700 canvas freed at the end (width=0); peak heap at 10 slides measured and reported. Swipe video ≤15 s at max (hold shrinks, ≥0.6 s).
AC6 Discard prompt: any add/remove counts as an edit (sameEdits compares seq ids+v and spare); undo back to the start clears it.
AC7 qa/same byte-identical for every non-seq template (CI gate). Converted templates at def count give per-slide export PNGs byte-identical to their fixed versions; strip-preview diffs only at seams, listed.
AC8 w0-tips and w0-dump converted (tips: one avatar slot shared by head+tail; dump bodies A = 3 prints + note, B = 2 prints + note, prints numbered 1…N, ask "1 to {photos}"). Home card: name without count + badge "3–10 slides" — badge text comes from template data (e.g. seq min/max) that Home reads; do NOT edit Home.tsx/homeSplit.ts (owned by the wave-1 builder, running in parallel; coordinate via the lead).

## Files owned
src/engine/* (seq, render, pagesOf, export, swipe), src/ui/Editor.tsx, LiveCanvas.tsx, strings.ts, src/templates/wave0/{tips,dump}*, catalogue (only if stretch), qa/*.mjs additions. Others: ask first.

## Defaults for open questions (proceed; flag in report)
Q1 Cap → 10 slides total (Instagram allows 20; we cap for perf, swipe length, design).
Q2 Auto-grow when the multi-picker gets more photos than empty spots → SHOULD: add body slides up to max + snackbar "Added 2 slides for your photos · Undo". Skip if it endangers AC2; flag.
Q3 Text tab grouped by slide ("Slide 4 · Tip"), scrolls to the current slide → SHOULD.
Q4 Samples: keep "samples only while 0 user photos". New slides take samples from the variant pool offset so no slide/neighbour repeats; check planTiers byte budget at ~27 sample slots.
Q5 Catalogue (Creator product carousel) → stretch; otherwise P1.
Q6 Heap over ~350 MB on the 2 GB emulator → lower max for 3-photo variants; report the numbers.

## QA steps
qa.md gate, plus: harness qa.shot({seq}) at min/def/max for both templates + contact sheet (commit small renders under docs/team/mockups/variable-slides/, never public/); qa/same (AC7); qa/exports at max (10 files, names, size, CDP heap peak); qa/video (≤15 s); Playwright editor flow: add to max, remove a middle slide holding photos → spare → undo, discard prompt, Hindi labels, count warning; emulator low-end AVD: save 10 slides to DCIM in 1→10 gallery order, no OOM.

## Check-ins
Big task: reply to the lead's status ping in ≤3 lines (done / doing / blocked). Message the lead unasked, minimally, when done, blocked or waiting.

## DA outcome
Plan DA session_01DKV8rj2kwXb9rUa8tyFp8Q (2026-12-15). MUST taken (5): stable slide instances + spare (no photo loss); undo snackbar; count honesty ({n} tokens + edited-copy warning); export canvas reuse + zero-pad + swipe cap; qa/same byte-identical gate.
SHOULD: auto-grow on multi-pick, Text tab grouping, catalogue. LATER (backlog): reorder, insert-at, duplicate, wrapped/monthrecap month bodies (mockup + owner OK first).
Owner decided (D-029): 12-month recap = 2 months per body slide (6 bodies); total cap stays 10.

## Built (lead pastes from builder report at merge)
feat/variable-slides @ fc167e7, merged 99f9dee (after wave 1). Template.seq + defineSeq (src/engine/seq.ts); Draft.seq/spare, slotMap [cover+end, then pages], seqEdit.ts (add/remove/place spare/auto-grow). w0-dump (pages A=3 prints, B=2; 3–10 slides, up to 23 photos) and w0-tips (1–8 tips, shared avatar) converted; default post byte-identical (qa/same, per slide too).
Editor: "+" chip, Remove slide, inline undo bar, "Not in your post" row, auto-grow on multi-pick (undo removes only added slides; overflow never overwrites, goes to spare; Tips re-pick replaces avatar, old → spare), Text tab grouped by slide, counted copy ({n}/{photos}, plurals) + edited-number warning (en/hi, Devanagari digits), word banks en/Hinglish/hi ×8. copyText/copySetOf(tpl, set, look?, seq?).
Export: 01..10 names, one reused canvas, swipe ≤15 s, decode smaller past 10 photos, picks decoded 3 at a time. Memory (desktop headless, 23 × 12 MP): pick peak 775–787 MB (was 1332), save 1041–1129 MB vs main 8-photo 936.
Home card reads seq.badge ("3–10 slides · 6–23 photos"). QA: qa/seq-editor, seq-memory, seq-sheets. Live smoke 0 errors.
Not tested: low-end Android 2 GB AVD, iOS Safari, real phone gestures. Later: B-027.
Review DA: round 1 B1 pick memory, S1 overflow overwrite, S2 undo of auto-grow, S3 false count warning, S5 replace race, Hindi nits → fixed; round 2 Tips re-pick regression → fixed.
## Review DA findings + resolution
## Decisions (→ D-ids)
## Incidents / Later
