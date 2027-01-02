# INDEX (grep here first; open only the file you need)
| Topic / keywords | File | Status | Key code (app repo) | Updated |
|---|---|---|---|---|
| How we work, roles, tiers, rotation | START.md, process.md | live | – | 2026-12-14 |
| Current state, live sessions, what's next (lead only) | NOW.md | live | – | 2026-12-22 |
| Lessons: sessions, CI, OTA, QA traps | gotchas.md | live | – | 2026-12-22 |
| Old NOW.md text (history) | archive/ | history | – | 2026-12-22 |
| Code map, export sizes, pipeline, hot spots | architecture.md | live | src/engine/*, src/ui/* | 2026-12-14 |
| UI colours, fonts, motion, touch targets | design-system.md | live | src/styles.css, ui/motion.ts | 2026-12-14 |
| QA gate, definition of done, qa scripts | qa.md | live | qa/*.mjs | 2026-12-14 |
| Spec template for builders | templates/spec.md | live | – | 2026-12-14 |
| Decisions log | decisions.md | live | – | 2026-12-14 |
| Ideas, parked items, DA leftovers | backlog.md | live | – | 2026-12-14 |
| Cost per feature | costlog.md | live | – | 2026-12-14 |
| MVP core: templates, filters, colours, export, share, Hindi, sharpness | features/mvp-core.md | live | templates/*, export.ts, photo.ts, i18n.ts | 2026-12-14 |
| Grids, layouts, spacing, profile puzzle | features/grids-puzzles.md | live | layout.ts, profile.ts, puzzle*.ts | 2026-12-14 |
| Type styles, text effects, Hindi text, contrast halo | features/text-styles.md | live | text.ts, typestyle.ts, luma.ts | 2026-12-14 |
| Carousel strip, seamless, tap +, swipe video | features/carousel.md | live | strip.ts, placeholder.ts, shoreline/frames/gridrun/cutouts | 2026-12-14 |
| Smart crop, faces, MediaPipe, soft-photo hint | features/smart-crop-quality.md | live | crop.ts, focus.ts, quality.ts | 2026-12-14 |
| Safe zones, text clear of app UI | features/safe-zones.md | live | safezones.ts, textlog.ts, qa/safezones.mjs | 2026-12-14 |
| Sample photos, credits, service worker, offline | features/sample-photos.md | live | samples*.ts, neutral.ts, scenes.ts, sw.js | 2026-12-14 |
| Team process + KB setup, DA review of process | features/team-process.md | live | – | 2026-12-14 |
| Sample photo swaps (dhaba, maggi, dupatta, hands, bottle, biryani, vintage, friends spread) | features/sample-swaps.md | live | scripts/samples.json, templates samples: | 2026-12-14 |
| Android back button, overlay close stack, minimize on Home | features/android-back.md | live 1bcfd67 | App.tsx, platform/back.ts | 2026-12-14 |
| Trend brief v1 (Dec 2026) | research/trends-2026-12.md | done | templates-v2 | 2026-12-15 |
| Templates v2 program (audit, trend engine, waves) | features/templates-v2.md | slice 8c4c06a + wave 0 aa7e191 live; wave 1 approved | src/templates, Home.tsx | 2026-12-15 |
| OTA web updates (Android), runbook | features/ota-updates.md | live 8aa6cc5, phone PASS | pages.yml, android/, src/platform | 2026-12-15 |
| Wave 1 templates + Personal/Creator Home | features/wave1.md | live 7c629c1 | src/templates/wave1, Home.tsx, homeSplit.ts | 2026-12-15 |
| Variable slide count (+/− slides, spare photos, undo) | features/variable-slides.md | live 99f9dee | engine seq, Editor.tsx, export.ts | 2026-12-15 |
| Polish 1: date-aware copy, variable slides polish, arch taps, festive My words | features/polish-1.md | live a0c7c52 | templates/datecopy.ts, engine/seq.ts, luma.ts, Editor.tsx | 2026-12-15 |
| Editor v2 (A: pinned preview + bottom sheet, no Save button, autosave signal) | features/editor-v2.md | live 7737caa | Editor.tsx, LiveCanvas.tsx | 2026-12-15 |
| Drafts on device + come-back notifications (local only) | features/drafts.md | R1 live f3d2a22 (+polish d5b8557); R2 next | src/drafts, App.tsx, DraftRow.tsx, Settings*.tsx | 2026-12-16 |
| Native save to gallery + share (Android) | features/native-save.md | live af60607, phone test | export.ts, ExportSheet.tsx, android/ | 2026-12-14 |
| Smooth Home: opening, scroll, template swipe | features/smooth-home.md | live 95cdf6e1, phone test | Home.tsx, LiveCanvas.tsx, TemplatePage.tsx, takeover.ts, sheetKeep.ts, posters/ | 2026-12-31 |
| Feed scroll smoothness (Home grid) | features/feed-scroll.md | live 10155b4, phone test | Home.tsx, LiveCanvas.tsx | 2026-12-14 |
| P1a smooth preview: jank meter, filter bitmaps, fitted ladder, qa/smooth.mjs | features/smooth-preview.md | live 51b9123, phone test | photo.ts, resize.ts, LiveCanvas.tsx, measure.ts | 2026-12-14 |
| P1b WebCodecs video export, Mediabunny, MediaRecorder fallback | features/webcodecs-export.md | live | export.ts, qa/video.mjs | 2026-12-14 |
| Native iOS/Android apps via Capacitor, native plugins, platform polish | features/capacitor-app.md | P0 merged, owner device test | – | 2026-12-14 |
| Native UX research: sheets, back, safe areas, haptics, press, web giveaways | research/native-ux.md | research | – | 2026-12-14 |
| Future native app tech stack (React Native, Expo, Skia, Media3, Supabase, RevenueCat), pricing | future-stack.md | planned | – | 2026-12-14 |
- features/engines.md: where the Carousel, Reels and Music engines stand, how they join (carousels first, D-122)
- features/hide-reels.md: hide Reels and music, what goes and what stays (D-122)
- features/brand-build.md, brand-build-2.md: the brand kit into the app (round 2 is on feat/brand until it merges)
- features/brand-kit.md (on design/brand-kit): the approved icon, opening, loaders, captions; scope in features/brand-kit-brief.md
- features/reels-v1.md: Reels wave V1, beat sync, length choice, photos + video clips plan (D-046)
- features/music.md: music end to end (sources, editor music bar, transitions, audio export, trending clips, look rollout) (D-047, D-048)
- features/music-r1.md: build specs W1 (Home look + tab bar, flag) and W2 (beat engine, Short/Long, transitions), W3 outline
- features/music-w3.md (live dee5426): W3 build spec (W3a library + Music tab, W3b audio pipeline + editor music bar + My songs); starts after W1+W2 merge
- features/small-faults-5.md and small-faults-5-review.md (live 31 Dec): Back to the Drafts list, Arrange again with an empty spot, faces line over 20 photos, Another design and edits
- features/long-words.md, long-words-review.md, long-words-review-2.md (live 31 Dec): long words on Trip ticket, Just one photo, Sold by noon
- features/splash-fix.md (live 31 Dec): the dot turns into Home at the end of the splash; no full tests, as the owner asked
- features/photo-undo.md (live 30 Dec): stored photos kept by id, a photo back after Undo is copied again
- features/photo-gone.md (live 31 Dec): a photo that can't be read no longer stops saving; message, retries, no shared photo
- features/first-time-2-ui.md and first-time-2-photos.md (30 Dec): what the second first-time check fixed; testers' notes first-time-check-a.md, first-time-check-b.md
- features/first-time-fixes.md (live 27 Dec), small-fixes-2.md (running), save-and-first.md (D-132, running: save at once, calm first design, example-words reminder)
- features/touch-text-fixes.md (D-130, 26 Dec): touch never stuck, words let go, keyboard and Back, "Another design" and the drafts limit
- features/b041-sheet-touch.md (live 101bffd): B-041 sheet touch/scroll (overscroll-behavior), Type half scroll, carousel under header
- features/b042-slow-path.md (Part A live 211218a; Part B next): B-042 slow path with music: A = H.264 config ladder (OTA), B = VP8 → native Media3 transcode (APK v3)
- features/b043-b044-qa-colour.md (live): B-043 stale QA scripts green again, B-044 half sheets fit content (no empty band)
- features/trend-scout.md (live, D-059): engine 1, monthly creative-director scout: schedule, Scout prompt, outputs; ledger of ideas + owner verdicts in research/scout-ledger.md
- .claude/skills/ (D-060): vendored design skills canvas-design (template art, mockups) + frontend-design (app UI); README lists source and licence
- features/season-1.md (live, D-061/D-062): 2026 Wrapped carousel + Reel, Ek Dor kite Reel, Three Lights Republic Day; src/templates/wave3
- features/business.md (MOCKUPS, D-063): Business R1 of 'the shovel' (shop kit, Business feed, 8 shop templates incl. 3 beat Reels, share by target + caption, Today, Collab label); plan + evidence research/shovel-da.md
- features/creator-r1.md (LIVE 22 Dec, main 28907b45): Creator R1 build spec: B0 contract, B1+B2 kit/setup/Creator Home/Today, B3 4 templates + Look sheet, B4 share by target + Share → Postique; wave 2 B5/B6/B-056
- features/birthday-own-frames.md (D-099): 8 birthday ideas (mockups first) + "Make your own" frame draft
- features/design-thinking.md (D-123): the engine learns to invent, audit of all live carousels
- features/design-engine.md (D-103): one engine that designs carousels and single posts, study running
- features/carousels.md (D-100): many more Personal carousels, draft; see design-engine.md
- features/basic-editing.md (D-101) plan; features/basic-editing-spec.md build spec, slices 1a to 6b
- features/design-composer-spec.md (D-105): how the engine thinks in the studio and arranges on the phone, 7 slices
- features/start-with-photos-logic.md (D-109): "Start with your photos" as an exact algorithm, the line on the post, slices S1-S6 (wins over the spec above)
- owner-test-list.md (D-106): what the owner still has to try, sent when asked
- features/save-and-first.md (built, live; review in save-and-first-review.md): saving, and the first tap after picking photos
- features/template-page.md (D-133): a page for each template: big picture, short description, "More like this"; live 30 Dec
- research/scout-2027-01.md: January scout run, 9 ideas with specs; mockups on branch scout/2027-01
- features/big-sets.md: carousels that hold 17 to 20 photos; plan, version 2 after the Plan DA; being built hidden (feat/big-sets)
- features/six-carousels-handoff.md (live 2 Jan, D-134): two new carousels and four replacements; reviews six-carousels-review.md, six-carousels-review-app.md, six-carousels-review-photos.md
- Not on main yet, 2 Jan: Valentine (design/valentine-fixed: valentine-couples-brief.md, valentine-fixed-handoff.md; DA report valentine-four-da.md on review/valentine-four), birthday (design/birthday-*), desktop-study.md (design/desktop)
