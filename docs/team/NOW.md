# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2026-12-30 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS. Everything older: archive/now-2026-12-30.md (full copy of this file before the trim).

## Live on main
Template page (30 Dec, D-133): a tap on a template opens its page (big picture, small description, "More like this", "Use this template"). features/template-page.md; review notes handoff/review-tpl-page.md. Later items: features/open-list.md.
Before it, 3f153475 (30 Dec): the five redrawn carousels (Two cities, Window seat, Bombay by the sea, Two days in Udaipur, Just one photo) took the place of the old five (D-133); old ids are retired, old drafts still open. Looked at on the live site: all five on Home, no old one, all open. Known: with 17-18 photos 3 carousels are offered (was 4), with 19-20 only 1 (was 3).
Before it, all live: items 13 to 16 and D-132 (touch and keyboard fixes, small editor fixes, first-time fixes, small faults round 2, Save at once, calm first design, example-words reminder). None of it tried on a real phone by us.
Off or hidden: Reels and music (D-122), Hindi (D-124), Trending until launch (D-050), Creator feed.

## Running now
- Faces covered in three older photo carousels + Out all day's wider side photo: four safer copies, all on feat/faces-switch (b2cfbff, switch included). Review (review/faces-a, faces-review.md): two small must-fixes, builder on branch feat/faces-switch. Then old-above-new pictures to the owner with one yes/no question; merge only after their yes.
- Live fault: designs that tone their photos (`ink`, `tint`, `light`) keep the drawn stand-in after the sample photo has loaded (seen on Home: Out all day shows a palm tree). Cause: `ink.ts` keeps its copy, `samples.ts` `invalidate` does not tell it. Same builder, branch fix/toned-samples from main; no design change, so it goes live without the owner's yes.
- Carousels for 17 to 20 photos: features/big-sets.md (version 2); builder on feat/big-sets, new ids hidden until the owner picks.
- Designs for 17 to 20 photos: spec features/big-sets.md, with a Plan DA; then a builder (rough round first). Owner picks from pictures.
- Six small Save sheet fixes: builder session_01DKV8rgSLwA5Kwuv9DXRQkJ, branch fix/sheet-small. Then Review DA, then merge.
- Android smoke test repaired (30 Dec): it did not know the template page. The app itself was right.

## Next, in this order
- 3b leftovers: Photo on photo cuts a face at the far right; prints over faces; (Out all day is never offered by "start with photos": it is about a trip, D-105, as intended.)
- Small items: features/open-list.md. Android `sharein` ANR on reopening (features/return-freeze-handoff.md, cause not proven; save /data/anr with the next android.yml change).
- D-103: finish editing on single posts → Creator and carousels, bugs, one full check as a first-time user, a real phone pass (features/design-composer-spec.md 7). Then "Aa" and reels words, birthday + own frame, music engine B-057, R1.1 (video in any slot, background removal), Personal round B-054, monthly drop B-058.
- Reels, later: features/engines.md; notes on da/reels-engine and study/music-engine.
- Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing on the APK; 3D template idea (needs owner OK).
- Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test; Hindi native read.

## Rules that bite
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
