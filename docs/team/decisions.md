# Decisions (one line each; newest last)
D-001 2026-12-12 Template-only, no free editing.
D-002 2026-12-12 India first; targets Reels, Shorts, WhatsApp Status, IG Stories (TikTok/CapCut banned in India).
D-003 2026-12-12 Name "Postique"; static web app on GitHub Pages; push to main deploys.
D-004 2026-12-12 Nothing uploaded; photos stay in the browser.
D-005 2026-12-12 Keep original files; export re-reads originals; halving downscale to avoid aliasing.
D-006 2026-12-12 English + Hindi from day one; every type style pairs a Devanagari face.
D-007 2026-12-13 Text never on carousel seams; photos may cross them. (→ carousel)
D-008 2026-12-13 Preview-only things (strip chrome, +, marks, overlays, samples) are never exported. (→ carousel, sample-photos)
D-009 2026-12-13 MediaPipe face model only when needed and not on Data Saver/2g/3g. (→ smart-crop-quality)
D-010 2026-12-14 Safe zones from organic Story guidance (13%), minimal nudges, no redesign. (→ safe-zones)
D-011 2026-12-14 Real Unsplash-License sample photos; non-Indian settings OK. (→ sample-photos)
D-012 2026-12-14 Team process: lead/Plan DA/builder/Review DA, tiers, check-ins, 250K rotation, KB in docs/team. (→ team-process)
D-013 2026-12-14 Bugs tracked as GitHub issues on docchi-app/Postique; KB links issue numbers.
D-014 2026-12-14 One builder at a time unless specs list non-overlapping files owned.
D-015 2026-12-14 Go-live: T0/T1 lead merges then tells owner; T2 waits for owner OK on screenshots.
D-016 2026-12-14 docs/team/START.md = standing rules; every session reads it before any task (CLAUDE.md enforces).
D-017 2026-12-14 Future native app stack saved (future-stack.md); web app stays as is until owner starts native.
D-018 2026-12-14 Capacitor app: Android first; no Play Store until owner tests sideloaded builds; domain later; Sentry crash-only in v1. (→ capacitor-app)
D-019 2026-12-14 Video export moves to WebCodecs + muxer in WebView; no native encoder in v1. (→ capacitor-app)
D-020 2026-12-14 Sample photos may come from any country; meaning > Indian setting when no licence-clean Indian photo exists (maggi, dhaba). (→ sample-swaps)
D-021 2026-12-14 P1 "Smooth" order: P1a smooth preview (jank meter, filter bitmap, fitted ladder prefetch, cloud harness) + P1b WebCodecs export in parallel; P1c native feel after. Owner: smoothness is a must, aesthetics high. (→ smooth-preview, webcodecs-export)
D-022 2026-12-14 WebCodecs export only on Chromium/Android WebView and Safari ≥26; Firefox keeps MediaRecorder until its H.264 bug is fixed. (→ webcodecs-export)
D-023 2026-12-14 Leaving an edited editor asks "Discard your changes?" (in-app dialog, owner). Back order: overlay → editor → Home → minimize. (→ android-back)
D-024 2026-12-14 Preview pixel ratio capped at 2 by default (maxDpr2 ON: no visible loss on phones, less GPU work, owner editor jank 0% with it); fps60 stays OFF (120 Hz motion looks smoother and the S24 draws a frame in ~0.7 ms). Revisit fps60 for low-end phones. (→ smooth-preview)
D-025 2026-12-14 Native save: custom Kotlin MediaStore plugin (DCIM/Postique, no READ_MEDIA_*, legacy WRITE_EXTERNAL_STORAGE maxSdk 28) + official @capacitor/filesystem (chunked writes) + @capacitor/share; reject @capacitor-community/media. (→ native-save)
D-026 2026-12-15 Swipe video drops the mock Instagram post frame (avatar, "yourhandle", dots, caption bars): only the 4:5 slides centred on the backdrop (owner chose "C" from mockups). (→ webcodecs-export)
D-027 2026-12-15 OTA web updates: @capgo/capacitor-updater ~8.54 in self-hosted manual mode (no Capgo cloud), bundles + manifest on Pages under ota/dev/v{NATIVE_API}/, sha256 check, notifyAppReady rollback, NATIVE_API compatibility gate; signature before Play. (→ ota-updates)
D-028 2026-12-15 Templates v2 sequence: slice (honesty pass + hide duplicates + drop "trending" chip) ∥ trend brief v1; then audit 1B → design bar v2 + Personal|Creator Home; variable slide count as its own T2; waves designed as real renders the owner approves before build. Retire = hidden flag, files kept. (→ templates-v2)
D-029 2026-12-15 Owner yes to audit 1B: retire nowplaying (hidden; copies a music app's player UI); Festive card joins wave 1 (6 templates + Personal|Creator Home); default copy uses "you / me" and an empty @handle hidden when blank (no sample names); 12-month recap = 2 months per body slide, total cap stays 10. (→ templates-v2, variable-slides)
D-030 2026-12-15 Owner APPROVED wave 1 (Scrapbook page, Trip, Besties, Birthday, Before/after, Festive card) + Personal|Creator Home from the hi-fi mockup. Cards show real counts until variable slides ships; Festive occasion defaults by date and is changeable independent of colour; 1/3-slide versions = one card with a look chip (lead default); Republic Day without flag/emblem. After wave 0 merges, wave 1 and variable slides build in parallel with split file ownership (wave1: templates/wave1, Home; slides: engine, Editor, LiveCanvas). (→ wave1, variable-slides)
D-031 2026-12-15 Owner approved built wave 1 and variable slides (screens). Owner: keep the 9 retired templates hidden (bento, shoreline, legacy scrapbook, editorial, mosaic, scatter, panorama, strips, recap). Lead allowed wave 1 a small Editor/Layout exception (occasion-following words/swatch, chip fill, strip hint >1 slide); wave 1 merged first (Lohri), variable slides merges main after. (→ wave1, variable-slides)
D-032 2026-12-15 Template default copy never hardcodes a date/year: derive it from templates/datecopy.ts (IST, snapshot per draft; recaps use the previous month on days 1–5). Owner pre-approved polish-1 scope (B-026/027/028); lead extended B-026 to w0-dump, w1-scrapbook, ticket, dayinlife. (→ polish-1)
D-033 2026-12-15 Editor v2: owner chose direction A (pinned preview + bottom sheet with detents) over C (guided steps). Conditions: preview never shoved high or squeezed at any detent/keyboard/screen; full photo grid to see and work on all photos; 'How to use' and the Story/Status/Reels format preview stay easy to find. (→ editor-v2)
D-034 2026-12-15 Drafts: saved posts stay as "Saved ✓" drafts (no expiry; the storage cap removes the oldest Saved ✓ quietly); no expiry for unfinished drafts; 1 come-back nudge per draft; nudge copy English only, witty; re-ask notification permission once after the 3rd draft; nudges ship in a new APK (NATIVE_API 2). (→ drafts)
D-035 2026-12-15 Owner: no Save button in the editor; every change autosaves through a non-blocking queue with a buffered "Saved ✓" signal; the header shows Preview (full screen, export inside) + replay. Spacing/margins must improve in the real build. Build editor-v2 and drafts R1 in parallel with a shared App↔Editor contract. Settings via a Home top-bar gear (more settings coming). (→ editor-v2, drafts)
D-036 2026-12-15 Owner approved built editor-v2 (direction A) from screenshots, kept Preview's "Plain" option; merged 7737caa with a known occasional 67 ms detent spike at 4× (B-032). (→ editor-v2)
D-037 2026-12-16 Owner approved drafts R1 from screenshots; merged f3d2a22. Follow-ups by owner: language switch lives only in Settings (removed from Home top bar); card ⋯ menu must not be clipped (d5b8557). AC11 restated as ev p95 <= main + 8 ms and rAF p95 <= 50 ms. (→ drafts)
D-038 2026-12-16 R2 notifications: owner OK'd the lead's copy (designer top 3, rotated). No manual new/seasonal/trending tags: existing installs get a 'new template' notification when an update adds templates they haven't seen (device-side diff, baseline on first run). Trending-by-usage deferred: needs upload of usage counts (conflicts with D-004), owner to choose. (→ drafts)
