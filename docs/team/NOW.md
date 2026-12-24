# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-25 01:06 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS (took over from #16 session_01DKV8rhxfrK7jH3MgXDxxad, full; it forwards late messages).

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Night plan, 25 Dec (owner 00:24: "Think and complete this all till morning I will check everything then")
- May go live tonight once review and checks pass: leftover bugs, hide Reels + music + Hindi switch, brand kit (with the new APK link ready), weak old carousels hidden (D-123).
- Not live before the owner sees it: new designs (proof of 6) and anything else new. Have them ready as pictures.
- Join order: bugs → hide → brand kit → audit. Each: join, Review DA, fixes, one CI run, look at pictures, push, check the live site.
- Lead 17 stays until morning: the owner set auto-compact at 220K in it (00:36), so no handover to a new lead tonight. Morning message: one, short, with pictures and what is not finished.

## Running (25 Dec), order D-122. Older detail: archive/now-2026-12-25.md
- **1. Leftover bugs** (features/leftovers-1.md): PUSHED to main as 522fea3 (Review DA: go; evidence on `da/left-review`). Pages 51657273465 green; Android 51657273440 green so far, only video and transcode still running (01:49 IST). Later, same on main before: Undo dead after switching app within 5 s of a delete; phone clock set back loses the last words on a reload; "make room" question + reload loses that post's words; typing p95 about 170-200 ms at CPU 4x; red before too: creator-share B1, music-song label, editor-v2 `.v2-tool` nth(4).
- **2. Hide Reels, music, Hindi switch + 8 weak carousels** (hide-join-handoff.md on the branch): `feat/hide-join` @ bf5b468 (hide-reels and main merged in), NOT ready for review. Home seen by the lead at 390: clean (37 | 12 cards). Hide join 4 session_01DKV8riZ5oNwPGgGqzsotzD: old drafts test, then the wave scripts. 3b session_01DKV8riPY5RwFsxJR46dvr2 (`feat/hide-join-b`): switches in scripts, reruns, CI scripts. Then join both, Review DA, main. Later, only with Creator R1 on: "Product reel" and "Trips, friends, Reels" words on Creator Home; share-in row of 2 cards and its "Photo dump · Trip" words.
- **3. Brand kit** (features/brand-build-2.md on `feat/brand`): A DONE `feat/brand-a2` @ 86ae06a (run 51654595180: 24, 30, 34 green, 28 red on a test fault fixed after; lead saw frames: good on 34, older images end dark since their WebView cannot run the app; limit now 10 s, so correct "3 s" in brand-build.md; the joined run must prove it); B3 loaders session_01DKV8rj4wu9jw8HqrHJx3tk on `feat/brand-b2`; C2 opening done `feat/brand-c2` @ 0be79e7; C3 opening a template: glide done and C2 merged @ 3955b1d (lead looked at frames: right), one red check unexplained: opening a draft then Back; C8 finds the cause (ships only if right; Back rule in back.ts, App.tsx onPop to be reviewed; decided: the preview intro does not play by itself after opening from a card). Then: join, Review DA, one Android run, lead looks at icon and frames, main, `pages.yml` with `ota_flag=none` (nativeApi 5), owner installs the new APK the same day.
- **4. Carousels** (features/design-thinking-spec.md, design-proof-briefs.md). Joined by the lead on `feat/design-next` @ 07eeebd: ink, fold and bar, stamp, torn edges, title faces, judge, 3 fixed carousels (tsc, build, joins pass, old designs 147 rows 0 differ). Proofs, pictures only: D DONE and ready for judge 2 (7a6c11c `feat/proof-d`; lead looked: excellent at 5 and 6 slides; opt-in `lift`, `beside`, `sampleAt`; weak: the added slide repeats its words, needs own words per added slide, see A4b; first draw slow, 768 ms at 6x), F DONE and ready for judge 2 (5a5f112 `feat/proof-f`; lead looked: main, 3 slides and cover strong, last fold and flap fixed; weak: plain slide 3 zooms to a bald head; not run: "-" in the real editor, unit and fold tests, CI; `lone` touches Editor.tsx, review before the app), E NOT good yet (72ca994 `feat/design-fog`; judge 5/10; new photos in, nothing redrawn; E4 session_01DKV8rfc63vjgdYi6TjUhJ4 redraws the glass, then a session for layout and story, design-fog.md last handoff; photo `rain-mum-phone` is removed for its licence; open before the app: save time +52%, editor.mjs, bad.mjs, phone). Parts for the rest: wire and bulbs drawn (b62674b `feat/design-thread`; lead looked: wire excellent; open before the app: save time +29%, 2 red editor checks in thread-wire), photo ground DONE for a proof (`feat/design-ground` @ b4e8af5; open before the app: 3 unsteady undo checks in ground-photo, save time, ink), proof A drawn (8a52169 `feat/proof-a`; lead looked: 6 slides very good, plain photos cut people), A4 session_01DKV8rhv6ZcVSPFga7C1PaG stops slices cutting people (`feat/proof-a`), A4b session_01DKV8rhhMr45BX6dGJFqgug gives added slides own words and fixes dark end words (`feat/proof-a-b`, join after), proof B (160eaef `feat/proof-b`; lead looked: drawn version excellent, one family, one real evening; plain version broken at slides 4 and 5), B4 session_01DKV8rg77o4oj76sysHazjS fixes that. Judge 1 (`da/proof-judge`, reviews/proof-judge-1.md): D 8, F 7.5, E 5, all fix first; then a second judge for all five. Show the owner only what passes.
  - Before any of it goes to main: review the sw.js change of design-type; bundle Unbounded and Space Mono in the APK; bad and saved on the 3 fixed carousels; wait for the owner's yes.
  - The machine judge fails all 16 good carousels, so its rules are too tight: a report only, the eye decides. To change: side margin 22-30; pace fails only at 3 slides within 1.5x; caption size only for captions; face on a join. Left: join rule, cover in a grid of 8.
