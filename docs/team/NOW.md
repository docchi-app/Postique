# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-25 00:06 IST. Lead: #16 session_01DKV8rhxfrK7jH3MgXDxxad. Before: #15 session_01DKV8riVgfU8UeVER97FWnd (stopped).

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (25 Dec)
- Lead 16 is counted as a child by .claude/hooks/context-limit.py (its first message quotes the "Report to" words), so it is stopped at 200K, not warned at 250K. Do not put those words with a colon in a lead's first message; fixing the hook needs the owner's OK.
- Both left-a and left-b builders were told to report to lead 16.
- **Order (D-121): 1. brand kit into the app, ASAP. 2. Then the beats engine (D-120).** Leftover bugs batch 1 finishes beside it.
- **1. Brand kit, BUILDING.** Spec features/brand-build.md (who owns what, launch-frame contract, criteria); design on design/brand-kit, copied exactly. Running since 00:03 IST, side by side: A feat/brand-a (icons, launch; needs a new APK, nativeApi up) session_01DKV8rhfsJwCs4vdgcHqVQ8 (sonnet medium); B feat/brand-b (loaders, captions, export/save/list waits) session_01DKV8rfd8Jf3hJbjfEmH1vV (sonnet medium); C feat/brand-c (opening, Home logo, opening a template) session_01DKV8rgwqy3camyNbrtdqgS (opus medium). C pushes src/brand/mark.ts first: tell A and B the sha; B's loader sha goes to C. Plan DA session_01DKV8ri9s3pLrARBVP4KiEJ (opus medium): pass each finding to the builder it names. Then: join on feat/brand, Review DA, one android.yml run, the lead looks at icon and frames, main. Old installed apps get no web updates until the new APK is on them.
- **2. Beats engine, after the brand:** features/engines.md pick-up notes, research/reels-engine-plan.md (da/reels-engine), research/study-music-engine.md (study/music-engine); spec, Plan DA, build. Better beats on real songs first, then automatic cuts. The owner sees and hears it before main. Asked the owner for 15 to 20 real songs (testing only); start with the 24 measured in the study.
- **LIVE 24 Dec (main ea00702c): Start with your photos**, reminder tap swap, deleted-photo export, saved-draft fixes. Site and counter deploys passed; Android run 51617581634 all passed. Not checked: real phone, real faces, "You placed them all" by eye. Weak: window-seat and hold-my-hand at 3 photos (owner asked: only from 4 photos?), two-days-udaipur and just-one-photo repeat a photo at 4. Small: "1 images" in the save sheet. Trap: use a fresh vite server after a merge.
- **LIVE 24 Dec (main 4d0e4fc5): first-time-user fixes.** Site and counter deploys passed. Android run 51638032235: all passed (transcode too) but `touch`. `touch` failed there on our own script (selector had two colons), fixed in android/ci/touch.sh, not yet run: the next Android run must show it green. Not checked: real phone. Next: the owner's phone pass.
- **Leftover bugs, batch 1** (features/leftovers-1.md + -da.md), both branches running:
  - fix/left-a: A4, A2, A1 built @ 553d16c (features/left-a-handoff.md on the branch); builder A2 session_01DKV8rkPWPm7kGW68J9Dsu1 (sonnet medium) does A3, moves the "Another design" message to the sheet's status line (it covered the card's words), and runs drafts.mjs and drafts-perf.mjs alone, which never finished.
  - fix/left-b: B3 and A5 pushed @ c59c83b, B1, B2, B5 hint in work; builder B session_01DKV8rizuZcLGvc7Q7msxkp (sonnet medium).
  - Then: Review DA (opus medium) on both joined, fixes, checks, one push to main, Pages + Android run (`touch` must be green now), tell the owner, archive the sessions.
- After that: 7 owner's phone pass (features/design-composer-spec.md). Carousel batch 2 is ON HOLD (D-112), do not start it. Next after start-with-photos: full-app check as a first-time user, then the fixes it finds. Before batch 2: the judge's lookalike rule compares photo boxes only.
- Android `sharein` can go red on any branch: "ANR ... FocusEvent" on opening again after the process died (features/return-freeze-handoff.md; same on main; cause not proven). Next: owner's phone: open cold, Home within 5 s, reopen. With the next android.yml change, save /data/anr in the sharein artifact.
- Studio kit kept apart: feat/studio-kit @ 54624f0 (frames, taste.md: write the owner's marks there).
Notes: owner-test-list.md; state of word moving in features/edit-place-handoff.md. In Creator a tap on a word selects it, the play button plays. Prices stay locked. Small Hindi words over dark stripes in cr-offer are hard to read. Not tested: Share and the silent copy with late faces.
Open: painting only the slide itself halves saving time but changes pixels on 4 of 8 designs; measure first. Live designs are frozen: changed photo spots or word keys need a new id.

## Photo carousels batch 1 (D-100), on main 23 Dec
12 designs, ids w5-*, merged from feat/carousels-1 @ 6dd02c7 with the owner's OK.
Owed after: Hindi native read, real phone, swipe video check.
Home speed: at rest 50 ms a frame (67 before); scrolling hard 50 ms against 33, more stalls, page 46% longer. Album builds 5 papers at launch (~150 ms on a computer): follow-up.
Known limits: Photo on photo cuts a face at the far right of a wide photo just before the closing slide; some prints cover part of a face behind them; very long Hindi captions end in "…" in Photo on photo, Photo issue, White room; notification names differ from card names for 3 (homeSplit.ts NOTIF_NAME).
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## Basic editing, still open
By eye: a cover title's 2nd line runs over the sample head; dumpgrid note's 2nd line rises onto the sample face. Reel thumbnail with a moved photo not checked. After slice 4: Aa, then 6. Fresh session per slice, Review DA before main.

## Next release list
- qa/enter-ui.mjs section 7 can fail on chrome: it measures the moving shine, not the letters (tapped by hand 24 Dec: both lines select the title). Same screen: the dashed word outline looked smaller than the two lines just after the sheet closed; check whether it settles.
- A soft photo's amber "!" dot showed after a draft was reopened but not in the first session (tester, not checked on main).
- Round-5 LATER items: research/r1-round5-review.md on da/r1-round5-review (Festival empty bands 203 to 242 px, up to 371 px in round frames without names).
- cr-fest round frame with 2 photos a page and ba-reel916 on paper: not reproduced with default settings, try those settings.
- Two photos in round Festival frames; Before/after Reel on paper leaves the bottom empty; extreme price over the page number in Two columns; Festival days after 2027.
- Better chat header detection; the cut hint is below the fold at half sheet; the full sheet covers the page chips.
- Teach rows 8-12, 15-17, 19, 22, 23, 25, 27, 28; da/r1-ux-review items 7, 8, 10-14; r1-final-recheck N4-N6; r1-last-batch 2 LATER.
- "Remember products" is dropped (D-098).

## Waiting on the owner (none blocking)
- Engines (Carousel, Reels, Music): saved in features/engines.md, item 1 (beats) comes after the brand kit (D-120, D-121), the rest ON HOLD (D-117).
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
