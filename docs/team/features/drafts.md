# Drafts + come-back notifications (everything on the phone)
Status: R1 live f3d2a22 + polish d5b8557 (2026-12-16); R2 notifications next · Tier: T2 · Issues: owner ask 2026-12-15 · Branch: design/drafts (mockups) → feat/drafts (R1), feat/draft-nudges (R2)
Report to: session_01DKV8ri5YqkWZ8wE4745obw (lead #6)   (use this id with send_message, not "@parent")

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

## R1 build spec (feat/drafts) — owner go 2026-12-15
Mockups approved: https://claude.ai/artifact/VUHps8XERva1rSAMvWwocx (design/drafts @ 1a2fec4). Owner: no Save button in the editor;
every change saves through a queue so the app never hangs; tell the user it saved (buffered). R1 = drafts + Settings, no notifications (R2).
Scope: src/drafts/{db,codec,queue}.ts; App.tsx (draft persistence, leave flow: back = silent save + "Saved as draft" toast, DiscardDialog only as
write-failure fallback, restore with progress, saveStatus to Editor); Home.tsx (Continue editing row, See all, gear in top bar); new Settings page
(Drafts manager: list, sort size/date, select, delete selected, swipe/⋯ delete, Delete all at bottom, live storage bar; Notifications section
placeholder for R2 hidden in R1; Language; About & privacy "Drafts stay on this phone. Nothing is uploaded."; web variant line); cap picker at the
first edit of a new post when full (quietly remove oldest Saved ✓ with a toast, else picker "Delete & continue" / "Don't save this one");
Saved ✓ after export (D-034); i18n en/hi.
Save queue (owner): one writer, coalesce to the latest draft per id, debounce 800 ms, writes in requestIdleCallback-sized chunks, photos written once
at pick (dedupe), flush on visibilitychange:hidden / App pause / before picker; never blocks input; status → saveStatus (saving shown only >600 ms).
Editor side is DONE (editor-v2 live 7737caa): Editor.tsx already takes optional saveStatus/saveError/onFreeSpace/onUi/initialUi (features/editor-v2.md
"Contract"). The editor-v2 builder is gone: you wire App.tsx to those props and do NOT edit Editor.tsx, except a real bug in the contract props
(tell the lead first). Back from the editor already calls App's leave/requestLeave; replace the discard prompt there.
Context hygiene (lessons from lead #5): capture screenshots with scripts, view few images yourself, use subagents for QA runs; tell the lead at 300K.
Files owned: src/drafts/*, src/App.tsx, src/ui/Home.tsx, src/ui/Settings*.tsx (new), src/ui/DiscardDialog.tsx, src/i18n.ts (new keys), qa/drafts*.mjs.
Report to: session_01DKV8ri5YqkWZ8wE4745obw. Branch feat/drafts. Add commits only; never merge to main; never edit INDEX/NOW/decisions.

## ACs
AC1 restore after cold start is pixel-identical (text, photos, crops, filter, layout, seq, spare); AC2 open+back without edits = no draft;
AC3 kill mid-save never corrupts; AC4 old-version and unknown-template fixtures; AC5 quota/private-mode fallbacks; AC6 draft survives an OTA bundle switch;
AC7 export of a restored 23-photo draft = fresh export bytes, no OOM on 2 GB; AC8 (R2 only) notifications in emulator; AC9 zero new network hosts; AC11 typing fast for 10 s at 4× CPU throttle: input p95 ≤50 ms with autosave on, ≤1 write in flight; AC10 web build has no notification plugin code, existing qa passes.

## R2 plan (owner 2026-12-16, D-038) — notifications, Android app only, new APK (NATIVE_API 2)
Owner: "use your recommended wording, start R2". New-design notifications reshaped by the owner (replaces screen 5b's "bundle carries a
what's-new list / manual new-seasonal-trending tags"):
1. Draft nudge (as planned, D-034 rules): 1 per unfinished draft ~3 h after leaving, quiet hours 22:00–09:00 → next day ~19:00, max 1/day and
   3/week, stop after 3 ignored, cancel on resume/save/delete, tap opens the draft, inexact alarms only, private on lock screen.
   Copy (lead pick = designer's top 3, rotated per draft so repeats differ; English only, template name as on Home, N = photos left):
   A "Your {name} is still buffering 👀" / "So close. {N} more photos and it's ready to post."
   B "Chai still hot? Finish your {name}" / "{N} photos to go. Beat the chai going cold ☕"
   C "Plot twist: your {name} isn't done" / "{N} photos left. Tap to write the ending."
   N = 1 → "1 more photo"/"1 photo". No photos missing → "Your {name} is ready to post" / "All photos are in. One tap to export."
   Lock screen (public version): "Your draft is still buffering 👀" / "Tap to pick it back up." Names that don't read as things (Besties,
   You & me) → use "post": "Your post is still buffering". Titles ≤40, bodies ≤70 chars (CI check).
2. New templates on existing installs: when an OTA bundle (or APK update) adds templates this phone has not seen, schedule ONE local
   notification for the next allowed slot (quiet hours, never on a draft-nudge day, max 1 per bundle, max 2/week). Detection on the device:
   compare visible template ids with the stored "seen" list; the first run after install (or after R2 lands) stores the baseline silently, so
   nobody gets a notification for templates that already existed. No tags, no server, no new hosts. Hidden/retired templates never count.
   Copy (lead pick, designer top pick 1 + plain fallback): 1 new → "Your feed is about to get a glow-up" / "{name} just dropped. Tap to try
   it with your photos." 2+ new → "{n} new designs just dropped" / "{name} and more. Tap to see them." Tap → Home scrolled to the first new
   card, with a "New" badge (exists). Own toggle in Settings › Notifications (with Draft reminders).
3. Trending (LATER, blocked): owner wants "most used templates become trending, then notify". That needs usage counts from many phones, which
   breaks D-004 ("nothing uploaded"), the About text and AC9 (no new hosts), and needs a backend (future-stack.md). Not in R2; owner to choose:
   (a) opt-in anonymous counts (template id only) once a backend exists, privacy text updated; (b) lead/trend-brief picks "trending" by hand
   and ships it in a bundle; (c) drop trending. Lead recommends (b) now, (a) when the backend lands.
Permission: soft-ask sheet (screen 4) after the first draft is saved, then Android's prompt (Android 13+); "Not now" → ask once more after the
3rd draft (Q2). Settings › Notifications: Draft reminders, New designs; when the OS permission is off, a row that opens app settings.
Web build: no notification code (AC10). Next: Plan DA on this R2 plan → spec → Sonnet builder → Review DA → owner shots + phone test (new APK).

## Built (R1, builder session_01DKV8rk1jhiHuSohS3X5B73, merged f3d2a22)
src/drafts/{db,codec,queue,store,bus,snap}.ts (IndexedDB drafts+photos, versioned codec, single-writer queue: 800 ms debounce, 5 s max-wait,
flush on hidden/pause/picker, orphan sweep ~2 s after start), App.tsx leave/restore flow, DraftRow.tsx (Home row), Settings*.tsx, undoToast.ts,
useDismiss.ts; engine/luma.ts keepCovers() (snapshot must not clobber tap data); ui/motion.ts swallows skipped-view-transition AbortError.
QA: qa/drafts.mjs 173 checks (~150 s), drafts-back (storage ON, 26), drafts-net, drafts-export (AC6/AC7), drafts-perf, drafts-shots.
qa/back.mjs + qa/seq-editor.mjs now run with IndexedDB off (leave prompt only on failure); storage-on back lives in drafts-back.mjs.
AC1–7, 9, 10 pass; AC11 restated: ev p95 <= main + 8 ms and rAF p95 <= 50 ms (main itself hits 56 ms ev p95; drafts not a regression).
Defaults taken: ⋯ menu delete only (no swipe); Notifications section hidden in R1; card "N of M photos" = filled/visible slots; one snapshot (slide 1).
Not tested: real Android WebView IDB / content-URI / App pause, iOS Safari, real quota, 2 GB OOM.

## Review DA (session_01DKV8rjVMrCFwrCCe6nhUcT @ 7c3136d): 0 MUST
same.mjs 0 diffs (179+114), all suites green, back with storage ON OK. Fix round 1 @ 4568e2d: S1 storage-on back test, S2 add+undo no longer
makes a draft, S3 no "Saved as draft" toast when nothing was written, L3 no "reminders" in About. Shot 18 re-captured @ 40d0ea0.

## Owner review (2026-12-16, D-037)
Approved. Asked: card ⋯ menu was clipped by the row's sideways scroller (portal to body, follows the button on scroll) and language switch only
in Settings (removed from Home top bar) → lead T0 fix d5b8557 (drafts.mjs 173/173, drafts-back 26/26, drafts-net, back.mjs pass).
Lesson: the lead missed the clipped menu on the review page; check popovers inside scrollers in shots.

## Later
B-033: makeRoom can evict a Saved ✓ draft pending Undo; second web tab sweep can delete another tab's just-picked photos; web storage bar drawn
against 400 MB while copy says the browser decides; codec re-runs photo analysis then overwrites (benign in Chromium, untested with native
FaceDetector); Settings history entries stay under the editor when a draft is opened from Settings; two toasts can overlap.
LATER: notification thumbnail, scroll restore, reschedule after reboot, app badge (not on Chrome Android).
