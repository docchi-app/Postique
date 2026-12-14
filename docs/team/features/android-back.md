# Android back button (standard navigation)
Status: live (merged 1bcfd67) · Tier: T1 · Branch: fix/android-back
Report to: session_01DKV8rg8Y8HYnRCZycSHkqx   (use this id with send_message, not "@parent")

## Goal (2 lines)
Owner 2026-12-14: "on any screen if I press back it closes the app; must work like a standard app". The Android back button/gesture
must step back one level at a time, like any Android app. Pulled forward from B-019.

## Non-goals
Predictive-back animation (later). iOS. Any visual change.

## Context
src/App.tsx already pushes a history entry when the editor opens and listens to popstate (web back works). In the app, Capacitor has no
@capacitor/app plugin, so hardware back finishes the activity. Overlays: Save sheet (App.tsx `exporting`), editor panels/notes/guide
(src/ui/Editor.tsx), measurement panel (src/platform/MeasurePanel.tsx), photo-credits dialog (src/ui/Credits.tsx), any other modal you find.

## Acceptance criteria
AC1 Add @capacitor/app (exact 8.x version matching core 8.7.x) and register a backButton handler on native only.
AC2 Back order: an open overlay (Save sheet, measurement panel, credits, soft-photo note, any sheet/dialog/expanded panel) closes first;
    then the editor returns to Home with Home's scroll position restored; on Home, the app goes to the background (App.minimizeApp(),
    standard Android behaviour), never a white screen. While an export is running, back does nothing (or cancels safely; your call, report it).
AC3 The on-screen keyboard open → back hides the keyboard only (Android default; verify it is not swallowed).
AC4 Web: browser back behaves the same (overlay closes before leaving the editor) without breaking today's editor back; refresh in the
    editor does not leave a stale history state that needs two backs. Closing an overlay with its own X/scrim does not leave a dangling history entry.
AC5 One small mechanism (e.g. a LIFO stack of close handlers in src/platform/back.ts used by overlays), not per-component hacks.
AC6 qa: build clean; a Playwright test (qa/back.mjs) drives the web: open template → open Save sheet → back closes sheet → back to Home
    with scroll restored → (native path simulated by calling the handler) Home → minimize called. Emulator smoke in android.yml: add one
    `adb shell input keyevent KEYCODE_BACK` step from the editor and assert the app is still in the foreground on Home (if feasible in < 1 h; else report).
AC8 Discard prompt per Q1; qa/back.mjs covers: edited → back → dialog → Keep editing stays; → Discard goes Home; unedited → no dialog.
AC7 qa/exports and qa/safezones still pass; CI green; APK link in report.

## Files owned
src/platform/back.ts (new), src/App.tsx (popstate/back code only), overlay components' open/close wiring (Editor.tsx, ExportSheet.tsx,
MeasurePanel.tsx, Credits.tsx: only the lines that register/unregister close handlers), package.json/lock (@capacitor/app only),
android/ (cap sync output), android/ci/smoke.sh, qa/back.mjs.
Parallel builders: feat/smooth-preview (Editor.tsx open choreography, LiveCanvas, MeasurePanel jank meter) and feat/webcodecs-export
(export.ts, ExportSheet progress). Keep your edits in their files minimal; rebase on main before reporting.

## Defaults for open questions (proceed; flag in report)
Q1 OWNER DECIDED (2026-12-14): ask before discarding. Leaving an edited editor (back button, browser back, or the editor's own back/X)
    shows an in-app styled dialog (not window.confirm): "Discard your changes?" with Keep editing (default) / Discard. Hindi strings too.
    "Edited" = any change since the template opened or since the last successful save; nothing changed → leave with no prompt.
    Back while the dialog is open = Keep editing. On web, a cancelled browser back re-pushes the history entry so state stays consistent.
Q2 Home back → minimizeApp (not exit, not "press again to exit").

## QA steps / Check-ins
qa.md gate. Reply to the lead's status ping in ≤3 lines; message the lead unasked when done, blocked or waiting. Never edit docs/team INDEX/NOW/decisions; never merge.

## Built
## Review DA findings + resolution

## Built (merged 1bcfd67)
- platform/back.ts LIFO close stack + useBack(); Home back → minimizeApp; editor back → DiscardDialog when edited (draftEdits.ts sameEdits(): by value, raw by identity).
- Review DA fix round 1: `opening` flag cancels an in-flight open on back (web + native); dialog modal (aria-modal, Esc = Keep, focus trap/return); AC3 keyboard back verified on emulator (CI emulator now 4 GB RAM).
- Known/LATER: web Home overlays + browser back leave the site (N2); native Download never marks saved (fine while native save = NOT_YET); back during Save-sheet close animation swallowed (N1).
