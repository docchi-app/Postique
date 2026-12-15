# Polish batch 1 (B-026 legacy copy, B-027 variable slides polish, B-028 arch taps + N2)
Status: live a0c7c52 · Tier: T1 · Issues: B-026, B-027, B-028 · Branch: fix/polish-1
Report to: session_01DKV8ripTGwZ1S89t6tHxyW   (use this id with send_message, not "@parent")

## Goal (2 lines)
Kill copy that goes stale on 1 Jan, keep variable-slide words/photos/bank stable across remove/add, make arch photos
tap like arches, and fix Festive "My words" after an occasion switch. Owner approved scope 2026-12-15 (T1: lead merges).

## Non-goals
No new templates, no UI redesign, no hidden-template copy except S3. No "Not in your post" row for removed words (LATER).
No precise ogee path (ellipse is enough). No timing change for non-seq or ≤7-page swipe videos.

## Context to read
- KB: START.md, qa.md, architecture.md (hot spots), features/variable-slides.md, features/wave1.md (N1 IST pattern, N2), D-029/D-031 in decisions.md.
- Code (from Plan DA, main 8c2ac60): `src/templates/wave1/festive.ts:478-518` `current()` + getter pattern; flashcut.ts:19-20, dumpgrid.ts:33,
  dump.ts:45, birthday.ts:27, puzzle.ts:28, cover.ts:19, split.ts:17, monthrecap.ts:20,39; classic.ts:33,61-70, editorial.ts:28;
  `src/engine/seq.ts` nextSlide/bankText/bankIndex/samplesOf; `src/ui/seqEdit.ts` removeSlide (l.65); `Editor.tsx` chips-pager (~722),
  mineRef (293, 1022-1033), occasion switch (~579); `styles.css:1728-1758`; `export.ts:339-359` swipeHold;
  `src/engine/luma.ts` roundPhotos/Rec/noteCover/hitSlot (183-200); `wave1/festive.ts` jharokha 179 / archPhoto 191; `wave1/birthday.ts` arch 59 / photoIn 163.

## Acceptance criteria (testable)
AC1 (M1) Dump: grow to 6 slides, edit b4's words, remove b4, wait 7 s (undo gone), press "+": the new slide is b4 again with the edited words
    and its spare photos. `removeSlide` keeps `id.*` text keys; `nextSlide` reuses the lowest free id number; variant v = (idNum-1) % body.length.
    Pure appends from default give the same ids/variants/words as main. Extend qa/seq-editor.mjs.
AC2 (M1) 30 random add/remove cycles on Photo dump and Tips: no two present body slides share bank words; ids never exceed the template max
    (confirm max bodies ≤ bank size 8, else clamp and say so). Node/qa test.
AC3 (M2) 0 user photos, remove a middle slide: every other slide's sample ids unchanged (samplesOf offset derived from id, not a running counter).
    Default seq byte-identical to main.
