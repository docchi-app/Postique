# Editor v2 (direction A: pinned preview + bottom sheet)
Status: live 7737caa · Tier: T2 · Branch: feat/editor-v2 (from main; port A from design/editor-v2 @ c680f52)
Report to: session_01DKV8ripTGwZ1S89t6tHxyW   (use this id with send_message, not "@parent")

## Goal (2 lines)
Ship direction A as the only editor: the preview stays pinned and big while every tool lives in a bottom sheet with detents,
every edit replays visibly, and there is no Save button: edits autosave as drafts (feat/drafts) with a light "saved" signal.

## Non-goals
B and C, mock mode (mock.ts, MockKeyboard.tsx), ?dir switches: do not port. Crop with drag/pinch (needs a new crop model: B-030).
Drafts storage itself (feat/drafts owns it). Notifications.

## Context to read
START.md, design-system.md, qa.md, architecture.md (hot spots), decisions D-033 (owner chose A).
design/editor-v2: docs/team/mockups/editor-v2/README.md, artifact https://claude.ai/artifact/3WsnWPceVyjRRuD6kD7V3S (A first, 360 toggle),
prototype code: src/ui/Editor.tsx (dir==='a' paths), LiveCanvas.tsx (replayFrom, onTapAt), editor-v2.css, engine/luma.ts diff.
Design DA findings (in this file's DA outcome). Owner changes below override the prototype.

## Owner changes (2026-12-15, override the prototype)
O1 No Save button in the header. Header right = **Preview** (opens a full-screen preview: plays the post as it will look, Story/Status/Reels
   frame switch, and the export actions "Save to phone" / "Share" live there, reusing ExportSheet) + **↻** (replay). Header left = back.
O2 Autosave signal: after edits settle, a quiet indicator near the title: "Saving…" (only if a write takes >600 ms) → "Saved ✓" (fades after 1.5 s);
   "Not saved" (amber, tap = reason/Free up space) on failure. Never a modal, never blocks input. Driven by App's `saveStatus` prop (contract below).
O3 Spacing and margins must be better than the prototype: one spacing scale (4/8/12/16/20/24/32 px tokens in styles.css), 16 px side gutters,
   consistent sheet padding, aligned baselines, no cramped rows. Designer 2 sends a header + spacing sheet; follow it.

## Acceptance criteria
AC1 A is the editor for every template (story, carousel/seq, puzzle, Festive). Preview top fixed; never covered by the sheet, also mid-drag;
    floor ≥60% of today's card height at ≥390 px wide, ≥65% at 360×640 (full detent hides the Preview-as row, ↻ to header).
AC2 Sheet: closed/half/full detents, flick = last 3 samples projected 200 ms, close from half needs >60 px or a flick, body pull-down at scrollTop 0
    collapses, drag clamped with 0.3× rubber-band. Android back: full → half → closed → leave (App's leave flow).
AC3 Every edit replays where it shows (words → that slide/box, else quick replay), one replay 400 ms after the last change, cancel in flight;
    ↻ replays; reduce-motion shows the settled frame and replays only on ↻. Tap on preview selects the word/photo and opens its tool.
AC4 Keyboard at 360×640 (~290 px): header hides, preview zooms onto the edited box (rest dimmed), ✓ in the field row; active box outlined in all states.
AC5 Photos: strip with spares first ("N spare", tap place, ✕ drop), "All photos" grid (move, replace, remove, crop presets, undo re-selects),
    sticky action footer, selected tile scrolled into view. Carousel pager: active chip scrolled into view, edge fade, + and − pinned, − always shown.
AC6 "?" how-to in the sheet (tools unlit, "How to use ✕"); coach shown at most twice (localStorage, guarded try/catch); Preview-as Story·Status·Reels row.
AC7 O1 + O2 + O3 as written. Export output byte-identical to main for the same draft (qa/exports.mjs), Save sheet reachable only via Preview.
AC8 Perf at 360×640, 4× CPU throttle: editing p95 ≤ 50 ms; detent change longest frame ≤ 50 ms (CSS transform scale glide, re-make canvas at idle;
    pre-mount Look layout thumbs at idle). 6×: report numbers. DPR cap 1.5, preview photos 1280 px.
AC9 Hindi labels fit (no clipping), touch ≥44 px, desktop 1280 two-column works, 0 console errors.
AC10 Gates: build + tsc; qa/safezones, qa/exports (bento,w0-dump,w0-tips + a story), qa/video, wave0/wave1 editor + taps scripts updated to the new
    DOM (keep their checks), seq-editor, qa/back (Android back); new qa/editor-v2.mjs covering AC1/AC2/AC4 geometry at 390 and 360. Screens 390/360/1280 en+hi.

## Files owned
src/ui/Editor.tsx, src/ui/LiveCanvas.tsx, src/ui/editor-v2.css (or merge into styles.css editor section), src/ui/ExportSheet.tsx (entry from Preview),
new src/ui/Preview*.tsx, engine/luma.ts (prototype hit changes only), qa/editor-v2.mjs and qa scripts' editor selectors.
App.tsx belongs to feat/drafts: only the minimal prop wiring below; announce any App.tsx change to the drafts builder first.

## Contract with feat/drafts (builder: session id given by the lead; message it directly for contract questions, cc the lead)
- App → Editor props: `saveStatus: 'idle'|'saving'|'saved'|'error'`, `saveError?: 'quota'|'unavailable'`, `onFreeSpace(): void`.
- Editor → App: `onUi(ui: { tool?: string; slide?: number; detent?: 'closed'|'half'|'full' })` (debounced 500 ms; App stores it opaque in the draft).
- Editor accepts `initialUi?` with the same shape to restore. Unknown fields ignored.
- Back from the editor calls App's existing leave/requestLeave (drafts replaces the discard prompt there). Editor shows no discard UI.
- Until feat/drafts merges, App passes saveStatus 'idle' (indicator hidden).

## Defaults for open questions
Q1 Preview opens full screen with export inside → default yes (owner O1; owner may adjust after screenshots).
Q2 Desktop: preview left, sheet becomes a right panel at fixed width → default yes.
Q3 Puzzle grid in A: same sheet; preview shows the grid → default yes.

## QA steps
qa.md gate in full + AC10. Add commits only; never rebase/force-push; never merge to main; never edit docs/team INDEX/NOW/decisions.
qa-shots/ only on the branch. Owner approves screenshots before merge (T2).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked, minimally, when done, blocked or waiting. Tell the lead at 300K context.

## DA outcome
Design DA 1 (C) + Design DA 2 (A, all 5 MUST done by designer except M4 partial → AC8). Owner 2026-12-15: A approved with O1–O3.
Moved to backlog: B-030 crop with drag/pinch (new crop model); live resize during drag; long-press reorder; multi-select; multi-step undo;
swipe card for slides; hold-to-compare / swipe filters.

## Review DA findings + resolution
Round 1 (session_01DKV8rhnF36Jc61yUxhnt7o @ 6d5a199): close to mergeable. Verified: build, editor-v2/audit/back/wave1-editor/wave1-taps, same.mjs 0 diffs,
real CDP touch gestures OK, back at every detent + Preview/Save, desktop, 0 console errors. Blocking B1 stale seq-editor spare count (4 fails).
Should: S1 Photos detent 67 ms on 1/2 runs at 4× + measure finger drag; S2 reduce-motion keeps looping; S3 keyboard mode after rotation; S4 pull-down
jump from scrolled list; S5 360 header crowding with Undo, 23/23 badge; S6 half detent clips first rows (Words/Look/Type, en+hi); S7 two <44 px targets;
S8 spacing scale not really applied (104 raw px, override block); S9 dead CSS (mock keyboard, old editor rules). N3 coach counter. All sent to builder.
LATER → backlog B-031: split Editor.tsx (~2k lines, 99 hooks); landscape layout; DOM/listener growth over 20 opens (also on main).

## Built (merged 7737caa, feat/editor-v2 @ 731ba72)
Builders: session_01DKV8rhDdFA1trAbveCmHAM (port + round 1 part 1, archived ~385K), session_01DKV8ritbojW265UaDdptxy (round 1 part 2).
Editor.tsx is A only (classic/B/C/mock removed); new Preview.tsx (Plain·Story·Status·Reels, ↻, Save to phone / Share → ExportSheet);
LiveCanvas replayFrom/onTapAt/holdDraw; Thumb small-copy cache; luma slotBoxes; spacing tokens --sp-1..7/--gutter folded into rules;
optional contract props saveStatus/saveError/onFreeSpace/onUi/initialUi (App passes nothing until drafts). New qa: editor-v2.mjs (104 checks incl.
half-detent no-clip en+hi 360/390), editor-audit.mjs (44 px, clipping), editor-perf.mjs (detent + touch drag), editor-shots.mjs.
Gate all pass; same.mjs 0 diffs (exports identical). Perf 4× (detent/drag/edit p95): 50/33/33, 33/33/33, 50/33/33; 6×: 67/67/50.
Owner approved screenshots https://claude.ai/artifact/JQ9HE4Z16wKXNr9WdEzW8s and kept "Plain" in Preview (D-036).
Known/LATER (B-032): occasional 67 ms detent spike at 4× (GC/draw); drag-settle and "All photos" setDetent not in a transition; half height varies
by tool on ≤799 px tall phones (card shifts ≤18 px between tools); .slot-soft hit pad checked by computed size only. Not tested on real phones.

## Decisions / Later
