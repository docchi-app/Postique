# Carousel audit (design-thinking.md Part A)
Drawn from main 3e542d99.

## A1 What a person can reach (from code: `SPLIT` in src/ui/homeSplit.ts, templates with `format` carousel)
- 40 carousels: 14 `d-*`, 12 `w5-*`, 14 older (w3-wrapped12, w3-threelights, w0-dump, w0-tips, w0-wrapped, w1-trip, w1-besties, w1-birthday, w1-scrapbook, w1-beforeafter, w1-festive, dumpgrid, monthrecap, catalogue). The w1 scrapbook, before/after and festive cards open on 1 slide; their 3-slide look is judged here.
- The app has no search. Trending only puts a chip on cards already on Home. "Start from photos" picks from DESIGNS with `about: any` (src/engine/design/rank.ts `forAny`).
- Not carousels, not judged: 7 single posts in designs/ (right-here, look-again, round-again, round-again-b, this-and-this, open-book, both-kept), Profile puzzle, stories, Reels.
- Not reachable, not judged: old carousels with `hidden: true` (shoreline, scrapbook, editorial, gridrun, frames, panorama, cutouts, filmroll, journal); `cr-*` Creator posts (`creatorR1` is off by default, 7 taps).

## A2 How it was drawn
`mkdir -p /tmp/audit/strips /tmp/audit/big; node docs/team/research/carousel-audit/draw.mjs id,id` then `python3 sheet.py out.jpg id id id` (35 s for all 40 in 4 jobs). Rows: own samples, Hindi, plain phone photos (same recipe as show.mjs, real face finder); right: plain with the nearest count to 3, 4 and 6 photos.
- Smallest photo count is often above 3: the count drawn is in the strip's name (`p5` = 5 photos).
- The 14 older ones have no Hindi words of their own (only `w0-dump`, `w0-tips` and the w5/d ones do): there the Hindi row is made-up test lines, as if the person typed Hindi.

## Judge (script, d-* only; not a verdict)
Lookalike under 0.50: window-seat ~ one-long-sentence 0.36, two-cities ~ six-yards 0.44, new-keys ~ sea-line 0.46, hold-my-hand ~ six-yards 0.47, her-hands ~ one-long-sentence 0.47. Cut faces on the faces set: december-kept, didi-ki-shaadi, sea-line. Face on a join: two-days-udaipur, december-kept. Weak word contrast: six-yards 2.91.

## A3 Verdicts, best first: 16 keep, 12 fix, 12 remove
Hindi is paused (D-124): it was drawn before that was known, and no verdict counts it.