- Ask the owner in the morning: Birthday, Tips and Catalogue (only ones of their kind) stay until replaced?; the 3 fixed carousels (carousel-audit/fixes-2.jpg on feat/carousel-fixes).
- **3b. Carousel faults:** weak with 3 photos (D-110: more designs shrink to 3 or 4; window-seat and hold-my-hand worst); two-days-udaipur and just-one-photo repeat at 4; the judge's lookalike rule compares photo boxes only; Photo on photo cuts a face at the far right; prints over faces; long Hindi captions end in "…"; Hindi native read; slow scroll on Home; real phone pass. Then batch 2 with the engine, the owner approves each batch of about 12.
- Session nesting: lead 17 is at depth 7 of 8. A lead it creates (depth 8) can't create sessions of its own; so the next lead is best started by the owner.
- **4. Reels, later:** features/engines.md; notes on da/reels-engine and study/music-engine.
- A session whose first message quotes the "Report to" words is counted as a child by .claude/hooks/context-limit.py and blocked at 200K (that stopped lead 16). Never put those words with a colon in a lead's first message; changing the hook needs the owner's OK.
- Live 24 Dec, not checked on a real phone: Start with your photos (ea00702c), first-time-user fixes (4d0e4fc5). Android run 51638032235 passed but `touch`: our own script, fixed in android/ci/touch.sh, the next run must show it. Small: "1 images" in the save sheet. Trap: a fresh vite server after a merge.
- After that: owner's phone pass (features/design-composer-spec.md 7), full-app check as a first-time user.
- Android `sharein` can go red on any branch: "ANR ... FocusEvent" on opening again after the process died (features/return-freeze-handoff.md; same on main; cause not proven). Next: owner's phone: open cold, Home within 5 s, reopen. With the next android.yml change, save /data/anr in the sharein artifact.
- Studio kit kept apart: feat/studio-kit @ 54624f0 (frames, taste.md: write the owner's marks there).
Notes: owner-test-list.md; state of word moving in features/edit-place-handoff.md. In Creator a tap on a word selects it, the play button plays. Prices stay locked. Small Hindi words over dark stripes in cr-offer are hard to read. Not tested: Share and the silent copy with late faces.
Open: painting only the slide itself halves saving time but changes pixels on 4 of 8 designs; measure first. Live designs are frozen: changed photo spots or word keys need a new id.

## Open small things
Photo carousels batch 1, basic editing, next release list: features/open-list.md (moved out of here 25 Dec to keep this file short).

## Waiting on the owner (none blocking)
- Birthday (D-099): picks from the 8 mockups (design/birthday 6c4d98b); own frame: build in the app, bring a picture, or both. Then Design DA → build. Samples show people, never animals.

## Next (D-069)
D-103: finish editing on single posts → Creator and carousels, known bugs, one full app check; design engine beside it (features/design-engine.md: study → proof of 6 → build → batches of ~12). Then "Aa" and reels words, birthday + own frame, music engine B-057, R1.1 (video in any slot + background removal), Personal design round B-054, editor feed loop B-055, monthly drop B-058.
Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing +10% on the APK; 3D template idea (needs owner OK).
Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test.

## Owner to do
- Add docchi-app/Postique to the monthly scout task trig_01DTe34RNN7MPKyjCPd4nqog before 1 Jan (else it cannot push).
- Delete merged branches: feat/creator-r1, feat/creator-r1-fix2, feat/creator-r1-fix3 (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.

Older state and session history: archive/now-2026-12-22.md. Lessons: gotchas.md.
