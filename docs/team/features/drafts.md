# Drafts + come-back notifications (everything on the phone)
Status: planned (mockups) · Tier: T2 · Issues: owner ask 2026-12-15 · Branch: design/drafts (mockups) → feat/drafts (R1), feat/draft-nudges (R2)
Report to: session_01DKV8ripTGwZ1S89t6tHxyW   (use this id with send_message, not "@parent")

## Goal (2 lines)
Never lose an edit: autosave drafts on the device and let users continue from Home; on the Android app, gently bring them back
to an unfinished draft with a local notification. No server, no upload, no analytics: nothing leaves the phone.

## Non-goals
No cloud sync, accounts or server push. No web notifications (impossible without a server). No notification thumbnail (LATER).

## Plan DA outcome (session_01DKV8rjrgEkyYWpp9iuvQ8B, 2026-12-15)
- Draft state lives in src/App.tsx (draft, draftRef, savedDraft, edited/sameEdits, DiscardDialog, leave/requestLeave/popstate) → R1 can ship
  without touching Editor.tsx; editor-v2 only later exposes an opaque `ui` getter (tool/slide).
- MUST: M1 `src/drafts/` (db.ts, codec.ts) IndexedDB stores `drafts` {id,v,tplId,json,ui?,updated,status,bytes,snap} + `photos` {id,blob,refs};
  original photo bytes copied into IDB at pick time; JSON debounced 800 ms + flush on visibilitychange:hidden, App pause, before the picker;
  a draft exists only after a real edit. M2 versioning + migrations; unknown template → "Can't open this draft" card, Home never throws.
  M3 Back = silent save + "Saved as draft" toast (dialog only if the write fails). M4 cap 10 drafts AND ~400 MB, delete one / delete all.
  M5 notifications = separate release (NATIVE_API 2, new APK): inexact only, no exact-alarm permission (CI assert), private visibility,
  cancel on resume/save/delete, tap opens the draft (listener registered before React).
- Risks: photo bytes (70–140 MB per 23-photo draft), kill mid-save (photos then record, orphan sweep), schema drift via OTA, web eviction
  (iOS 7 days), live Home thumbnails → store a snapshot JPEG.
- Releases: R1 drafts (pure web, OTA to nativeApi 1, parallel to editor-v2, files src/drafts, App.tsx, Home.tsx). R2 nudges (APK).

## Owner decisions (lead recommendation first)
D1 After a post is saved: keep the draft as "Saved ✓" for 7 days, no nudges (rec) · or delete it at once.
D2 Nudges: 1 per draft ~3 h after leaving, quiet hours 22:00–09:00 → next day ~19:00, max 1/day and 3/week, stop after 3 ignored (rec) · or 2 per draft.
D3 Expiry: none for unfinished drafts, size cap handles storage (rec) · or 30 days with an "Expires in 3 days" chip.
D4 R2 needs a new APK install (owner reinstalls; old APKs stop getting OTA bundles until then). OK?

## Owner answers (2026-12-15, D-034)
D1 keep the draft after saving as "Saved ✓", never auto-deleted (only the cap removes it, oldest Saved ✓ first, quietly with a toast).
D2 1 nudge per draft (quiet hours, max 1/day, 3/week, stop after 3 ignored stay as lead defaults). D3 no expiry, no chip. D4 new APK for nudges OK.
Q1 notification copy English only, witty "pull them back" style (designer writes 8, owner picks). Q2 after "Not now" ask once more after the 3rd draft.
Q3 cap: quietly remove oldest Saved ✓; unfinished always ask. Q4 Settings › Drafts entry: owner picks from mockup (gear in See all / Home footer / top bar).

Owner round 2 (2026-12-15): Settings = top-bar gear → real Settings page (Drafts, Notifications, Language, About/Privacy), since more settings come.
Settings › Drafts lists every draft (size, status, sort, select, delete selected); "Free space" opens it in select mode. "Delete an unfinished draft?"
= picker shown at the first edit of a new post when storage is full and no Saved ✓ is left. NEW: "new designs" local notifications, 2–3/week max,
content carried in OTA bundles (no new hosts), not on a draft-nudge day, quiet hours, own toggle, may show the template's sample image, English witty copy.

## Mockups (designer, artifact page)
Home "Continue editing" row (1/3/10+ drafts, Saved ✓, overflow Delete), empty state, "Can't open" card; "Saved as draft" toast + fallback dialog;
notification soft-ask sheet (en+hi); Android notification in shade + private lock screen (en/hi/Hinglish); Settings › Drafts (privacy line,
storage used, notification toggle, Delete all; web variant); cap reached toast + prompt; restore loading with progress.

## ACs (draft, for the spec after owner OK)
AC1 restore after cold start is pixel-identical (text, photos, crops, filter, layout, seq, spare); AC2 open+back without edits = no draft;
AC3 kill mid-save never corrupts; AC4 old-version and unknown-template fixtures; AC5 quota/private-mode fallbacks; AC6 draft survives an OTA bundle switch;
AC7 export of a restored 23-photo draft = fresh export bytes, no OOM on 2 GB; AC8 notifications in emulator (schedule, cancel, quiet hours, tap opens,
no exact alarm, denied permission); AC9 zero new network hosts; AC10 web build has no notification plugin code, existing qa passes.

## Built / Review DA / Decisions / Later
LATER: notification thumbnail, scroll restore, reschedule after reboot, app badge (not on Chrome Android).