| # | id | Verdict | Why |
|---|---|---|---|
| 1 | d-sea-line | keep | owner kept it; plain photos hold. One horizon through every slide. |
| 2 | d-didi-ki-shaadi | keep | owner kept it; plain photos hold. |
| 3 | d-two-days-udaipur | keep | owner kept it; plain photos hold. |
| 4 | d-her-hands | keep | owner kept it; plain photos hold. |
| 5 | d-december-kept | keep | owner kept it; plain photos hold. |
| 6 | d-six-yards | keep | owner kept it; plain photos hold. |
| 7 | d-since-1987 | keep | one sign-painter word spelled over the slides in a gold border; plain photos hold. |
| 8 | d-dabba | keep | round tins, one crosses two joins, days as rhythm; plain, 3 and 4 photos hold. |
| 9 | w5-torn | keep | torn edge is the join; plain and 5/6 photos hold. |
| 10 | w5-album | keep | taped prints, strip, corners; photos cross joins; plain holds. Small words tiny. |
| 11 | w5-ribbon | keep | one ribbon through every join, prints hang loosely. |
| 12 | w5-inset | keep | colour prints over one dark black-and-white run, a print over every join. |
| 13 | w5-long-view | keep | big edge-to-edge photos, small words, works from 4 photos. |
| 14 | w3-wrapped12 | keep | calendar plates, panorama over a join, strong type. |
| 15 | w5-gutter | keep | clean uneven white-line grid, photos big. |
| 16 | w5-contact | keep | black, thin white frames, crop marks; reads as film. |
| 17 | d-just-one-photo | fix | strong idea (film strip of tries), but plain group photos are cropped to one face, neighbours cut in half (slides 1, 2, 4). |
| 18 | d-one-long-sentence | fix | big words pull you on; plain crops cut the woman out or at the face (slides 1, 2); "ours." lands on the photo at 6 photos. |
| 19 | d-new-keys | fix | floor plan idea is fresh; plain rooms show mostly ceiling (slides 2, 4). |
| 20 | d-two-cities | fix | split screen, two homes, good; plain end slide cuts the man's head, 3-slide version worse; needs 5 photos or more. |
| 21 | d-hold-my-hand | fix | growing-up idea is lovely; plain photos lose the heads on slide 3 and the end. |
| 22 | d-window-seat | fix | the windows on cover and end are in the sample photos, not the design; with own photos cover and end are just a dull picture, words on it. |
| 23 | w5-over | fix | end words lie across the women's backs; cover title on legs; idea good (prints over big photos). |
| 24 | w5-white-room | fix | plain beach photo shows only tops of heads (slide 3); very small middle prints, no link over joins but the pace is good. |
| 25 | w5-magazine | fix | slide 4 words lie on the women, unreadable with plain photos; slide 2 and 5 half empty; nothing crosses to next slide. |
| 26 | w3-threelights | fix | three colours, three lights is clear, but the same boxed photo three times and tiny captions; nothing crosses a join. |
| 27 | w1-festive | fix | arches fit, glow links slides; last slide is a tiny photo and a big blank. Other occasions drawn, not looked at. |
| 28 | w1-beforeafter | fix | the only before/after; same box three times; sample pairs are not the same thing (cup / window, alley / arches). |
| 29 | w5-tone | REMOVE | rounded tiles on a loud maroon band, a collage-app grid; same idea as White lines, weaker. |
| 30 | w5-by-hand | REMOVE | same loose prints and handwriting as Album, weaker; cover title lies on the women, slide 5-6 nearly empty. |
| 31 | w0-tips | REMOVE | loud teal, same yellow note on every slide, no photo. It is the only tips carousel (gap). |
| 32 | w1-birthday | REMOVE | pink number, boxed prints, solid red end, nothing links; plain cake loses its body. It is the only birthday carousel (gap). |
| 33 | w1-trip | REMOVE | same boxed photo on three slides, solid teal end; Udaipur and Window seat do trips better. |
| 34 | w1-scrapbook | REMOVE | Album again with drawn heart and stars; its 1-slide look not judged. |
| 35 | w0-dump | REMOVE | drawn stars and 10/10 badge, solid green end; plain beach photo shows only hair. Album does it better. |
| 36 | w0-wrapped | REMOVE | loud pink and purple, nothing links; wrapped12 is the better year post. |
| 37 | dumpgrid | REMOVE | White lines does this better; caption on the hands cannot be read. |
| 38 | monthrecap | REMOVE | lime dots on black, boxed photos, nothing crosses; December and wrapped12 are better. |
| 39 | catalogue | REMOVE | solid bright blue, tea glass priced ₹1,299 as a bottle, empty white pill on the end. Only product carousel (gap). |
| 40 | w1-besties | REMOVE | solid purple, cartoon stars and hearts, last slide has no photo. |

Pictures: `carousel-audit/keep.jpg`, `carousel-audit/fix-remove.jpg` (own samples on top, plain phone photos below).

## A4 What each remove costs
For all: take the row out of `SPLIT` in src/ui/homeSplit.ts. That also drops it from the new-template notices (src/notify/seen.ts reads `SPLIT`) and from the Trending chip. Leave it in `TEMPLATES` (src/templates/index.ts): saved drafts are opened through that list (src/drafts/codec.ts). `NOTIF_NAME` may stay. `homeNameOf` then falls back to the template's own name, so a saved draft can show a different name than before. src/drafts/store.ts reads `SPLIT` only for that name. w0-dump and w1-trip are also offered by the Creator intake (src/creator/Intake.tsx lines 44 and 46): swap both rows, or people still get them. Leave worker/ids.json alone so old counts still work.

