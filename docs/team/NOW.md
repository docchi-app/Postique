# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-25 00:50 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS (took over from #16 session_01DKV8rhxfrK7jH3MgXDxxad, full; it forwards late messages).

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Night plan, 25 Dec (owner 00:24: "Think and complete this all till morning I will check everything then")
- May go live tonight once review and checks pass: leftover bugs, hide Reels + music + Hindi switch, brand kit (with the new APK link ready), weak old carousels hidden (D-123).
- Not live before the owner sees it: new designs (proof of 6) and anything else new. Have them ready as pictures.
- Join order: bugs → hide → brand kit → audit. Each: join, Review DA, fixes, one CI run, look at pictures, push, check the live site.
- Lead 17 stays until morning: the owner set auto-compact at 220K in it (00:36), so no handover to a new lead tonight. Morning message: one, short, with pictures and what is not finished.

## Running (25 Dec), order D-122: brand kit + leftover bugs → hide Reels and music → carousels → Reels
- **1. Brand kit, round 2.** Round 1 joined on `feat/brand` (builds clean, Plan DA done). Spec features/brand-build-2.md on that branch. Side by side since 00:14 IST: A2 launch `feat/brand-a2` session_01DKV8rhXwKTEjoHRGtEqro1 (opus, ~165K; launch job run 51647558131 going, first of max 2; merged C2's c0c001f); B2 loaders `feat/brand-b2` @ 6a19947 built, B3 session_01DKV8rj4wu9jw8HqrHJx3tk (sonnet) does the open proofs (4 save checks reported red on main too: being confirmed); C2 opening `feat/brand-c2` session_01DKV8rgtmfS4uL5wBtKXrMv (opus, built, last checks); C3 opening a template `feat/brand-c3` @ 0596a75 (opus, slow-phone problem reported fixed; no Back arrow while opening, frames not looked at: session_01DKV8riKZxMW5uJzSBkEkV6 does both; ships only if right). Then: join on feat/brand, Review DA (opus), one android.yml run, the lead looks at icon and frames, main, `pages.yml` with `ota_flag=none` (nativeApi 5), tell the owner to install the new APK the same day: older ones get no web updates.
- **1b. Leftover bugs, batch 1** (features/leftovers-1.md, -da.md): `fix/left-a` done @ 68bcf04, merged into the join; whether drafts got slower is open, the Review DA measures it; `fix/left-b` B3, A5, B1, B2 done @ 1627bcd, session_01DKV8rhhhSnQ2fG1WpiWQg4 (sonnet) does B5 and the unproven checks. Joined by the lead on `fix/left-join` @ 5106c453 (tsc, build, trending tests pass); Review DA session_01DKV8rkKqNtjXyUGcjKaMgG (opus, note on da/left-review). Then late fixes from A or B merged in, fixes, one push to main, Pages + Android run (`touch` must be green), tell the owner, archive.
- **2. Hide Reels and music, and the Hindi switch (D-124: Hindi paused, no Hindi work or checks):** features/hide-reels.md. H1 to H7 coded (af9aecbb); H8 and all proofs: session_01DKV8rffgawq1bS4m2FtJW9 (sonnet), `feat/hide-reels`. At the join with feat/retire-carousels look at the Personal row of the share-in screen with both in. Owner's OK given 25 Dec (D-123): live once review and checks pass.
- **3. Carousels, new engine direction (D-123):** features/design-thinking.md. Part A done: research/carousel-audit.md, 40 live, 16 keep, 12 fix, 12 remove. Lead looked and agrees. 9 hidden on feat/retire-carousels @ 3c8340c (lead looked at Home before and after: good; changing to 8: w1-scrapbook keeps its 1-slide look, never judged; only its 3-slide look `sb-3` goes); session_01DKV8rgiFQS8UgMQTWf7pus (sonnet) merges main and moves old tests to visible cards. Joins with feat/hide-reels (same files: homeSplit, Intake, store); w1-birthday, w0-tips and catalogue are the only ones of their kind, so they stay until a replacement: ask the owner in the morning message (recommend: stay until replaced). Fixes: `feat/carousel-fixes` @ 9a2f3642, session_01DKV8rhck2ruNXJ7WA9wJ2F (opus). Lead's rule: saved drafts stay equal, so a fixed design gets a new id and the old one is hidden once the owner accepts; not on main before the owner sees pictures. The audit's plain photos had heads cut by the test recipe itself: that session redraws, and looks at w0-dump's removal again. Part B done: features/design-thinking-spec.md (lead's decisions on top). Build: A ground session_01DKV8rkDd4ro6mphpX4P6FY (feat/design-ground), B thread `feat/design-thread` @ 1a8fb1e built (optional `hindi` and G5 are here, not in A), joins still differ a little: session_01DKV8rkRPWRNF2Atb4sHQpL (opus), C judge session_01DKV8rhdpn83Kku53NTarvT (feat/design-judge-3), D type done @ d5d1706 (feat/design-type, squash on merge: a stray wheel is in its history; Gloock, Anton, Nanum Pen; lead looked: good; its sw.js change touches the live site, so it needs review before main; Unbounded and Space Mono are not in the APK: bundle them before B or C goes into the app), Design DA + drawing briefs session_01DKV8rgvZL4wCvQD1rqkUtf (study/design-da). Design DA done, its briefs accepted (spec L7, features/design-proof-briefs.md): E Still raining, D House full, F Inland letter first; the gaps they need are built on feat/design-ink, session_01DKV8rkRDqR89uitb6TyNru (opus). Next: join ink, C and D (then A, B), two sessions draw 3 proofs each, a third judges, pictures to the owner.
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
