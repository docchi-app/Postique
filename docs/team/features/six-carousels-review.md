# Six carousels: review (2 Jan 2027)

Reviewed `feat/six-carousels` at f49f0d7 against main 0488a83. **Verdict: no PASS yet. Nothing found that must be fixed, but the
review is half done:** it reached its 180K limit before jobs 3 and 4 (the six used in the app, "Start with your photos").
Not a FAIL: no fault was found in what ran. Do not go live on this report alone.

## Must fix
- None found in the parts that ran.

## Small
- None new. The handoff's weak spots were not looked at again.

## Ran, and what came out
1. **The diff, read** (`src` and `worker`; the two big design files skipped as told; `live.json` and the qa/design-engine tools not read line by line).
   - The four old ids are in `RETIRED`, each has its `-b` copy in `REPLACED`, so a phone that has seen the old one does not get "new" for the copy.
   - `worker/ids.json` and `first-seen.json` hold the same 111 ids. The four copies carry the old day, so Trending does not boost them
     as new. Earlier copies were given their own day, so this is a change of habit, not a fault.
   - Old ids keep their Home and notification names. `src/engine`, `src/drafts`, `src/notify`, `scripts` and `Editor.tsx` are not changed.
   - Nothing in the app code that the handoff leaves out.
2. **Old drafts from main, opened here** (same origin and storage, 390x844, both production builds). Out all day, Photo on photo, Long view,
   Prints on photos, each twice: sample words + 3 photos; own words + 7 photos + 2 more slides where there was room + a moved photo. 8 of 8:
   - opens with the same number of slides and the same words; a word can be changed; Undo brings the words back; no page errors;
   - after edit and Undo, the saved pictures have the **same bytes and the same names** as the ones main saved (2 to 9 files each).
   - On screen: not proven pixel by pixel. My captures of the editor differ on some slides. The one pair I looked at is the same picture
     a few pixels apart, which fits a slide still moving. With longer waits (Out all day, 3 photos) the worst difference was 6 of 255.
     The saved files are the stronger proof.
3. **Checks**

   | Check | Result |
   |---|---|
   | `joins.mjs` | 9 lines, the same 9 as main; none on All of it, One then many or Out all day's copy (it reads designs only, not `w5-*`) |
   | `join-crop.mjs`, all `w5-*` with the three copies | 91 passed, 0 failed |
   | `faces-same.mjs` against main | 54 rows, 0 differ |
   | `retired.mjs` | 62/62 |
   | `test:trending` | 25/25 |
   | `notify-ids.mjs`, `notify-copy.mjs` | ok |

## The two claims to settle: by reading only, not run side by side
- **Unfilled spots saved blurred.** Probably old. `src/engine/seq.ts` blurs a spot that shows a photo a second time, and this branch does
  not touch `src/engine`. I did not save a part-filled carousel on both builds to compare.
- **"Not saved" after many quick "Another design" taps.** The editor and drafts code is the same as main's, and the handoff saw it on main.
  Whether the draft is lost or only late is **still open**.

## Not run (for the next reviewer)
- Job 3: the six in the app at 390x844 and 360x800: fewer, exact and more photos, long words, add and remove slides, Back, reopen, save.
- Job 4: "Start with your photos" with 1, 4, 10, 18, 20 photos through the whole cycle.
- From job 2: a "Start with your photos" draft made on main that landed on one of the old four.
- From job 5: drafts-back against main.
- Asked by the lead afterwards: does `clearJoins` slide an edge-to-edge box and leave bare ground (upright selfies, every box at a join)?
