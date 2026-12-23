# Review DA: 12 photo carousels (w5-*)
feat/carousels-1 @ a6c431e merged onto main 39c24dc in a scratch worktree (never pushed). Chromium, 390x844 touch, built site.

## MUST
1. **`trending-ids --check` fails on the merged tree** (passes on main). `worker/ids.json` and `worker/first-seen.json` lack the 12 ids. The Pages step goes red; the deploy itself goes on (pages.yml:104-107). Running `node scripts/trending-ids.mjs` gives 58 ids, check then passes the file rewrite, worker tests 25/25. Set the first-seen date to the release day.
2. **w5-over: a tap on the small date on the cover edits the title.** Open Photo on photo, tap "December 2026": the title field gets focus. `tapWords` takes the first text box that holds the point, with 6 units of padding, not the nearest or smallest (src/ui/Editor.tsx:1181). The date is still reachable in the Words list.
3. **Words tool: after a slide is added, slide chips jump back.** ALREADY ON MAIN, not caused by this branch. Open Photo dump, "+" three times, Words, tap chips 3 to 7: the view returns to slide 2 within about 1.3 s (main and merged both: `1>1 2>2 3>2 4>2 5>2 6>2 7>2`; with no slide added all chips hold). Seen on Album, Torn and Photo issue too. The new carousels meet it more often, because picking many photos adds slides on its own. Likely the camera effect at Editor.tsx:1264-1279 (cause not proven). The lead may ship with it, since it is live today.

## LATER
4. Auto-added slides can leave the closing photo empty. 17 photos in w5-over: 8 slides, 17 of 20 spots; the last slide is a full-page blur in the saved file. Ribbon and By hand end on 17 of 18. The editor shows "+" and the Save sheet warns "spots are still empty".
5. w5-over has a single colour, so its Colour tool offers nothing to change.
6. Three designs have different names in notifications and in the app: Photo stack / Photo on photo, Contact page / Contact sheet, Photo prints / Prints on photos (src/ui/homeSplit.ts NOTIF_NAME).
7. Home is heavier: 23 to 35 cards, 1309 to 1492 KB, canvas 22 to 31 MB, JS heap 5-7 to 8 MB. First card at 4x CPU: main 2.6 and 4.4 s, merged 5.7 and 5.4 s. Two noisy runs each: a direction, not a measured regression.

## Passed
- Merge: no conflicts; tsc and vite build clean. Not carousel-only in the branch: the Words ring and the first-open hint positions (Editor.tsx, applies to every carousel), `prev` passed to slides (seq.ts, types.ts), QA harness and known-ids. Nothing found that must stay off main.
- Existing templates: 394 draws (262 carousel/grid/puzzle, 132 story), 0 different.
- One-draft rule: edited words continue, one record (9 or more of 12 designs reached this check, no failure).
- Photo fill, remove slide, undo (same slides, words, photos), add slide where under 10, photo swap, filter, colour (except 5): no failure in the designs that finished. Draft card restores words and slides.
- Text taps: all pass in One tone and Contact sheet. In the others every text up to the point where finding 3 starts passed, except finding 2. Album passes all 7 slides when no slide was added.
- Save, all 12: file count = slide count, names in order, 2160x2700, 0 console errors. Saved vs preview mean difference 1 to 7 of 255 at 72x90 (scaling and JPEG level). Larger only on slides with empty spots.
- Seams: each slide drawn alone vs the same cut of the whole strip, 3, 7 and 10 slides, all 12. Joins line up; only antialiasing on tilted edges differs (max 62 of 255, at most 142 edge channel values per 10-slide post).
- 12 MP: 4 px noise blocks in 4000x3000 files stay clear in Long view files (contrast sd 76-84).
- Samples: no new photo files; 17 existing ones used, all in the credits, ids are people and places, no animals.

## Not run, or not complete
- Texts on later slides after auto-adding, for 10 designs (blocked by finding 3); empty-spot saves only on Album; 12 MP only on Long view.
- The full editor flow crashed or timed out in my script for White room, Long view, By hand (after swap) and, in one run, Magazine, Torn, Prints on photos; their save was rerun and passed.
- Order of slides themselves cannot be changed in the UI as far as I found; only photos were reordered.
- Creator pixel gate (CREATOR=1), swipe video, native share sheet, real phones, iOS Safari, Hindi and looks (Design DA), search words and category chips (my script found no search box), card thumbnails by eye, editor memory at 4x CPU.
