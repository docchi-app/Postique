# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-24 ~06:15 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd .

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (24 Dec, ~06:15 IST)
Live: main c18f59ea (late faces, Creator frame and layout kept on reopening), deployed.
**feat/next @ d53050a0 = the test app** (main + moving words on carousels and in Creator + the six design carousels), all fix branches merged. WAITING ON THE OWNER's yes to go live. APK: android run 51468502306, postique-debug-apk. **Push no app code to main until the owner has tried it**: a newer live bundle replaces the test build over the air.
- Checks on d53050a0 passed: tsc, build, check, ids, old (84 old rows same; run it alone, a loaded machine gives false differences), joins, drag, late-faces, app-saves, word-drag 360/412 (43/43), word-edges, undo, word-carousels on all six 360/412 (180 of 182; the 2 are Her hands title and close, already on two lines: script expectation, not the app).
- Android: all jobs pass but `sharein`, red twice: every share check passes, then "ANR ... FocusEvent" on opening again after the process died. Not from this branch (features/return-freeze-handoff.md): the emulator's cold start blocks Android's main thread 5.5 to 11 s on main too, and the test presses Home inside it; feat/next is not slower (5.5 to 9.4 s against 6.7 to 11.2 s). Cause not proven, guess: software graphics. This job can fail on any branch.
- Next: owner's phone: open Postique cold, press Home within 5 s, reopen. With the next android.yml change, save /data/anr in the sharein artifact. No session running.
Studio kit DONE, kept apart from feat/next: feat/studio-kit @ 54624f0 (round and arch frames, taste.md, briefs, review page).
**Batch 1 of the engine: 10 designs, WAITING ON THE OWNER's Keep / Change / Drop**: https://claude.ai/artifact/QBKWrCkWyNxE1ggKrz7RQj . Branch feat/batch1 @ 02e8f432 (both fix rounds in; It rained and the chair dropped). Stop and rethink if fewer than 6 are kept (D-105).
- The page shows English, Hindi and everyday photos; the "faces" test set is left out (its photos are test only, D-107).
- Seen by the lead, not fixed, input for slice 5: everyday photos of people from behind lose their heads (hold-my-hand 3, 5; two-cities 5); keepTop shows ceilings in room photos (new-keys).
- Before batch 2: the judge's lookalike rule compares photo boxes only and fails designs that do not look alike.
- Merging it later needs feat/next's `hindi` word field and pull.ts; run old.mjs again then.
- Then slice 5 photo reader, 6 screens, 7 owner's phone pass (features/design-composer-spec.md; D-104, D-105, D-107).
Owner's morning list: go live with moved words + the six; Udaipur slide 3 (four friends at sunset) and slide 7 (elephant statues); "Save" on a Status writes the 4:5 Post, not the Status on screen (share/targets.ts `formats[0]`; lead recommends saving what is on screen).
Notes: Editing on single posts is live (D-106); owner-test-list.md; state in features/edit-place-handoff.md on feat/next. In Creator a tap on a word selects it, the play button plays. Prices stay locked. Small Hindi words over dark stripes in cr-offer are hard to read. Not tested: Share and the silent copy with late faces.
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
