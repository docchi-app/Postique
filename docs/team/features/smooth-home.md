# Smooth opening, Home scroll and template swipe
Status: building · Branch: fix/smooth-home (from 7fe126e1) · Owner, 31 Dec: "The loading or home screen is not smooth. It lags abit. The scroll and the template scroll does not work in a smooth way."

## Measured (qa/lag.mjs, built site, 412x915 @2.625, 4x CPU, software drawing: no phone GPU, so only main-thread time counts)
| | now |
|---|---|
| Home, first way down (4 flicks) | 6.5 to 9.0 s of long tasks, 18 to 25 frames over 100 ms, longest 0.7 to 1.2 s |
| Home, same way down again (3 flicks) | 0.4 to 0.8 s of long tasks |
| Opening | Home appears with half empty cards, stands still 0.3 to 0.6 s, photos then pop in card by card (qa/open-film.mjs) |
| Template page, 4 swipes on (w5-album) | 32 frames over 50 ms, longest 283 ms |
| Template page, opening it | 7 frames over 100 ms, longest 400 ms |

Causes: (1) each card paints its first picture live as it enters the screen: 36 first pictures in 4 flicks, one took 291 ms. (2) On opening, the first cards paint, load photos and play their build-up at once.
(3) On the template page the next slide is painted while the finger is still moving, the whole page renders again when the slide number changes, and the cards under it go on playing.
(4) A gliding carousel card paints finished pictures of its slides ("sheets") inside the glide, and drops them when it leaves the screen, so they are painted again each time.
Tested, no difference: the blur behind the chips. Leave it. Tried before and dropped: painting cards before they are on screen (feed-scroll.md).

## Build
### 1. A ready-made picture for every card
- One small WebP per template: the card's finished first slide (carousel: view x = 0, t = its end; story: STILL_TIME), with its own sample photos, 368 px wide, about 35 KB at most each and 1.8 MB for all. Made by a script from the real engine in Chromium (`node scripts/posters.mjs [ids]`), stored where the build gives it a hashed name.
- The card shows it as an `<img>` UNDER its canvas (async decode, fetched near the screen). An undrawn canvas is see-through, a drawn one covers it. Nothing jumps: same box, same corners.
- A card with its picture in does NOT paint while the page is moving. When the page has stopped, the cards on screen take over one at a time, at most one per frame and with a free frame between, only once their fonts, papers and photos are in (no cartoon stand-in, no fade), at exactly the picture shown. Then they play on as today. A finger on the screen counts as moving (from touchstart).
- A card whose picture is missing or failed works as today. Hindi names/words on: as today.
- A tap on a card that has not painted yet must still give the template page's opening movement and the editor's card-to-editor movement a filled picture (PageFrom / arrive.tsx read `canvas`).
### 2. Opening
- The pictures of the first screen's cards are fetched and decoded behind the splash. Home's first frame shows them full. They do not play their build-up at opening. The splash must not get longer; if a picture is late, Home does not wait for it.
- The canvases take over as in 1, after Home's own entrance is done.
### 3. Glides
- The sheets a glide needs are painted before it starts, at most one per frame, never while the page moves; the glide waits for them. Keep the sheets of the cards on screen and of the last few that left (a fixed cap; say what it costs in memory).
### 4. Template page
- A swipe of the slides counts as moving for the cards under it (they hold).
- No slide is painted while the strip moves. Slides two either side of the shown one are ready beforehand, painted at rest, one per frame; further ones are let go at rest. A fast swiper never sees an empty slide: until a slide is painted it shows something sensible (a scaled neighbour is NOT sensible; its thumb photo or card tone is).
- The slide number changes without rendering the whole page again.
### 5. Ids and checks
- `qa/posters.mjs`: every template on Home has a picture; each matches what the card paints (say the tolerance); a missing or old one is named. Put the "make the picture" step in the list of steps for switching a template on.

## Must stay
Cards at rest look as now (compare at rest, all cards, main against branch). Drafts, exports, saves, the editor: not touched. Live designs are frozen: no template file changes. No new dependency.

## Targets (qa/lag.mjs, 4x, same machine, main and branch taken in turn, two runs each)
Home first way down: under 2 s of long tasks, at most 6 frames over 100 ms, no first picture painted while moving. Opening: first Home frame has every card on screen filled; no stand-still over 150 ms after that. Template swipes: no slide or card painted while moving; at most 6 frames over 50 ms in 4 swipes. If one cannot be met, report the number; do not trade looks for it.
