# Review: template page (feat/tpl-join at 554c7ad)
Verdict: ship after fix 1. Part of the brief was not reached (see the end): the texts and the six suggestions were not reviewed.
Runs: dev server, Chromium, touch, mostly 360x800, with Music/Reels/Hindi off unless said.

## Findings
1. **MUST. The editor can stay on cartoon stand-ins (new with the page).** `src/ui/TemplatePage.tsx:68` (`hold`) + `src/engine/samples.ts:263,299`.
   Steps: photos slow (3 s and 5 s each tried), tap a card, Back after 0.7 s, tap it again, Use. The big photos are cartoons and stay so (looked again 6.5 s
   later with all fetches done). Main with the same steps shows the photos.
   Why: closing the page releases the photo entries, but the running fetch stays in `inflight`; the next `loadSample` is handed that old run, which
   then throws its photo away, and nothing asks again.
   Cure, tried in a scratch copy, works: `releaseSamples` also does `inflight.delete(k)`; the `finally` deletes only if `inflight.get(k) === run`.
   Check: `qa/template-slow-photos.mjs` (fails on this branch, passes with the cure).
2. **LATER. Focus is on `<body>` after a page opens** (360, 390, 412, 844 wide). A screen reader is not told a new screen came. `TemplatePage.tsx`, on mount.
   Cure: focus the h1 (`tabIndex=-1`, `preventScroll`). Not compared with how other screens of the app do it.
3. **Already on main, not from this branch:** a "new designs" tap while the editor is open lands on Home at the old scroll, not at the new card (it was
   2,664 px down the screen). Same on main and here, dev server only; from Home and from a page it scrolls right. Check on a built app.

From reading only:
- The 170-240 ms frame when full photos arrive: `sig` holds the count of loaded photos, so each photo that comes in redraws the shown slide and its
  neighbours. Cure to try: wait ~150 ms after the last photo before redrawing. Not measured; I would not hold the release for it.
- `hold` releases 300 ms after a page closes unless `.editor` is already there. A draft of the same template opened in that moment could lose its photos
  and load them again. Not reproduced.

## Attacked and sound
- History: page → page → Back/Forward, two fast Backs, two fast Forwards, jumps of 2, three arrow taps in a row, three Android Backs in one tick; Home's scroll kept.
- Reload on page 2 and in the editor: Home, clean entry; Forward afterwards shows the page, Back is Home.
- Three taps on a card or on Use: one page, one editor. Android Back 60 ms into the opening, and Android Back 200 ms into the editor's opening.
- Photos added → Back → "Saved as draft", page shown, one draft; Use again without a change makes no second draft.
- "Start with your photos" → Stop → page → "Try again" over the page: Stop returns to the page; finishing opens the editor, Back the page, one draft.
- Notifications, by calling the app's handler: draft tap on a page, while a page grows, in an editor over two pages; new-designs tap on page 2 and while opening.
- Layout by numbers at 360x800, 390x844 (reduced motion), 412x915, 844x390: no sideways scroll, facts above the button; at 844x390 the facts need a scroll.
- Offline (photos blocked): page opens, Use opens the editor, no page errors. Reload on Home behaves as on main.

## Not reached
- D: texts against the designs, and whether the six make sense. Not looked at.
- E: page switched off was not run. 130 % text not run. C was checked by numbers, not by eye.
- B: canvases left over, timers after unmount, hidden Home drawing. Only the photo release was attacked.
- Back at 20/120/400 ms after Use with the *browser's* Back (that script stopped early; the Android path passed at 200 ms).
- A shared photo from another app and an Android sheet open over the page: need the phone build. "Add + remove a slide, Back" from the tpl-way handoff: not diagnosed.
