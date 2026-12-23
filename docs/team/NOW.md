# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-24 ~03:30 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd .

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (24 Dec, 03:20 IST)
Bugs
- Pushed to main 24 Dec ~03:30: fix/android-smoke, fix/known-bugs-1 (caption name, letter colour, photo pulse, long price), fix/creator-editor-layout (Look layout row fits its names, preview centred with no sheet). Watch the Android run: "sharein" failed on e2884c30 (emulator froze 5 s), not known if real.
- word-drag 412 "reopened: the same picture" fails on main before these too: 1 to 2 shades of 255 on the photo of a reopened draft, not visible. Loosen the test or find why.
- Face answers late: save pressed at once, draft closed early (suspected from code) `session_01DKV8rkHev4RL4p1SPeHaaF`, fix/face-late from feat/design-all.
Editing (spec: features/basic-editing-spec.md; state: features/edit-place-handoff.md on the branches)
- Single posts: live, main e2884c30, Pages passed (D-106). Owner tests later: owner-test-list.md.
- Carousels and Creator, slice 4: feat/edit-all @ ed6f669. Creator saves what the screen shows (412); undo picture fixed (strip view kept an old key; live single posts not affected by reading). Running: doubled label lock, specks after undo, 1 px on small saved words `session_01DKV8rinuzrGJiDb1sYsJei` (feat/edit-all). Decided: a field drawn twice on one slide (cr-newin label) is locked. Wrapped words grow away from other words, corner handle at the edge, undo.mjs unsteady: `session_01DKV8rhFYq8V5mkLPSKfxdo` (fix/edit-grow). Next: merge, Review DA, test app, owner's OK. To tell the owner: in Creator a tap on a word selects it, the play button plays. Prices stay locked. Small Hindi words over dark stripes in cr-offer are hard to read.
Design engine (features/design-engine.md, features/design-composer-spec.md; D-104, D-105)
- Six in the app, no face on a join, strip photos stay on their paper, a dragged photo stays put (words first, the print slides, else shrinks, no lowest size, undo exact): all in feat/design-all @ 2792527d; saved picture equals the screen on all six (172 comparisons). Running: speed, joins by eye, replacing a photo `session_01DKV8rjn8exfJzviu824ni5` (fix/design-speed). Next: merge both, remake the people pictures (design/design-faces-2, redo/make.py), owner's page (D-107).
- Judge done: feat/design-judge-2 @ 84b32636, 13 of 13 bad designs rejected, five of the six pass; Six yards slide 3 "2" was too pale, fixed. Lookalike 0.55 on Six yards is a warning only.
- Owner to OK: Udaipur slide 3 is now four friends at sunset (was a photo with birds).
- After: composer slice 3 studio kit, batch 1 (12) beside 5 photo reader, 6 screens, 7 owner's phone pass.
- Open: painting only the slide itself halves saving time but changes pixels on 4 of 8 designs; measure first. Live designs are frozen: changed photo spots or word keys need a new id.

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
