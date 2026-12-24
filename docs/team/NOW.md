# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-24 morning. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd .

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (24 Dec, morning)
- **Photo reader 5b and neutral words are on main** (24 Dec, afternoon); no screen uses them yet. First post for 7 photos on a mid phone, ESTIMATE: 2.6 to 3.9 s after 4 s in the picker, 5 to 7.5 s after 1 s; no real phone measured. What the screen must do: features/photo-reader-handoff.md (prepare() on the tap, readAhead to loadFiles, `lost`, `few`, refusal, late faces). Full round passed on the merge.
- **Brand kit (D-113 to D-115)**: owner turned round 2 down ("too much"). Round 3: openings Line and Dot good; its loader (walking dot) not elegant. Round 3b (loader, two touches) running in session_01DKV8rj474CRHcWZDS3WKxr, brief features/brand-kit-round3b-brief.md on design/brand-kit; then the lead checks strips and updates the artifact. Mockup only; NOTHING goes into the app before his OK. Then slices A icons + launch (new APK, replaces old icon and splash files: ask first), B loaders + captions, C wiring + opening. Still unanswered: lime or orange, Home logo + notification icon, Hindi captions.
- **Start with your photos: READY on feat/swp @ 1b046587, WAITING FOR THE OWNER'S OK before main.** Full round passed on the joined branch (swp-home 29, swp-late 45, swp-gone 11, drafts, drafts-back 26, undo, creator-share 96, TAP 24; use a fresh vite server after a merge, an old one serves two copies of a module). By eye: 1 photo, Hindi 9 photos, saved files 2160x2700 clean. Android run 51602307430: all passed. Not checked: real phone, real faces, "You placed them all" by eye. Small: "1 images" in the save sheet.
- **Start with your photos (D-109, D-110): being built.** Spec features/start-with-photos-logic.md (wins over other files). S1, S1b/c, S2, S3, S4 done and joined on **feat/swp** (S5 merged too, checked by the lead: 28 of 28) (tests pass; handoffs features/swp-*-handoff.md). S6 editor line and buttons done and joined @ 65ccda1e (swp-again and drafts AC1 each failed once with three scripts at once, clean alone); S1d (which pages stay with 3 photos) done and joined @ 522b8c41, pictures sent to the owner; weak and for the Review DA: window-seat at 3 photos cuts chins and is mostly black, hold-my-hand prints tiny at 3, two-days-udaipur and just-one-photo repeat a photo at 4. Singles: right-here, look-again, this-and-this, open-book, both-kept (owner KEPT) are switched on and joined on feat/swp @ ef9cd7ff (tsc, arrange, pages, line, again, check pass; swp-home.mjs not re-run). Round again (D-111): both versions go live after their weak points are fixed: feat/swp-round, see session list, third session: design done @ 7eedc9c, checks and pictures left; judge lookalike A vs new-keys gets a named exception (also corrects swp-home.mjs line 85). Review DA 1 done: NOT READY, 2 must-fix, 4 should-fix (features/swp-review.md on da/swp-review); fixes on feat/swp-fixes; Review DA 2 covers the untested parts on da/swp-review-2 (also undo.mjs: failing steps differ a little from main), full checks. Nothing on main without the owner's OK (new feature).
- Reminder tap inside another draft: cause Home building between two drafts; now swaps drafts directly (computer, 6x slowed: 8.9-12.2 s -> 3.2-3.5 s). fix/reminder-tap @ b1a712f5, joined into feat/swp @ 1bfc583d (same place in App.tsx), so it goes live with that; TAP 24/24 again after joining. Android run 51589159361: notify passed, tap to open 1.3 s on the emulator (was about 30); transcode was still running. Its wait was raised 30 -> 60 s. Review DA: save-before-swap paths.
- Reminder question (notify-ui ASK, ASKB): stale test, the app still asks. Test corrected, joined into feat/swp. Trap: notify-ui can leave `vite preview` on 4174, a later run then tests an old build. Unchecked: saving one draft again may count toward "after the 3rd draft".
- **Live (24 Dec, 13:00 IST)**: faster app start (features/home-start-handoff.md; CI emulator skipped frames per start about 1,060 -> 600, R1 was 475), pinch from the rim of a round photo, Save follows the Video / Photo chips. Android run 51532458714 on fix/home-start: notify, touch, sharein passed. Not checked: real phone, iOS; fast scroll stalls 47 -> 57 in 3 runs, maybe noise. Left: cards on screen still paint stand-ins for slides out of view (needs cover(), which saves share). Story / Post tiles ignore the chips when a Status is on screen.
- After that: 7 owner's phone pass (features/design-composer-spec.md). Carousel batch 2 is ON HOLD (D-112), do not start it. Next after start-with-photos: full-app check as a first-time user, then the fixes it finds. Before batch 2: the judge's lookalike rule compares photo boxes only.
Live: **feat/next is on main** (24 Dec morning; moving words on carousels and in Creator + the six design carousels, D-108). Checked on the same app code: tsc, build, check, ids, old, joins, drag, late-faces, app-saves, word-drag, word-edges, undo, word-carousels. Not checked: a real phone, Hindi joins.
- Android `sharein` can go red on any branch: "ANR ... FocusEvent" on opening again after the process died (features/return-freeze-handoff.md; same on main; cause not proven). Next: owner's phone: open cold, Home within 5 s, reopen. With the next android.yml change, save /data/anr in the sharein artifact.
- **Live too (24 Dec, midday): Status save fix and the eight kept carousels** (D-108; Open today and Jharokha left out). Full round passed on feat/batch1-live @ b529c1f; joins 0. Not checked: real phone, Hindi read by a native.
- Studio kit kept apart: feat/studio-kit @ 54624f0 (frames, taste.md: write the owner's marks there).
Notes: owner-test-list.md; state of word moving in features/edit-place-handoff.md. In Creator a tap on a word selects it, the play button plays. Prices stay locked. Small Hindi words over dark stripes in cr-offer are hard to read. Not tested: Share and the silent copy with late faces.
Open: painting only the slide itself halves saving time but changes pixels on 4 of 8 designs; measure first. Live designs are frozen: changed photo spots or word keys need a new id.

## Done 23 Dec, on main
Editor taps (fix/editor-taps @ 228cb11): slide chips stay put after adding a slide; a tap opens the nearest words.
Reel fixes (feat/reel-fixes @ 9825dc7c): Photo size, Motion, last page, notes and play button no longer overlap, preview length equals the file, Status adds no song (D-090), AUTO off the frame name. qa/reel-phone.mjs 36/36. music-editor 2, drafts-reel 3 and drafts AC1 fail on main before it too.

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
