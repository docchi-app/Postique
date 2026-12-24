# Carousel fixes: handoff 2 (branch feat/carousel-fixes)
Rule (lead): live designs are frozen. A fixed design is a copy under a new id, in `WAITING` (src/templates/designs/index.ts) until the owner says yes; then the old id moves to RETIRED.
Sheet: `fixes-2.jpg`, pairs live / `-b`, on the same photos. `fixes-1.jpg` is the earlier try, before this rule.

## New ids
| id | what it puts right |
|---|---|
| d-one-long-sentence-b | below 6 slides "ours." no longer lies on the photo of the slide before (`thin` on slide 2, so it is pulled back). At 6 slides it looks the same |
| d-two-cities-b | at 3 slides both heads on the end slide are whole (`pulledClear`). At 4 slides: a small gain, only the crop |
| d-new-keys-b | rooms show floor and table, and people whose face is not found stay in: `fy` 0.35 on five room photos; the first cover room stays as live, there it cut a man's head. 0.6 cut the tops of heads in wide rooms; live (0.08) shows heads only at the foot, or loses them |

`pulledClear` (types.ts): a pulled-back neighbour no longer counts as covering this slide. Without it the old path runs unchanged. New designs should set it.

## No new id
- just-one-photo: 18 more height on slide 4 is hardly visible. An upright group photo still shows mainly one face on slide 2: open, needs another layout there.
- hold-my-hand: the lost heads were the old test photos.
- w5-over: end words read well over the backs with the fair photos.
- w5-white-room, w5-magazine: the beach photo with only the tops of heads is the test photo itself (heads sit low in that sample). Magazine still has empty pages 2 and 5.
- window-seat, w3-threelights, w1-festive, w1-beforeafter: the audit's faults are real and are layout or idea, not crops. The w3 and w1 ones are code; a copy was not costed.
- w0-dump: still a removal. Cut heads were not its only weakness: loose prints without a thread, which w5-over does better.
These eight were looked at on plain photos at their default length only.

## Proof
- old.mjs against main: 147 rows, 0 differ.
- `drafts.mjs`: 452 drawings of all live d-* carousels, slides added, removed and turned round, own and plain photos (95 faces): 0 differ from main.
- check, joins, drag, arrange and pages tests, tsc: pass (check run again after the last change to new-keys-b).

## Not checked
judge, bad and saved on the new ids; Hindi words of the copies (unchanged, but not looked at); the app itself (the new ids are in no list).

## Tools
`pairs.mjs` draws designs side by side on photos you name; `drafts.mjs` hashes drafts per tree. Main needs its own worktree with its own `npm ci`.
