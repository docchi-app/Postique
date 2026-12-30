# First-time check 2: screens (branch `fix/first-time-2-ui`)
Faults two testers found using the live app. Check: `qa/first-time-2-ui.mjs` (dev server; part `picture` needs a built site).
It fails on the old code and passes here (parts `queue` and `setsnap` need the dev server). Template art and saved drafts are untouched.

| # | Fault and cause | Fix (check part) |
|---|---|---|
| 1 | Result sheet cut a 4:5 post: `.result img` forced 9:16 with `cover`. The 9:16 boxes in the many-slide row had the same rule. | Every picture and video keeps its own shape (`sheet`). |
| 2 | Crop row: "Put back" left Auto/Top 31 and 25 px. The fixed-photo line squeezed them the same way. | "Crop" word leaves the row then; the line goes under it (`crop`). |
| 3 | A tap on movable words scrolled the panel to size/turn, with the box under the fold. | A tap (and "Change them") scrolls on to the box; size and turn stay above it. A−/A+/Remove are then above, one swipe down (`words`). |
| 4 | Single post: the Example words switch took the row of the first box. | Under 900 px high the first box comes before the switch. Under 420 px above the keyboard the switch hides, so the card is larger (`short`). |
| 5 | The soft dot already had a 44 px area, but the photo strip's row cut it to 37-40 px. | The strip's area sits higher; drawn the same (`soft`). |
| 6 | Title said "Ready" while the loader said "Saving…". | Title follows the loader (`title`). |
| 7 | Today's date, filled by the app, was listed as an example word. | A `date` field holding today is left out (`today`). |
| 9 | Back in the drafts list's Select mode left the page. | `useBack` in `DraftsManager` (`back`). |
| 10 | Words kept after a closed page, picture stayed old. A built app does not write a reopened draft again. | `snapAt` on the record; an older or missing picture is made after the draft is left. Nothing else is written (`picture`). |
| 12 | Swap, then an empty spot opened the photo picker; Swap stayed waiting. | The photo moves there, one Undo step (`swap`). |
| 13 | The wide background photo showed as "9, Sample" beside "8/8". | Tile says "Background" and "Optional", no number (`background`). |

## Review round
- The picture-only job of item 10 kept the whole draft: it is deleted once the picture is settled; an edit gets its own job (`queue`).
- Two tabs: an older picture could replace a newer one. `setSnap` skips it (`setsnap`).
- A single result had no room until its file was read, so the sheet shrank and grew: the shape is set up front (`sheet`).
- Words of two lines left the Size slider half under the header: the panel stops at a whole row (`words`).
- "Put all back" jumped above the moved words' sliders on a short phone (from item 4): fixed (`short`).

## Not changed
- A month ("December 2026") stays listed as an example word: the photos may be from another month.
- 8, empty-spot line only after the download: written down (save-and-first.md A1 and A6: saves at once, notes said on the result).
  Showing it before the save needs a tap or a screen.
- 11, "Got it" at 360x640: it starts partly below the fold of the card, and a swipe brings it whole with nothing over it.

## Left open
- From 900 px high (412x915), a single post with the View row still opens Words with 19 of the first box's 48 px in sight
  (as before; asked to move nothing there). Raising the 899px limit in editor-v2.css fixes it.
- Fail here and on the untouched code alike: `qa/drafts-back.mjs` "add + remove a slide, Back: Home, no dialog";
  `qa/word-fixes.mjs tools 360` ".w-acts .danger in sight" (en); three `qa/word-drag.mjs 360` lines ("photo picked again" on).
- `qa/small-editor.mjs height` for all three widths needs more than 10 minutes: run it per `W`.
- `qa/word-*.mjs` expect the editor: dev server with `VITE_TPL_PAGE=0`.
