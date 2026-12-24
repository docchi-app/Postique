# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-24 23:35 IST. Lead: #15 session_01DKV8riVgfU8UeVER97FWnd .

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Running (24 Dec, morning)
- **Owner, 24 Dec ~23:45 IST: when lead #15 has finished the work in hand (brand page round 5, leftover bugs batch 1), save and rotate to a new lead session on Opus, high effort.** Start nothing else in #15.
- **For lead #16, side by side:** (1) brand kit into the app once the owner says yes to the flash; (2) music beats, D-120: read features/engines.md pick-up notes, research/reels-engine-plan.md (da/reels-engine) and research/study-music-engine.md (study/music-engine), then spec → Plan DA → build. Owner asked for 15 to 20 real songs for testing; the 24 songs measured in the study are the start until then.
- **Brand kit (D-113 to D-116)**: round 6 page sent to the owner 24 Dec ~23:58 IST (round 5 flash was a plain lime block, owner: does not look like a flash; now three bursts of light off the cut corner of the P) (design/brand-kit, no child running, checked: opening, slow phone, loaders, icon, choices; no real phone). Lime and all four replacements: yes (D-119). Waiting: the owner sees the flash on the P. NOTHING goes into the app before the yes. Then 3 sessions: icons + launch (new APK), loaders + captions + /brand, wiring + opening. "Through the P" kept in mockups/brand-kit/through-the-p.html.
- **LIVE 24 Dec (main ea00702c): Start with your photos**, reminder tap swap, deleted-photo export, saved-draft fixes. Site and counter deploys passed; Android run 51617581634 all passed. Not checked: real phone, real faces, "You placed them all" by eye. Weak: window-seat and hold-my-hand at 3 photos (owner asked: only from 4 photos?), two-days-udaipur and just-one-photo repeat a photo at 4. Small: "1 images" in the save sheet. Trap: use a fresh vite server after a merge.
- **LIVE 24 Dec (main 4d0e4fc5): first-time-user fixes.** Site and counter deploys passed. Android run 51638032235: all passed (transcode too) but `touch`. `touch` failed there on our own script (selector had two colons), fixed in android/ci/touch.sh, not yet run: the next Android run must show it green. Not checked: real phone. Next: the owner's phone pass.
- **Leftover bugs, batch 1** (features/leftovers-1.md + -da.md): Plan DA done; builders on fix/left-a and fix/left-b since 24 Dec 23:40 IST. Then Review DA, one push to main. A3 decided (D-119), given to builder A.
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
- Engines (Carousel, Reels, Music): saved in features/engines.md, item 1 (beats) starts with lead #16 (D-120), the rest ON HOLD (D-117).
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
