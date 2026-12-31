# Review of small faults 5 (`join/small-faults-5`, b0208af4, against origin/main dd4eb93b)

**GO LIVE.** No MUST. Three SHOULD, none loses a photo, a word or a draft in anything that was run.

## SHOULD
1. **The Drafts list can come up over Home without a history entry (browser only; new).** Home, See all, open a post, then go back two entries at once
   (`history.go(-2)`, what a long press on Back does, or two Backs in the same moment). An open panel takes the first try; do it again.
   Expected: Home. Got: the Drafts list with history on Home's entry; the next Back leaves the site.
   Seen once with each of the two; origin/main showed Home in both. One more `go(-2)` run left the site on this branch and on origin/main alike, so it proves nothing.
   Two Backs 30 ms or more apart are fine, also at CPU 4x. Arrow then Android Back is fine from 0 ms, at CPU 4x.
   Cause: `fromList` is still set when Back lands on an entry that is not Settings, and the layout effect in `App.tsx` then shows the list.
   Likely fix: in `onPop`, with no post, clear `fromList.current` when `e.state?.settings` is not there (not tried).
2. **Forward from the list closes it (browser only; new way to get there).** Open a post from the list, Back, Forward. Got: Home, on the post's stale
   entry; the next Back is used up stepping off it, then Home stays. origin/main is on Home already there, and Forward does nothing.
3. **From reading only, not reproduced.** `apply` in `useAgain.ts` takes "not applied" for "will never be". While the post is being left, `edit` in `App.tsx`
   puts the change in a queue instead. If the leave then fails (the post cannot be saved) and the person stays, the queued Another design still
   lands, after the press said it did not work and after the copy of the first post was removed. Undo should bring the first design back.

## Checked and fine
- **Arrange again** (360 wide, 3 and 9 photos): grey after remove, Redo and an added slide without spares; on after Undo, a photo added, a slide deleted
  (with 2 spares left). An added slide greys it with no word why; that is the rule as written.
- **Another design**, 3 presses within 40 ms, and Back 25 ms after a press, CPU 4x, with and without typed words: 1 draft, or 2 with words;
  typed words in both, no photo missing, no stored photo without a draft. The edit-not-yet-redrawn cases: the committed `edit` part only.
- **Over 20:** `over` passes at 390 (English 20 photos, Hindi 8) and at 360, nothing cut. That it stays quiet when faces were checked or 20 or fewer were picked: read, and the
  unit tests; not run on screen, except that the faces sentence goes after Check again.
- **Back:** 5 posts opened and closed in a row (one entry more in all), Preview and Save open, reload in the post and on the list, a post from Home, from a
  template page, before and after a list visit. Home keeps its place (120 px). A Home card opens after a list visit.
- **Suites:** build, trending 25/25, design-engine 59/59, small-faults-5 all four parts (`hole` and `edit` at 360, `back` at 390, `over` at both).

## Not done
- Swipes on Home after the list: my gesture did not scroll Home even before the visit, so it says nothing either way.
- A tapped notification (read only: `fromList` is cleared first). Drafts saved on origin/main (the diff touches no stored format; not opened).
- Undo and Redo around Another design; designs with a photo behind the post; a real phone.
- The older scripts changed on the branch (back, drafts, first-save, scroll-lock, swp-again) were not run.
