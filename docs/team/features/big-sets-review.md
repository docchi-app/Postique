# Big sets round 5: Review DA (30 Dec 2026, branch at a30e535)
**Verdict: not ready to switch on.** The app's own choice of slides drops many photos.

## Faults by weight
1. **MUST. 17 photos often lose photos.** The app's chooser (`rankOne`), 17 test photos, 9 face turns: All of it showed all in 1, left out 2 in 4 and **8 in 4** (4 slides). One then many left out 3 in 8 of 9. `pickPages` puts faces before photos left out. 18 to 20 used all 8 slides (2 turns each).
2. **MUST. The person may not be told.** `line.ts` tests "moved" before "did not fit": "1 photo moved…" showed with 8 left out. True for live designs too.
3. **SHOULD. Heads.** All of it, faces under 85 % seen, of 42 per spot: 138x288 (slide 7) 9 and 9, 138x264 (slide 4) 9, 168x264 (slide 2) 8 and 7. 348x174 trims foreheads and chins. One then many: 126x196 (slide 2) 7, 348x450 (slide 3) 6.

## Layout changes (tried: check.mjs ok, no photo moves, room 12)
All of it (all spots: 71 bad faces to 59):
- Slides 1-4: top row 204 high, bottom y 216, h 234 (was 174/264).
- Slide 4 bottom: 168 at x 60, 168 at x 240 (was 138/198). That spot 9 to 4.
- Slide 7: 162 at x 60, 174 at x 234, bottom photo 348 wide; end photo x 60, w 300. Only 9 to 8 each.

One then many (fuller; 41 to 38):
- Slide 2: 162x196, 162x156 at x 246, lower photo 276 wide. First spot 7 to 3.
- Slide 4: top photo 276 wide.
- Slide 6: rows y 12/162/306, h 138/132/132, top photo 276 wide.

Words read well; "and home again" is small.

## Counts (likeliest slides; out = left out, rep = shown again)
| | 5 | 8 | 10 | 11 | 12 | 15 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|
| All of it | rep 1 | rep 1 | out 1 | out 2 | rep 3 | 0 | rep 1 | 0 | out 1 | out 2 |
| One then many | rep 2 | 0 | rep 2 | rep 1 | 0 | rep 3 | rep 1 | 0 | out 1 | out 2 |

The real choice can be worse (All of it, 12 photos: 6 out). Repeats turn blurred, at 15 a whole slide of One then many. No page set overlaps. Offer both from 17, after fault 1. No field sets a smallest count (it follows from spots and `needs`): engine change.

## Outside WAITING
Nothing differs: `vite build` of main and branch is byte for byte the same; no change in worker, ui or public.

## Missing to switch on (tried in a scratch copy)
- `live.json` (check.mjs --add); `worker/ids.json`, `first-seen.json`.
- `arrange.test`: 11 of 25 fail (some perhaps from their place in LIVE): counts, and a rule that `any` designs with words are single posts.
- For Home: row and name in `homeSplit.ts`, `templateAbout.ts`, row in `template-page.md`, known notify ids. Hindi name is English.

## QA parts
- `big-sets.mjs sets/picture` show the likeliest slides in picked order, not the app's choice: they miss fault 1.
- `hidden.mjs --step 2` gives each spot only half the 42 photos (even count). Use step 1. A trimmed forehead or chin counts as whole.
- `gaps` checks the full set only.

## Not checked
Real phone, editor, template page, speed, judge.mjs, Hindi words; faces came from the stored list, not the live finder.
