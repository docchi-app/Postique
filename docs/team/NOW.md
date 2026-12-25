# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-25 06:30 IST (on branch docs/now-night; not on main yet). Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS (took over from #16 session_01DKV8rhxfrK7jH3MgXDxxad, full; it forwards late messages).

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Night plan, 25 Dec (owner 00:24: "Think and complete this all till morning I will check everything then")
- May go live tonight once review and checks pass: leftover bugs, hide Reels + music + Hindi switch, brand kit (with the new APK link ready), weak old carousels hidden (D-123).
- Not live before the owner sees it: new designs (proof of 6) and anything else new. Have them ready as pictures.
- Join order: bugs → hide → brand kit → audit. Each: join, Review DA, fixes, one CI run, look at pictures, push, check the live site.
- Lead 17 stays until morning: the owner set auto-compact at 220K in it (00:36), so no handover to a new lead tonight. Morning message: one, short, with pictures and what is not finished.

## Running (25 Dec), order D-122. Older detail: archive/now-2026-12-25.md
- **1. Leftover bugs: LIVE** as 522fea3 (review `da/left-review`). Android 51657273440: green but `video`, which hit its 25 min limit on a slow runner after its checks passed (run shows cancelled; the next push runs it again). Later, on main before too: Undo dead after an app switch within 5 s of a delete; clock set back loses the last words on reload; "make room" + reload loses words; typing p95 170-200 ms at CPU 4x; red before too: creator-share B1, music-song label, editor-v2 `.v2-tool` nth(4).
- **2. Hide Reels, music, Hindi switch + weak carousels + Cancel fix: READY, NOT LIVE.** `feat/hide-release` @ 82a3a06 (fast-forward of main 99e0c35, transcode script fix joined, transcode run 51692608670 green). The push to main was refused by the permission check of the session: needs the owner's OK. nativeApi 4: goes ALONE, before the brand kit; its own full Android run is the one on main. Reds that main has too: nativesave (4 checks out of date), seq-saved note text, trending (needs a QA build).
- **3. Brand kit: READY, NOT LIVE.** `feat/brand-final` @ 1ae08b1, full Android run 51694453687 green, all 16 jobs. Its APK (artifact 17812581137, native API 5) has the same signing certificate as the last main APK; it can be tried before the release: a missing v5 channel is ignored (src/platform/ota.ts:171). Launch pictures looked at: icon, mark and hand-over right on 34. The old cold-start freeze showed once in `sharein` on the emulator (51692709634); the script now saves the main thread's stack when it happens. On API 24 and 28 the page stays black: known, WebView too old (later: a plain "update Android System WebView" screen).
  - Release steps: after 2 is live and its run is done, merge main into this branch (head without the skip-ci words), push to main (the "Web update for the Android app" step fails, expected: no v5 yet) → when that run is done start pages.yml by hand with `ota_flag=none` once → `ota/dev/v5/manifest.json` must answer 200 → no other push in between. Installed APKs (v4) get nothing new after it: the owner installs the new APK.
- **4. Carousels** (features/design-thinking-spec.md): `feat/design-next` @ 07eeebd joins the engine work. Six proofs, pictures only, shown from 8 up: **D** 8 (main picture only) `feat/proof-d` @ 36b660e, **A** 8.5 `feat/proof-a` @ ff14b04, **C** 8 `feat/proof-c`, **F** 8 `feat/proof-f` @ 0f6fe67, **E** 8 `feat/design-fog` @ bf8b93d, **B** 8 `feat/proof-b` @ 9978a9d (plain set: slides 5 and 6 broken). Judges: `da/proof-judge-3`, `-4`, `-5` (faults to fix before release are listed there; no polish before the owner has chosen). Licences right for all, the three newest included.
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