Other files that name the id:
- w5-tone: ui/homeSplit.ts templates/wave5/tone.ts
- w5-by-hand: ui/homeSplit.ts templates/wave5/byhand.ts
- w0-tips: ui/homeSplit.ts engine/placed.ts templates/guides.ts templates/wave0/tips.ts qa/wave0-taps.mjs qa/seq-cycles.mjs qa/wave0-slices.mjs qa/video.mjs qa/wave0.mjs
- w1-birthday: ui/homeSplit.ts templates/wave1/birthday.ts qa/wave1-taps.mjs qa/wave1.mjs qa/swp-review-swap.mjs qa/drafts-shots.mjs qa/swp-late.mjs qa/audit-ui.mjs qa/notify-ui.mjs qa/wave1-hifi.mjs
- w1-trip: ui/homeSplit.ts engine/enter.ts templates/wave1/trip.ts creator/Intake.tsx qa/home-tabs.mjs qa/wave1.mjs qa/swp-review-swap.mjs qa/trending.mjs qa/drafts-shots.mjs qa/video.mjs qa/swp-late.mjs qa/audit-ui.mjs qa/notify-ui.mjs qa/drafts.mjs qa/wave1-hifi.mjs
- w1-scrapbook: ui/homeSplit.ts templates/wave1/scrapbook.ts qa/wave1-taps.mjs qa/wave1.mjs qa/drafts-shots.mjs qa/video.mjs qa/audit-ui.mjs qa/wave1-hifi.mjs
- w0-dump: ui/homeSplit.ts notify/testHook.ts engine/placed.ts templates/guides.ts templates/wave0/dump.ts creator/Intake.tsx qa/wave0-taps.mjs qa/seq-cycles.mjs qa/home-tabs.mjs qa/place-b9.ts qa/overlay-touch.mjs qa/datecopy.mjs qa/wave0-slices.mjs qa/trending.mjs qa/creator-b0.mjs qa/drafts-shots.mjs qa/video.mjs qa/drafts-export.mjs qa/vrung.mjs qa/scroll-lock.mjs qa/back.mjs qa/audit-ui.mjs qa/drafts.mjs qa/wave0.mjs worke
- w0-wrapped: ui/homeSplit.ts engine/enter.ts templates/guides.ts templates/wave0/wrapped.ts qa/wave0-taps.mjs qa/datecopy.mjs qa/wave0-slices.mjs qa/trending.mjs qa/drafts-shots.mjs qa/video.mjs qa/audit-ui.mjs qa/wave0.mjs
- dumpgrid: ui/homeSplit.ts templates/dumpgrid.ts templates/index.ts qa/filter.ts qa/notify-ui.mjs qa/wave0.mjs
- monthrecap: ui/homeSplit.ts templates/index.ts templates/monthrecap.ts qa/datecopy.mjs qa/drafts-shots.mjs qa/audit-ui.mjs qa/wave0.mjs
- catalogue: ui/homeSplit.ts templates/index.ts templates/catalogue.ts qa/home-tabs.mjs qa/video.mjs qa/filter.ts qa/notify-ui.mjs qa/smooth.mjs qa/wave0.mjs
- w1-besties: ui/homeSplit.ts templates/wave1/besties.ts qa/wave1-taps.mjs qa/wave1.mjs qa/drafts-shots.mjs qa/audit-ui.mjs qa/wave1-hifi.mjs

Gaps the removes leave: the only birthday, tips and product carousels go (w1-birthday, w0-tips, catalogue). Hide these three after a better one exists, or accept the gap. With `creatorR1` off, Creator Home falls from 15 cards to 12 (w0-tips, catalogue and w0-wrapped are on it).
For "fix" on a `d-*`: photo spots and word keys are frozen, so only crops (`fy`, `zoom`), colours and small moves can change under the same id.

## Not checked
- Hindi and the small photo counts of didi-ki-shaadi, two-days-udaipur, december-kept, sea-line; small counts of her-hands, six-yards, hold-my-hand, since-1987; Hindi of threelights. Drawn, not looked at.
- Festive: only the default occasion looked at. Before/after: only one layout. 1-slide looks of scrapbook, before/after and festive.
- Looked at about 100 to 120 px a slide: small faults inside a slide can be missed. "3, 4 and 6 photos" is the nearest count the slides allow, not fewer photos than spots.
- No real phone, no app editor, no Hindi native read. The older ones were given test Hindi, not real copy.