AC4 (M3) New `src/templates/datecopy.ts` with injectable `now` (harness can pin it; resolved once per draft so copy never flips mid-session
    and copySetOf doesn't go "custom"). Festive's current() moves onto it unchanged in behaviour. Defaults, en + hinglish (+ hi where present):
    flashcut "THIS WEEKEND WAS A MOVIE" / title "THE WEEKEND"; dumpgrid "camera roll, sorted ♡"; dump "the week, mostly";
    birthday date = today dd.mm.yyyy; puzzle "HELLO {coming year}" 15 Dec–15 Jan else "the feed, refreshed"; cover "VOL. 03 — {MON YYYY}";
    monthrecap current month/year; split "2026" → "now". Hinglish: pick from audit 1B bank lines or write natural short Hinglish; list them in the report.
AC5 With now pinned to 15 Dec 2026, 2 Jan 2027, 20 Jan 2027: no "2026", "december"/"DEC 2026" (except as the pinned current month) or "SUMMER"
    on any visible Home template; puzzle reads HELLO 2027 / HELLO 2027 / the feed, refreshed; birthday shows the pinned date. English and Hinglish.
AC6 (M4) Engine hook `photoShape('rect'|'round'|{arch:k})` (roundPhotos(on) kept as a wrapper); Rec gets `arch`; hitSlot tests the ellipse
    `(u/0.5)² + ((k−v)/k)² ≤ 1` when v < k. Festive k = 0.42w/h, birthday k = (w/2)/h. Taps in both top corners above the curve select nothing;
    arch centre and straight sides select the photo. Pixels unchanged. Extend qa/wave1-taps.mjs; qa/wave0-taps.mjs (round) unchanged.
AC7 (M5) Festive: type own words, switch occasion, switch to English, then "My words": only typed fields come back; others show the new
    occasion's defaults. mineRef updated with swapLookText outside the set() updater. qa/wave1-editor.mjs.
AC8 (S1) Seq posts with ≥8 pages: PAN 0.45, intro 1.8 → ≥0.9 s hold per slide at 10 slides, total ≤15 s. Non-seq and ≤7-page videos byte-identical.
AC9 (S2) Seq templates reserve 2 chip rows from the start (no layout jump when the 7th chip appears); "+" chip always visible. CSS only. Screenshot 390 px.
AC10 (S3/S4) classic handle default "" with `if (handle)` guard on rule + handle; editorial "words & photos by me". qa/contact.mjs captions use pagesOf/layoutSlots.
AC11 Gates: build + tsc clean; qa/same.mjs byte-identical everywhere except the listed AC4 copy templates (harness date pinned; list expected diffs);
    qa/safezones.mjs (check long Hinglish, flashcut 5 beat words); qa/wave0.mjs, qa/wave1.mjs, qa/exports.mjs w0-dump,w0-tips + bento; qa/video.mjs;
    Hindi mode screenshots 390/1280 of changed screens; 0 console errors.

## Files owned (others: ask first)
src/templates/{datecopy.ts (new), flashcut, dumpgrid, dump, birthday, puzzle, cover, split, monthrecap, classic, editorial}.ts,
src/templates/wave1/{festive,birthday}.ts, src/engine/{seq,luma}.ts, src/engine/export.ts (swipeHold only), src/ui/{seqEdit.ts, Editor.tsx}, src/styles.css (chips only), qa/*.
Nobody else is in these files during this batch.

## Defaults for open questions (proceed on these; flag in report)
Q1 Removed words lost when switching copy set (copyText rebuilds from present slides) → default: acceptable, document it.
Q2 Birthday date when user never edits → default: today at draft open (pinnable), dd.mm.yyyy.
Q3 Max body slides > 8 for a template → default: clamp new-slide ids to the bank size; report it.

## QA steps
qa.md gate in full (steps 1–5). Commits: (1) B-026 copy + datecopy + harness pin + S3/S4, (2) B-027 seq + chips + swipe, (3) B-028 hook + N2.
Add commits only; never rebase/force-push (classifier blocks it; use a new branch name if needed). Never merge to main; never edit docs/team INDEX/NOW/decisions.

## Check-ins
Reply to the lead's status ping in ≤3 lines (done / doing / blocked). Message the lead unasked, minimally, when done, blocked or waiting.
Report AC1..AC11 pass/fail with evidence + "not tested" + a "Built" section (what changed, key functions, edge cases).

## DA outcome
Plan DA session_01DKV8rgjxqo8aZTaeVvRzjP. MUST taken: M1–M5. SHOULD taken: S1–S4. Card sublines min–max already done (homeSplit.ts cardLine) → dropped.
Moved to LATER (backlog): hidden templates' "DEC 2026"; removed words in "Not in your post"; precise ogee hit path.

## Built (lead pastes from builder report at merge)
Merged a0c7c52 (branch bd17ba3 + round-1 fixes 8d59363). Builder session_01DKV8rhkqhszdvoXiUL4tWz.
- `src/templates/datecopy.ts`: nowMs/pinNow, per-draft IST snapshot dateCopy() refreshed in newDraft, byDate() memo for getter `fields`/`copy`; `recap` = previous month on days 1–5. Festive current() reads the snapshot. Harness pins 15 Dec 2026 12:00 IST (qa.setNow).
- B-026 date-aware copy: flashcut, dumpgrid, dump, birthday (today), puzzle (HELLO {year} 15 Dec–15 Jan, else "the feed, refreshed"), cover (VOL. 03 — {MON YYYY}), split ("now"), monthrecap (+ outro "see you in {next month}"), plus w0-dump, w1-scrapbook, ticket, dayinlife (lead-approved extension). Hinglish sets on these. classic empty handle + guard; editorial "by me". qa/contact.mjs per-look captions.
- B-027: nextSlide = lowest free id, variant (idNum-1)%variants; removeSlide keeps id.* text only if edited (bodyEdited); samplesOf id-derived offsets; `.chips-pager.seq` reserves 2 rows; swipe from 8 slides pan 0.45 / intro 1.8 (10 slides = 15.00 s, 0.97 s hold).
- B-028: luma.ts photoShape('rect'|'round'|{arch:k}), ellipse hit when v<k (roundPhotos removed; kit.ts uses photoShape('round')). Editor occasion switch + chooseLayout swap mineRef.
- New QA: qa/datecopy.mjs, qa/seq-cycles.mjs; extended seq-editor, wave1-taps, wave1-editor.
- Not tested: real phones, iOS Safari, Firefox WebM, a tab open across midnight (Home thumbs keep the old date until the next draft).
## Review DA findings + resolution
Round 1 (session_01DKV8riBHsKNan3eoQvrQ7g, @bd17ba3): no blocking. Reran build, same (only listed copy diffs), datecopy, seq-cycles, seq-editor,
wave1-editor, taps, video, safezones: all pass. Taken: S1 drop unedited removed-slide keys (else a re-added slide keeps the old language);
S2 Hinglish fixes (flashcut "YEH WEEKEND EKDUM FILMY THA"/"END TAK DEKHNA", cover "main character, bas", dumpgrid "camera roll se, chun ke ♡",
birthday "aaj sab maaf, birthday hai"); S3 festive default occasion from the per-draft snapshot; N2 recap/w0-dump cover use the previous month on days 1–5.
Accepted as is: N1 roundPhotos removed (spec deviation, caller moved to photoShape('round')); N3 thin Hinglish sets on ticket/birthday; N4 romanisation; N6 re-added slide goes to the end.
## Decisions (→ D-ids)
## Incidents / Later
