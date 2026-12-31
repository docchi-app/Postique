# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-31 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS. Everything older: archive/now-2026-12-30.md (full copy of this file before the trim).

## Live on main
Smooth Home (31 Dec, 95cdf6e1): opening, Home scroll and the template swipe. Cards show a ready-made picture first and draw themselves only at rest. features/smooth-home.md, reviews smooth-home-review-2 to 4.md. Looked at on the live site; WAITS for the owner's try on their phone. Left for later: features/open-list.md.
A photo that can't be read any more no longer stops saving, is named, and is tried again; drafts made by the app no longer share a photo (31 Dec). features/photo-gone.md. Not tried on a real phone.
A photo brought back with Undo or Redo is kept on the device (30 Dec, older fault). features/photo-undo.md.
Second first-time check (30 Dec): two testers, their faults fixed. Photos: a dark photo is not put first, Another design keeps the typed words and never loses a restyled post, Arrange again always answers. Screens: the Save sheet shows the whole picture, the words' box is in sight after a tap, Swap takes an empty spot, Back leaves Select first, an old picture on Home is made anew. features/first-time-2-ui.md, first-time-2-photos.md; left for later: features/open-list.md. Not tried on a real phone.
Photos left out (30 Dec): the line under a post says photos did not fit before it says photos moved; when faces were not checked either, one line says both, with Check again; the Photos header says "19 in, 1 spare"; the chooser never drops over 2 photos more than needed; a design may say `from: N`. features/left-out.md, left-out-review.md.
Template page (30 Dec, D-133): a tap on a template opens its page (big picture, small description, "More like this", "Use this template"). features/template-page.md; review notes handoff/review-tpl-page.md. Later items: features/open-list.md.
3f153475 (30 Dec): the five redrawn carousels (Two cities, Window seat, Bombay by the sea, Two days in Udaipur, Just one photo) took the place of the old five (D-133); old ids are retired, old drafts still open. Looked at on the live site: all five on Home, no old one, all open. Known: with 17-18 photos 3 carousels are offered (was 4), with 19-20 only 1 (was 3).
Before it, all live: items 13 to 16 and D-132 (touch and keyboard fixes, small editor fixes, first-time fixes, small faults round 2, Save at once, calm first design, example-words reminder). None of it tried on a real phone by us.
Off or hidden: Reels and music (D-122), Hindi (D-124), Trending until launch (D-050), Creator feed.

## Running now
- Four older photo carousels with safer places for faces (Prints on photos, Photo on photo, Long view, Out all day): ready on join/faces-switch. Old-above-new pictures sent 30 Dec; WAITS for the owner's yes. Then retired.mjs and drafts.mjs on the joined branch, merge, look at the live site.
- Two carousels for 18 to 20 photos ("the good days"/One then many, "all of it"): repaired, joined and measured on feat/big-sets-round7 d68d969 (`from: 18`; 18 photos: none left out). New pictures sent 30 Dec, WAIT for the owner's yes. Then the switch-on list (big-sets-review.md, photo-singles-handoff.md; the comment in designs/index.ts says 17). Both stay in `WAITING`. Older big-sets branches: do not merge.
- Small faults round 5: built on fix/small-faults-5 647f763e, not reviewed. WAITS for the owner's yes. Before a merge: revert item 6 (7269a898), it goes against first-time-2-ui.md.

## Next, in this order
- 3b leftovers: Photo on photo cuts a face at the far right; prints over faces; (Out all day is never offered by "start with photos": it is about a trip, D-105, as intended.)
- Small items: features/open-list.md. Android `sharein` ANR on reopening (features/return-freeze-handoff.md, cause not proven; save /data/anr with the next android.yml change).
- D-103: finish editing on single posts → Creator and carousels, bugs, one full check as a first-time user, a real phone pass (features/design-composer-spec.md 7). Then "Aa" and reels words, birthday + own frame, music engine B-057, R1.1 (video in any slot, background removal), Personal round B-054, monthly drop B-058.
- Reels, later: features/engines.md; notes on da/reels-engine and study/music-engine.
- Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing on the APK; 3D template idea (needs owner OK).
- Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test; Hindi native read.

## Rules that bite
- The owner, 31 Dec: do only what they ask, then stop. All building and reviewing in child sessions (create_session), telling them when one starts and ends.
- Live designs are frozen: changed photo spots or word keys need a new id. New designs need the owner's yes with pictures. Prices stay locked.
- A session whose first message quotes the "Report to" words is counted as a child by .claude/hooks/context-limit.py. Never put them with a colon in a lead's first message.
- Lead 17 is at depth 7 of 8: sessions it creates can't create their own; the next lead is best started by the owner.
- Building sessions: Sonnet, high (D-131). Reviews: Opus, high.
- If the Android `ota` job says "never ready": look at `CapacitorUpdater.set` in src/platform/ota.ts on slow phones.
- Android `launch` on 14 can go red at "activity made again in the same process" (known).

## Waiting on the owner (none blocking)
- Birthday (D-099): picks from the 8 mockups (design/birthday 6c4d98b); own frame: build in the app, bring a picture, or both.
- Whether the stuck feeling on their phone is gone (item 13).

## Owner to do
- Add docchi-app/Postique to the monthly scout task before 1 Jan (else it cannot push).
- Delete merged branches (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.
