# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-26 23:03 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS.

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Live since 25 Dec morning (all the owner's yes, in this order)
1. Hide Reels, music, Hindi switch, weak carousels + the Cancel fix.
2. Brand kit, 8d1f9e94 (native API 5: older APKs get no web updates, the owner installs the new one).
3. The three fixed carousels in place of the old ones, e514fcbf. Android run 51725711589 green.
4. **Out all day** (`d-out-all-day`, was proof A), 261869f6. With it: the person's background photo no longer drops out after "Another design" twice. Android run 51731110113 all green.
5. **Window seat and Hold my hand for few photos** (new ids, the old ones retired; old drafts keep theirs), 45d4b1da. Pages green on the 2nd try: `creator-check` went over its own 120 s limit with every check passed; made faster by item 12. Android run 51749479947: only `ota` red ("AC2 no rollback line": the rollback itself worked, its log line was missing); re-run once and passed: the whole run is green.
6. **Turning words**, c771eddc (features/turn-words.md): handle, two fingers, slider; no "Add text" for now (owner). `qa/word-turn.mjs` passed on the live site (412 hands, 360 sheet). Android run 51768689737: only `ota` red (AC6, see "Open small things"); re-run once and passed: the whole run is green. Not tried on a real phone.
7. **Batch 2, ten carousels with few or no words** (D-128), 9e9cc789: till-the-lights, what-we-ate, the-night-before, roll-3, everyone-stayed, in-the-car, still-up, nothing-planned, closer; sold-by-noon sits under the creator cards. Words on 15 of 51 slides. Pages green, seen on the live site at 360 and 390. Android run 51800322499: every job green except `ota`, red twice (AC6, then AC6 and AC2). Causes found, older than this release: (a) the update check gave up after 10 s on the busy emulator and asks once per start; (b) the app loads its page twice at a start on a downloaded bundle, the first page uses up the "cold start" answer, so a waiting update or a reset can be missed until the next start. Nothing wrong was installed. Fixed by item 8. The judge still says FAIL on them (Lookalike, Pace, Even photos, Slide alone); the owner saw the pictures and kept them. Eight of them open in "Start with your photos" since item 10. Not tried on a real phone.
8. **Start-up fix for web updates** (`fix/ota-start`): a waiting update or a reset is no longer missed when the app loads its page twice; a slow website is asked once more. Live, 9907a28c; Android run 51815680122 on main: all green. No new APK; `scripts/ota-start.test.mjs` guards it.
9. **Five lighter copies** (D-129), b4f4e569: one-long-sentence-c, her-hands-b, since-1987-b, two-cities-c, december-kept-b took the place of the old ones; old drafts keep theirs. Pages green, seen on the live site at 360 and 390. Android run 51818059667: all green except `launch` on Android 14, red twice at "activity made again in the same process" (6.8 s, then 3.01 s; limit 3 s): **still red, not re-run again**. Both times the main thread had already hung 7 to 10 s before that step, with an ANR on FocusEvent: the same freeze as in features/return-freeze-handoff.md. Seven earlier green runs have it too (3 to 9 s), and this step has swung from 0.2 to 3.05 s since 24 Dec (red once then, c75d563c). Cause not proven, never timed on a real phone; next: make Home lighter at a start. december-kept-b keeps its big 1 to 4, so it breaks the "two in three slides" word rule on purpose, and is not offered for 5 photos. The judge fails all five for Pace, Even photos and Slide alone, as it does the ten of item 7.
10. **Home lighter, eight more carousels for few photos** (D-130), d5a08b55. Slow-phone test (6x CPU): Home shown 3.9 → 2.5 s, longest freeze 2.2 → 0.4 s, a tap answered 2.2 → 0.3 s; a fast scroll has shorter long freezes but a few more tiny hitches (features/home-start-handoff.md). "Start with your photos": 13 carousels at 3 photos (was 5), 14 at 4 (was 6), seen on the live site with no errors. Pages green. Android run 51961583279: all green. `launch` on Android 14, red in item 9, is green here and on the branch (run 51960742581). Not tried on a real phone.
11. **"Another design" past the tenth** (`fix/arrange-all`), d3e1c5a9, live. Only the best ten were arranged before; a later design is now arranged when it is reached, so the first tap waits no longer than before. `qa/design-engine/swp-again.mjs` a guards it. Pages green on the 2nd try: `creator-check` went over its 120 s again (120.2 s, every check passed), fixed by item 12. Android run 51963924730: all green.
12. **Creator check faster** (`chore/creator-check-fast`, tests only): each made-up photo is made once, 691a342c, 117 + 120 s down to 3 + 18 s on the runner; the same 3456 and 1263 posts, the 120 s limit stays. Results identical to before, also with three rules made stricter on purpose. Pages and Android run 51966930602 all green.
- Birthday, Tips and Product carousel **stay** (owner, 25 Dec). Proofs B, C, D, E, F were not chosen: pictures only, on their branches (`feat/proof-b/c/d/f`, `feat/design-fog`).
- Out all day, known and small: at 3 slides only the cover photo is left; two photos touch at a join at 8 and 10 slides; a title can cover the body of somebody low on the left; a slice may move by ~3 % of the photo when the same draft opens its photos at another size (nobody gets cut). Figures are looked for on the editor's 1280 px copy, kept per photo.

## Running first: touch, keyboard and "Another design" getting stuck (owner's bugs, 26 Dec)
Spec: features/touch-text-fixes.md. Builders: Sonnet, high (D-131). First app code is on all three branches; checks not finished. The lead joins the branches, one Android run, Review DA (Opus, high), then one push to main. Each branch has a handoff note (features/*-handoff.md).
- A `fix/touch-state`, session_01DKV8rk8x3RFvu6bXUgQbRV: turning and swiping stop. One lost finger-up leaves the editor dead (shown only by swallowing it in a probe; the owner's exact steps do not fail in Chromium; the phone's cause is unknown). Fix: one way out for every gesture; check `qa/touch-mix.mjs`.
- B `fix/text-keyboard`, session_01DKV8rjUQ3SNhHoFxUcwW6u: a tap selects, a tap outside or Back lets go, the keyboard follows; check `qa/keyboard.mjs`, red on main at 360.
- C `fix/another-stuck`, session_01DKV8rgvoT81E9nYVeS9TnU: its report: proven on main's app code, 10 drafts of any kind fill the phone and every press with typed words makes a new one. Fix: only unfinished drafts count, a new one only after a change, each press ends within 8 s.

## Running: next things, in this order (owner: "start with next things what's in the list")
Owner, 25 Dec: "No add text for now, just turning text. Yes put them. Start the designs also in parallel" (D-126).
- **3b. Carousel faults:** 3 and 4 photos done (item 10). Still weak at 4, each needs a new id and the owner's yes with pictures: two-days-udaipur and just-one-photo repeat, so they are not offered; Two cities has an empty dark half; Bombay's "stop" slide; Window seat's two on the "FIRST" slide stay small; Out all day is offered at some counts only. Then: Photo on photo cuts a face at the far right; prints over faces; long Hindi captions end in "…"; Hindi native read; real phone pass (open cold, scroll Home at once).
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
- **Web updates, emergency reset can miss a start** (seen once, run 51768689737 attempt 1): the page loaded twice at a cold start, cause unknown, no plugin reload in the log. The first page uses up `coldStart` and `applyAtColdStart` (src/platform/ota.ts) clears RESET_KEY before `reset()` has run, so the second page does not reset. The check sets the flag again, so the next cold start should do it. A downloaded update can wait one start longer the same way. Fix idea: clear the flag only once the built-in bundle runs, and let the second page finish the job. No ota or Android code changed since the last green run.
- Words: "Remove words" half hidden at 360 px on the Words sheet. `qa/undo.mjs` fails the same before and after turning words: old test or real bug, not looked into. `qa/design-engine/words.mjs` covers 6 designs only. A lab must call every template's `ready` first: a design with its own face draws no word before that.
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
