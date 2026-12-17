# B-041 sheet touch, Type half scroll, carousel under header
Status: live 101bffd · Tier: T1 (owner bugs, utmost priority) · Issues: B-041 · Branch: fix/sheet-touch (from main)
Report to: session_01DKV8rgtwq7o6zXMSDe4a8s   (use this id with send_message, not "@parent")

## Goal (2 lines)
Every swipe inside every sheet/overlay scrolls on the FIRST touch, wherever it starts (thumb, pill, tile, label, gap), like Instagram/CapCut.
Type sheet scrolls at half; carousel preview never sits under the header.

## Non-goals
No new sheet design, no detent changes, no music (W3) work. Don't touch src/audio or music files.

## Context to read
docs/team/START.md, qa.md "UI polish", features/editor-v2.md (sheets/detents).
Design DA report: branch design/b041-audit 8cbb20b, docs/team/reviews/b041-design-da.md (root causes with file:line), qa/sheet-touch.mjs (gate), qa/sheet-sweep.mjs, qa-shots/b041/.
Bring qa/sheet-touch.mjs and qa/sheet-sweep.mjs onto your branch (git checkout origin/design/b041-audit -- qa/sheet-touch.mjs qa/sheet-sweep.mjs); never the shots.

## Root causes (Design DA)
1. src/styles.css ~1978-1993: `[role=dialog] *`, `.a-sheet *`, `.sheet-wrap *`, `.note-wrap *`, `.pv *` set overscroll-behavior: contain on every descendant; every overflow:hidden box becomes a scroll-chain end in Chromium/WebView, so a swipe that starts on a thumb/pill/tile scrolls nothing.
2. Same cause for the Type sheet at half (body overflows 52-65 px).
3. Editor.tsx ~1054 cropU + editor-v2.css ~238-243 pull .preview up 22.5 px; .sample-chip top:10px (styles.css ~1851) lands in the cut band; `.v2-fit.top` picks up the global `.top` rule (styles.css ~231: padding 0, sticky, z 5).

## Acceptance criteria (testable)
AC1 Remove the `*` descendant selectors. overscroll-behavior: contain only on the real vertical scrollers (.a-scroll and each overlay/dialog body); horizontal rows (.hrow, .tstyles, .seg-scroll, .filters, .layouts, .swatches, .type-opts, and any other x-scroller you find) get overscroll-behavior-x: contain, -y: auto, so a vertical swipe on a row scrolls the sheet body. Page behind stays locked (qa/scroll-lock.mjs green; no chaining to the page).
AC2 qa/sheet-touch.mjs (real CDP touch, mobile emulation, 390 en + 360 hi × carousel/reel/story × every editor tool × every detent): 0 FAIL. The DA saw 14 sequence-dependent fails after the CSS fix (first swipe ~60 ms after a detent change/tool open; filters row after a tap): fix the cause or prove with evidence that it's a harness artefact (e.g. a swipe sent mid-animation that a human can't do), and make the gate wait only as long as a human would (≤150 ms).
AC3 Extend the gate to every other overlay: Export sheet, Settings sheets, drafts sheets/menus, Preview (.pv), any dialog with a scroller. 0 FAIL.
AC4 Editor.tsx ~1794: the touchmove listener on .a-scroll becomes passive (no main-thread wait before scroll); keep pull-to-drag of the sheet working via overscroll-behavior-y and the existing drag logic. Detent drag from the handle and pull-down-at-top still work (qa/editor-v2.mjs green).
AC5 Type sheet at half: scrolls to the Animation row; the next row visibly peeks (≥ 24 px, or a fade at the bottom edge) so the user can see there's more. Every sheet × detent reaches its last row (qa/sheet-sweep.mjs).
AC6 Carousel: rename `.v2-fit.top` so the global `.top` doesn't apply; restore the 8 px gap under the header; .sample-chip sits at --ct + 8px, fully visible. 0 clipped in the sweep (40/40 carousel sheets now fail). Story/reel unchanged (qa/same.mjs or shots compare).
AC7 SHOULD: the slide chip "4" isn't cut by the pinned "+" at 390.
AC8 No regressions: qa/editor-v2.mjs, scroll-lock.mjs, back.mjs, home-tabs.mjs, drafts-ui.mjs, seq-sheets.mjs, feed.mjs green (or same failures as main, proven on main).
AC9 Android: real touch on the CI emulator (adb shell input swipe starting ON a photo thumb and ON a pill, in the Photos and Type sheets at half): the row/body moves on the first swipe. Add it to android/ci as a short script if feasible; otherwise run once by hand in CI and report. Time-box 45 min; report if blocked.
AC10 Owner shots (UI polish checklist, qa.md) on branch design/sheet-touch (never on fix/sheet-touch): carousel editor at half/full 390 + 360 hi, Type sheet at half showing the peek, photo strip mid-scroll. Plus a short screen recording (webm) of real-touch swipes starting on thumbs/pills, if easy.

## Files owned
src/styles.css, src/editor-v2.css (or wherever editor-v2 styles live), src/ui/Editor.tsx (touch/scroll + preview offset only), qa/sheet-touch.mjs, qa/sheet-sweep.mjs, android/ci (new touch script only). Others: ask.
Keep the diff small; W3 (feat/music-w3) also edits Editor.tsx: at the end, do a test merge of your branch into origin/feat/music-w3 locally and report conflicts (don't push that merge).

## Defaults for open questions
Q1 Peek vs fade for "more below" → default: make the half detent ~24 px taller for Type only if that fits; else a bottom fade on .a-scroll when it can scroll.
Q2 A row that also needs vertical drag (e.g. tiles grid) → default: osb auto on both axes for non-scrollers; never contain on non-scrollers.

## QA steps
qa.md gate + UI polish checklist; simplify + code-review skills before reporting; AC-by-AC report with numbers (gate FAIL counts before/after).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting. Never wait for a "go". Only you dispatch CI on fix/sheet-touch; never foreground-poll CI for long (use send_later to check back). Report at 250K context and hand off from your last pushed commit. Push only to fix/sheet-touch and design/sheet-touch; never main; no force-push.

## DA outcome
MUST taken: #1 osb `*` (AC1-3), #2 (AC5), #3 (AC6), other overlays (AC3). SHOULD taken: passive touchmove (AC4), Animation peek (AC5), slide chip (AC7). Android pass moved to builder (AC9).

## Built
fix/sheet-touch 45d2d84 (8 commits). osb contain only on real scrollers; x-rows osb-x only; staggered rise animation now opacity-only (transform killed swipes ~300 ms); passive body touch listeners; Type half +10 px (--a-half-x 64/80); .a-scroll scrollTop 0 on tool change/open; .v2-fit.top → .hug, chip at --ct+8. Gates: qa/sheet-touch.mjs 54→0 FAIL, qa/overlay-touch.mjs 25/25, qa/sheet-sweep.mjs 0 MUST; android/ci/touch.sh + `touch` job (adb swipe). Design DA re-check PASS (design/b041-audit). Owner page KewMwGQHRkXFs7qe1zyYVa.
