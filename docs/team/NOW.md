# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-28 01:10 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS.

## Live on main
**R1 released 22 Dec ~18:05 IST, main 28907b45** (Creator, transitions, music lengths, 4 new templates, round 5). CI judged on the same app code: transcode passed on b8f848be, smoke on 48359b1e (superset), video and ota on 38755342 (superset); the emulator jobs hung on the re-run. Still owed: Hindi native read.
Text editing without zoom, Season 1 (D-062). ShareKit. Trending OFF until launch (D-050). Engine 1 trend scout: features/trend-scout.md.

## Live since 25 Dec morning (all the owner's yes, in this order)
Items 1 to 12 (Hide, brand kit, turning words, batch 2, lighter copies, Home lighter, "Another design" past the tenth): archive/now-2026-12-27.md. Still true from them: `launch` on Android 14 can go red at "activity made again in the same process" (freeze, features/return-freeze-handoff.md); the judge fails batch 2 and the lighter copies for Pace, Even photos and Slide alone, the owner saw them and kept them.
13. **Touch, keyboard and "Another design" no longer get stuck** (owner's bugs of 26 Dec, D-130; features/touch-text-fixes.md). A lost finger-up no longer leaves the editor dead, quick swipes each count, a first tap selects words and a second opens the keyboard, a tap outside or Back lets go, old saved drafts make room for "Another design". Live as baf27b4c; Pages, touch-check 52007346664 and Android 52007346700 on main all green, with the real keyboard; the live site passed too; touch-mix 74/74 at 360 and 412, swp-stuck 56/56, keyboard.mjs all green. New workflow `touch-check.yml` runs them on each push that touches the editor. The cause on the owner's phone is not proven: wait for their word. Small, known: turning the phone or swapping keyboards while typing closes the keyboard; the "Sample photos" badge covers words at the top of a slide; "Put back" is partly off screen in the photo sheet.
14. **Small editor fixes** (`fix/editor-join` = editor-small + photo-pan), bb5ad075: the keyboard survives turning the phone or swapping keyboards while typing; "Put back" fits at 400 px and narrower; the "Sample photos" label stands in the header, off the picture (on a phone in place of "0 of N photos" until the first photo). Review found and fixed a stuck keyboard on a turned tablet. Photo moving: no real bug, only old checks. "Remove words" half hidden: not reproduced. Pages green, label seen on the live site at 360 (9/9). touch-check 52123726564 and Android 52123726517 green on the 2nd try (1st: swp-stuck mix counted one message twice, drafts were right; sharein = the known FocusEvent ANR, twice in that run). Not tried on a real phone. On main too, not fixed: polish-check 14 fails per size (sheet header spacing, dead area); swp-stuck "slow press says so in time" slow on one machine.
15. **First-time fixes F1 to F6** (features/first-time-fixes.md), 9a093880: a picked photo has an outline and lets go on a tap outside; a full post keeps its photos and says what was left out; Undo after "Another design"; the preview shows the slides as saved; cut words are said; one name per card. With them: a file that won't open leaves no hole, and a second pick waits for the first (`qa/first-photo.mjs pickrace`). Pages and touch-check green at once; Android run 52143297344 green on the 2nd try (1st: `touch` red, its measuring swipe never reached the page, so every tap was 160 px off; touch.sh now tries up to 5 times, not yet seen on the emulator). Checked by us at 360 and 412; not tried on a real phone. Not checked: two picks on Tips, typing on an added slide during a load.
- Birthday, Tips and Product carousel **stay** (owner, 25 Dec). Proofs B, C, D, E, F were not chosen: pictures only, on their branches (`feat/proof-b/c/d/f`, `feat/design-fog`).
- Out all day, known and small: at 3 slides only the cover photo is left; two photos touch at a join at 8 and 10 slides; a title can cover the body of somebody low on the left; a slice may move by ~3 % of the photo when the same draft opens its photos at another size (nobody gets cut). Figures are looked for on the editor's 1280 px copy, kept per photo.

## Running now (27 Dec; owner: "Start with next things what's in the list??")
The four builders (Sonnet, high effort) are done; each branch below:
- `design/weak-a` @ 7e5c769: DONE. d-two-cities-d, d-window-seat-c, d-sea-line-b. Pictures of all five (weak-a and weak-b) sent to the owner 27 Dec, waiting for yes or no per design. At release: old ids to retired.ts, release lists; pages.test.mjs is 7/7 with weak-a's three old ids retired. Known: these copies fail the judge's Lookalike against their own old versions; window-seat-c also fails "crosses a join" and "same outline" on purpose (windows stay inside their slides).
- `design/weak-b` @ 1b76f7cb: DONE, waits to be shown to the owner with weak-a. d-two-days-udaipur-b and d-just-one-photo-b, 4 photos, no repeats; pictures in qa/shots/weak-b/. At release: live.json, and pages.test.mjs P5 counts for 3/4/5 photos become 15/16/18 with these two.
- `release/five` (lead): weak-a and weak-b joined, old five retired, all lists updated. WAITS for the owner's yes. Red on purpose: T3 (arrange.test) and P5 (pages.test), because with 17-18 photos 3 carousels are offered instead of 4 and with 19-20 only 1 instead of 3 (new Udaipur holds 9 photos, old 14; new Just one photo 8, old 16). Passed 27 Dec: build, plain.mjs (1335 checks; its one fail was the old count 31, now 36), retired.mjs 54/54, notify-ids, worker tests 25/25. `worker/first-seen.json` has the day of preparing: set it to the release day.
- **Full app check as a first-time user** and its fixes: DONE, live (item 15).
- **Save at once, calm first design, reminder about example words** (D-132, features/save-and-first.md): A, B, C BUILT and joined on `feat/save-and-first` @ 6132c4f0 (includes round 2 so far). Pictures sent to the owner 28 Dec. Older checks being moved to the new save flow, one branch each: `qa/flow-1` (session_01DKV8rjqhCnmaZaVopbZwoP), `qa/flow-2` (session_01DKV8rg8NxGJvTEa4wy4Cjs), `qa/flow-3` (session_01DKV8rjMyqzYhXNP5fZYfQE), `qa/flow-4` + same picture as live (session_01DKV8rj5zQTGCMjf4dNmcdT); C's checks `feat/example-words-checks` (session_01DKV8riS2tN71vQNNVdTCrx). Then Review, then release AFTER round 2.
- **Small faults, round 2** (features/small-fixes-2.md): no design changes. All joined on `fix/small-2` @ 442400ed: A1-A5, the small x, B1-B4 (Home jump), Cancel on the silent copy, the tool panel (editor-v2 0 fails), words on a carousel's last slide. Now: all checks on the joined version `qa/round-2` (session_01DKV8ri3Huz7LjB2tpefvHD), Review DA `review/round-2` (session_01DKV8rjrWL2BWED9e64rYfT), old reds of drafts.mjs `fix/drafts-check` (session_01DKV8riPqSHgyDdpqHo4YMX). Then fixes, one merge (head commit WITHOUT skip ci).
The carousels go live only after the owner's yes with pictures (then the release lists and old ids to retired.ts). 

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
