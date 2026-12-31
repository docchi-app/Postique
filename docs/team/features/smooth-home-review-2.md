# Second review of the smooth Home (28f3609b against main 7fe126e1)
Verdict: **FIX FIRST** (finding 1). Jobs 1 to 3 done, **jobs 4 to 7 not done**: stopped by the room limit. Scripts: `qa/smooth-review/` `tpl-swipe.mjs`, `fade.mjs` + `fade.py`, `film.mjs`.

## Findings, worst first
1. **Template page: fast swipes show an empty dark tile over the whole picture. Main: no.** Nothing is painted until 150 ms after all movement has ended and the finger is up.
   See: `CPU=4 PACE=40 URL=.. node qa/smooth-review/tpl-swipe.mjs end w5-album`. Longest empty time in ms, to the end / back to the start, one run a row:
   | w5-album, 4x CPU | branch | main |
   |---|---|---|
   | flicks 40 ms apart | 1167 / 1165 | 0 / 0 |
   | flicks 350 ms apart | 1062 / 850 | not run |
   | last finger rests 3 s on the picture (`HOLD=3000`) | 4269 / 4271: empty as long as the finger is down | not run |
   At 1x CPU it is as long (1.7 s in an earlier form of the script that flicked on past the end; main 0), so it is the waiting, not the painting: a slide paints in 1 to 50 ms.
   Swiping while the page opens (`early`, 1x): w5-album 844, d-sea-line-b 1176, w3-wrapped12 1184; main 39, 28, 23. In the first 3 s only one slide ahead is painted, so two quick swipes are enough.
   Where: `src/ui/TemplatePage.tsx` `next()` (`swiping.current || isScrolling()` returns), `spare`; `src/ui/scrolling.ts` `check()` (`touching`).
   The gain it buys: no slide painted while moving (branch 0, main 4 to 8), frames over 50 ms in the same swipes 3 / 3 against 10 / 7.
2. **Cold start with slow fonts: finished cards are shown, taken away for the loader, and shown again. Main: has the loader too, but over empty tiles.** One run each, font files held 3 s, 4x CPU: branch cards full at 2.1 s, only the loader at 2.5 to 3.2 s, cards back by 3.7 s.
   See: `FONTS=3000 FROM=1.4 STEP=0.36 OUT=x.png URL=.. node qa/smooth-review/film.mjs`. Cause not looked for; the pictures need no fonts, so the loader has nothing to wait for.
3. **The puzzle card's headline is seasonal. Main: no (it has no pictures).** The picture says HELLO 2027; the live card says THE FEED, REFRESHED outside 15 Dec to 15 Jan (`src/templates/datecopy.ts:46`, `puzzle.ts:18`). From 16 January a whole headline changes before people's eyes.
   See: `DAYS=75 OUT=dir URL=.. node qa/smooth-review/fade.mjs puzzle`. Other cards change only a small date (known), e.g. w5-contact December 2026 to March 2027.
4. **Use this from a later slide: the editor's cover does not turn to slide 1 on the way, it crosses at the end. Main: the same.** `TemplatePage.tsx:431` `toggleAttribute` writes `data-off=""`; `src/brand/arrive.tsx:210` tests `dataset.off`, which is then empty and counts as no. Seen on film on both.
5. By reading only, not run: a card painted hidden and then turned before it is shown keeps the old bitmap size (`LiveCanvas.tsx` `sizeSeen` returns while `waits`; `paint` returns at once when `painted`). May be the unexplained "turned" case of the first review.
6. Open: after template page and Back, one self-sliding card did not move in 6 s on the branch (d-till-the-lights, d-december-kept-b; one run each); on main all moved. Belongs to job 4, not followed up.

## Checked and fine (one run each)
- Template page: number and label agree in every frame, both; Use at once after two flicks carries the right slide (3), both; Back in the middle of a swipe, then open again: slide 1, full; one-slide w1-scrapbook. The most slides on Home is 8 (d-sea-line-b, w3-wrapped12).
- The fade, today's date: 24 cards filmed at 1x CPU, brightness never leaves the range of its two ends by more than 0.9 of 255, biggest step between frames 1.4. Ten looked at by eye: no jump, flicker, dimming or change of sharpness. w5-torn and booth were not caught (torn: my own scroll fell into the frames).
- The opening film, 4x CPU: Home is full when the opening lifts, on both; nothing pops in.

## Not checked
- Job 4: a minute of self-sliding cards, empty slides, the wrap, starving, the sheetKeep cap and repaint, growth after five scrolls.
- Job 5: tapping cards before and after takeover, page off, Creator side, Hindi and back, Home from the editor and from drafts.
- Job 6: `qa/drafts.mjs` on both, so the missing line (186 against 187) has no name yet. I read the diff once: the clean-up after unmount lets go of listeners, timers, the line entry and the sheets, and I saw nothing that touches a saved draft or an export. Not proven by a run.
- Job 7: `qa/back.mjs` and home-tabs on either side.
