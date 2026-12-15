# Wave 1 templates + Personal | Creator Home
Status: LIVE 7c629c1 (merged 2026-12-15, owner approved shots; D-031) · Tier: T2 · Branch: feat/wave1 (from main, port from design/wave1)
Report to: session_01DKV8rfyozw15ghc9a3tFzj   (use this id with send_message, not "@parent")

## Goal
Ship the 6 owner-approved wave-1 templates and the Personal | Creator Home exactly as the approved renders (design/wave1, docs/team/mockups/wave1/ incl. home/), hardened like wave 0.
Festive card must be live well before Lohri (13 Jan).

## Non-goals
Variable slide count (separate spec, parallel builder: features/variable-slides.md); legacy copy pass (separate T1); new Editor UI (see Files owned).

## Context to read
START.md, features/templates-v2.md (design bar, copy rules), qa.md, design/wave1: docs/team/mockups/wave1/README.md + renders + home/, src/templates/wave1/*, src/ui/homeSplit.ts, Home.tsx diff, qa/wave1.mjs, qa/wave1-hifi.mjs. Main after feat/wave0 merge: src/templates/wave0/kit.ts.

## Acceptance criteria
AC1 Scrapbook page, Trip (5), Besties (3), Birthday (4), Before/after, Festive card in TEMPLATES, pixel-matching the approved renders at default copy (list any diff with before/after).
AC2 One Home card per concept: Scrapbook (1 or 3 slides), Before/after (1 or 3 pairs) and Festive (1 or 3 slides) are each ONE card; the 1-vs-3 choice is a look/layout chip in the editor (existing `layouts` "looks, not photo counts" mechanism), default = the 1-slide version. Subline "1 or 3 slides".
AC3 Festive occasion: a choice the user can change (Lohri, Sankranti, Republic Day, General [Holi/Eid via copy]) via the existing layout/look chips, NOT tied to the colour swatch. Default occasion = the next upcoming one by date (Lohri until 13 Jan, Sankranti until 14 Jan, Republic Day until 26 Jan, then General). Colour swatches stay free; each occasion picks its matching swatch as default only. Copy defaults follow the occasion until the user edits a field.
AC4 Republic Day: no flag, no emblem, no Ashoka chakra (bunting in saffron/white/green only).
AC5 Home Personal | Creator segmented control as in home/ renders: counts per side, shared templates on both sides, "New" chip on wave-1 cards, badges/sublines with REAL counts ("5 slides", "1 or 3 slides", "Story · 4 photos") until variable slides ships. Remembered side (localStorage, try/catch). Hindi strings. Back button: unchanged order (qa/back passes).
AC6 One shared kit: merge design/wave1 kit.ts into wave0's kit (no duplicate helpers); discard the wave0 draft copies on design/wave1 (main's wave0 wins).
AC7 D-029 copy rules: "you / me", no sample names, @handle empty → hidden; Hinglish/Hindi example copy via the existing "Example words" switch.
AC8 Hardening as wave 0: every type pack fits, any accent readable (hero text contrast ≥4.5 on dark grounds), 3 bad photos, exact taps on rotated prints/arches, off-screen slide culling, no per-frame shadowBlur (pre-render static shadows/paper), exports (images + swipe video) and native save order.
AC9 qa/same: every existing template pixel-identical vs main; perf: smooth.mjs swipe on the new carousels no worse than catalogue/shoreline (report p50/p95).

## Files owned
src/templates/wave1/*, src/templates/wave0/kit.ts (merge only), src/templates/index.ts, src/ui/Home.tsx, src/ui/homeSplit.ts, src/styles.css (Home section), strings.ts (Home + template labels), qa/wave1*.mjs, qa/harness.ts.
NOT owned (variable-slides builder owns them): src/engine/*, src/ui/Editor.tsx, LiveCanvas.tsx, src/templates/wave0/{tips,dump}. If wave 1 needs an Editor change, stop and ask the lead.

## Defaults for open questions (proceed; flag in report)
Q1 Home default side → Personal; Creator-only users get remembered side.
Q2 If AC2/AC3 can't be done with existing layout chips without touching Editor.tsx → ask the lead before changing Editor.
Q3 Mockup JPGs stay on design/wave1; nothing under docs/team on this branch (lead edits the KB on main).

## QA steps
qa.md gate + qa/wave1.mjs, qa/same, qa/back, qa/feed, qa/exports (new carousels), qa/video, qa/nativesave, qa/safezones, smooth.mjs swipe; screenshots at 390 px of Home both sides + each new editor, Hindi mode.

## Check-ins
Big task: reply to the lead's status ping in ≤3 lines (done / doing / blocked). Message the lead unasked, minimally, when done, blocked or waiting.

## DA outcome
Design per templates-v2 process (no Plan DA: renders approved by owner after audit 1B brief). Owner answers 2026-12-15: real counts until variable slides; Festive colour default but occasion changeable; one card per 1/3 variant (lead default, owner asked for explanation); no flag/emblem.

## Built
feat/wave1 @ 231cc69, merged 7c629c1. Scrapbook page, Trip (5), Besties (3), Birthday (4), Before/after, Festive card; Home = Personal 18 | Creator 10 (explicit lists in ui/homeSplit.ts, side in localStorage, counts from templates, New chip, Hindi); 9 retired templates hidden:true.
Scrapbook/Before-after/Festive = one card each; 1|3 slides = layout chips (Layout.pages). Festive occasions Lohri/Sankranti/Republic Day/General = chips (8), default per draft in IST: Lohri 1 Dec–13 Jan, Sankranti 14–15 Jan (Makar Sankranti 2027 = 15 Jan), Republic 16–26 Jan, else General.
Editor exception (lead-approved, commit 5963238 + d419157): Layout.accent/text/hinglish swap swatch + words on chip tap only where still the old look's defaults; LayoutThumb fills with Layout.accent; strip hint only when >1 slide.
One kit (wave0/kit.ts). Legacy keepers' defaults moved to D-029 copy (bestie, cover, ticket, birthday, drop, catalogue); COPY_PASS removed. qa/same now reseeds per shot.
QA: qa/wave1{,-editor,-taps,-slices,-contrast,-exports,-hifi}.mjs; contrast min 4.66. Live smoke: Home shows Creator/Festive/Trip, 0 console errors.
Not done: arch taps bounding box (B-028); fitLines memo, static texture sprites, shared font helpers, Template.categories removal; not on a real phone/iOS. Shots: branch review/wave1-shots (never merge).
## Review DA findings + resolution
Round 1 (0 blocking): S1 qa/same false diffs from shared random stream → reseed per shot; S2 Home/editor copy mismatch on 6 legacy cards → defaults moved to D-029; S3 Sankranti 2027 = 15 Jan, kicker "Makar Sankranti", no "long weekend"; S4 9 templates off Home → hidden:true (owner: keep hidden), Then/now on P+C; N1 IST per-draft default; N4 evergreen card line; N5 pennant visibility. Round 2: clean. Left: N2 My-words across occasions, N3, N6 arch taps (B-028), N7.
## Decisions (→ D-030)
## Incidents / Later
