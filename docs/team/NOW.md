# NOW (live state only; lead reads this. Stale lines move to archive/ in the same commit, see START.md "Rotation")
Updated 2027-01-02 IST. Lead: #17 session_01DKV8rivbMZzKLY4cRrMMwS. Older: archive/now-2026-12-30.md.

## Live on main
Six carousels (2 Jan, e2409703, D-134): All of it and One then many are new; Out all day, Prints on photos, Photo on photo and Long view took the place of the old four (retired, old drafts still open). Looked at on the live site. features/six-carousels-handoff.md, six-carousels-review.md, -app.md, -photos.md. Not tried on a real phone.
Splash ending and long words (31 Dec, 94dd32d7, the owner's yes): the dot turns into Home again (features/splash-fix.md); long words stay whole on Trip ticket, Just one photo and Sold by noon (features/long-words.md). Not tried on a real phone.
Small faults 5 (31 Dec): Back goes to the Drafts list a post was opened from; Arrange again is off with an empty spot; over 20 photos the line also says when faces were not checked; Another design never writes over an edit. features/small-faults-5.md, small-faults-5-review.md. Not tried on a real phone.
Smooth Home (31 Dec, 95cdf6e1): opening, Home scroll and the template swipe. Cards show a ready-made picture first and draw themselves only at rest. features/smooth-home.md, reviews smooth-home-review-2 to 4.md. Left for later: features/open-list.md.
A photo that can't be read any more no longer stops saving, is named, and is tried again; drafts made by the app no longer share a photo (31 Dec). features/photo-gone.md. Not tried on a real phone.
A photo brought back with Undo or Redo is kept on the device (30 Dec, older fault). features/photo-undo.md.
Template page (30 Dec, D-133): a tap on a template opens its page (big picture, small description, "More like this", "Use this template"). features/template-page.md; review notes handoff/review-tpl-page.md. Later items: features/open-list.md.
3f153475 (30 Dec): the five redrawn carousels (Two cities, Window seat, Bombay by the sea, Two days in Udaipur, Just one photo) took the place of the old five (D-133); old ids are retired, old drafts still open. Looked at on the live site: all five on Home, no old one, all open. Known: with 17-18 photos 3 carousels are offered (was 4), with 19-20 only 1 (was 3).
Before it, all live: items 13 to 16 and D-132 (touch and keyboard fixes, small editor fixes, first-time fixes, small faults round 2, Save at once, calm first design, example-words reminder). None of it tried on a real phone by us.
Off or hidden: Reels and music (D-122), Hindi (D-124), Trending until launch (D-050), Creator feed.

## Running now: nobody. Shown to the owner on 2 Jan, waiting for their choice
- Valentine (D-136): Hold on, All over the place, P.S., The one we posted; branch design/valentine-fixed, docs/team/mockups/valentine-fixed/. Live by about 4 Feb. Before Hold on goes live: a close selfie in slide 3's top box leaves a black patch (app fault). Two more ideas wait for couple photos. Page mockup shown 2 Jan (own page in the app, entry on Home), waits for a yes: branch design/valentine-page, docs/team/mockups/valentine-page/.
- Birthday (D-135): four reworked; branches design/birthday-every-year, design/birthday-rework, design/birthday-candles.
- Desktop: study and clickable mockup, branch design/desktop. Nothing is built before the owner's yes.

## Next, in this order
- Small items: features/open-list.md. Android `sharein` ANR on reopening (features/return-freeze-handoff.md, cause not proven; save /data/anr with the next android.yml change).
- D-103: finish editing on single posts → Creator and carousels, bugs, one full check as a first-time user, a real phone pass (features/design-composer-spec.md 7). Then "Aa" and reels words, birthday + own frame, music engine B-057, R1.1 (video in any slot, background removal), Personal round B-054, monthly drop B-058.
- Reels, later: features/engines.md; notes on da/reels-engine and study/music-engine.
- Backlog heads: B-045, B-047, B-051, B-052, B-053; K2 logo fallback; export timing on the APK; 3D template idea (needs owner OK).
- Pre-launch: AAC/licence review and lawyer note (D-067); Sentry DSN; cheap Android 9 phone test; Hindi native read.

## Rules that bite
- A push to main can be refused by the session's own guard: ask the owner in the chat, naming main; never find a way round.
- The owner, 31 Dec: do only what they ask, then stop. All building and reviewing in child sessions (create_session), telling them when one starts and ends.
- Live designs are frozen: changed photo spots or word keys need a new id. New designs need the owner's yes with pictures. Prices stay locked.
- A session whose first message quotes the "Report to" words is counted as a child by .claude/hooks/context-limit.py. Never put them with a colon in a lead's first message.
- Lead 17 is at depth 7 of 8: sessions it creates can't create their own; the next lead is best started by the owner.
- Building sessions: Sonnet, high (D-131). Reviews: Opus, high.
- If the Android `ota` job says "never ready": look at `CapacitorUpdater.set` in src/platform/ota.ts on slow phones.
- Android `launch` on 14 can go red at "activity made again in the same process" (known).

## Waiting on the owner (none blocking)
- The Android `ota` test fix: asked twice.
- Birthday own frame (D-099): build in the app, bring a picture, or both.
- Whether the stuck feeling on their phone is gone (item 13).

## Owner to do
- Delete merged branches (sessions get 403); older list in archive/now-2026-12-22.md "Owner to do".
- Turn off connectors Postique does not use.

## Settings
maxDpr2 ON, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF. Creator mode: 7 taps on "About and privacy" in Settings.
