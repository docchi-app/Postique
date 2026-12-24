# The design page: read before you draw
For the person drawing a carousel in the app's format. A slide is 360 × 450. Sizes are in slide units. The design's own brief wins over this page.

## Which face does which job
| Job | `face` | Font | Size | Line (`lead`) |
|---|---|---|---|---|
| Big title, calm or grand; a name; a short closing line | `poster` | Gloock | 84 to 104; closing line 26 to 40 | 0.88 to 1 |
| Letter lines, a quiet voice | `serif` + `italic` | Instrument Serif italic | 20 to 34 | 1.05 |
| Loud, printed, shouting | `narrow` | Anton | 74 on a strip, 84 to 100 as a title, 34 for others | 1.08 or more |
| Written with a fingertip | `finger` | Nanum Pen, thickened by 7 | 104 to 150, words 24 to 336 wide | 0.8 |
| A note by hand, small | `hand` | Caveat 700 | 22 to 40 | 0.92 |
| Bill, ticket, times | `mono` | Space Mono 400, 700 | items 15, prices 46 to 56 | 1.4 |
| Small print | `sans` 500, 600 | Inter Tight | 11 to 17 | 1.4 |
| Wide title | none yet: feat/design-ink opens it | Unbounded 700 | about 42 | 1.02 |

- `poster`, `narrow`, `finger` have one weight and never slant. Do not set `weight` or `italic` on them.
- Seen on the real words: "Out / all day" in Gloock at 76 is only about 213 wide; it needs **92** to pass 252. "still / raining" fits at about **126**, not 150; "abhi bhi / baarish" at about 115.
- Caveat thickened by 7 closes its a, e and g and joins its l's; that is why `finger` exists. Do not use `finger` small or thin.
- ₹: fine in `poster`, `narrow`, `mono`. In `poster` it touches a 1 after it. `finger` has no ₹, no accents, no long dash, no "…": the check tells you.
- Thickening is not in the format on this branch. Without it `finger` looks like a thin pen: wait for it.

## Words on the slide
- At most **2 faces and 3 sizes** in a post. A price or a stamp word may be the fourth size.
- One title at least 252 wide. Two near-equal sizes never do two different jobs.
- Smallest letter 11. Words 24 from the sides, first baseline 40 or lower, last baseline 424 or higher up.
- Left edges are the same, or at least 12 apart. Nothing stops 1 to 11 from an edge or a join: cross it or stay clear.

## Line breaks by sense
- Break where a voice would pause: "you never / ask, so.", "we left / around seven". Not "you never ask, / so."
- Keep together: a name, a number and its word, a verb and its helper ("ho jaata hai").
- No last line of one short word unless it is the point. No line under 40% of the longest, except in a two-word title.
- Write the break into the words yourself. Break English and Hinglish separately; Hinglish is often longer, so set `min`.
- The words are dry and say one true small thing. No jokes, no wishes, no explaining the photo.

## Colour shares
- Ground and photos 85 to 90%, ink about 8%, accent 3% at most. The accent does **one** job in the whole post, and never stands on a photo.
- Photos with more than 4 strong hues: near-white or near-black ground. Dull yellow phone photos: a cool or dark ground, never cream.
- Words need contrast 4.5 against what is behind them, titles from 24 up 3. Over a photo, check the real spot, not the average.
- One temperature: ink is a very dark tint of the ground's family, never pure black; paper is never pure white.
- No loud solid bands of colour.

## Pace
- One photo at 60% of a slide or more; the largest at least 4 times the smallest. Never the same boxed photo on every slide.
- Loud, quiet, loud: after a full photo comes mostly ground. At least one slide has **no words**, and it is the loudest photo.
- Each join has a reason: a photo, the ground or a line goes on across it. A face stays 12 clear of the join.
- One surprise, in the last third, and only one.
- It must still work with 3 photos: cover, loudest, last.

## The last slide
- It answers the cover, it does not repeat it: the same place, now empty; the glass, now clear; the letter, now open and in colour.
- One thing only: one photo, or no photo. At most 6 words, in a face already used, smaller than the cover.
- No "thank you", no "swipe", no list, no logo.

## Not again
Cartoon props, white-edged prints with tilts and shadows as the layout, small polite titles, a flat middle, the same size everywhere.

## Good to know
A big face is fetched when a design first uses it, then works offline. If it cannot be had, the screen shows a stand-in and saving stops.
Check: `node qa/design-engine/latin.mjs out-folder`. Seen faces: `../research/design-thinking/faces-words.jpg`.
