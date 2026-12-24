# Carousel audit (design-thinking.md Part A) · IN PROGRESS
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

## Eye notes (as looked at)
- album KEEP: taped prints, strip, corners; photos cross joins; plain holds. Small words tiny.
- torn KEEP: torn edge is the join; plain and 5/6 photos hold.
- tone REMOVE?: rounded tiles on a loud maroon band, a collage-app grid; same idea as White lines, weaker.
- ribbon KEEP: one ribbon through every join, prints hang loosely.
- magazine FIX: slide 4 words lie on the women, unreadable in Hindi and plain; slide 2 and 5 half empty; nothing crosses to next slide.
- gutter KEEP: clean uneven white-line grid, photos big.
- over FIX: end words lie across the women's backs; cover title on legs; idea good (prints over big photos).
- contact KEEP: black, thin white frames, crop marks; reads as film.
- white-room FIX: plain beach photo shows only tops of heads (slide 3); very small middle prints, no link over joins but the pace is good.
- long-view KEEP: big edge-to-edge photos, small words, works from 4 photos.
- by-hand REMOVE: same loose prints and handwriting as Album, weaker; cover title lies on the women, slide 5-6 nearly empty.
- inset KEEP: colour prints over one dark black-and-white run, a print over every join.
- wrapped12 KEEP: calendar plates, panorama over a join, strong type.
- trip REMOVE: same boxed photo on three slides, solid teal end; Udaipur and Window seat do trips better.
- besties REMOVE: solid purple, cartoon stars and hearts, last slide has no photo.
- w0-dump REMOVE: drawn stars and 10/10 badge, solid green end; Hindi note loses its top; plain beach photo shows only hair. Album does it better.
- w0-tips REMOVE?: loud teal, same yellow note on every slide, no photo. It is the only tips carousel (gap).
- w0-wrapped REMOVE: loud pink and purple, nothing links; wrapped12 is the better year post.
- dabba KEEP: round tins, one crosses two joins, days as rhythm; plain, Hindi, 3 and 4 photos hold.
- just-one-photo FIX: strong idea (film strip of tries), but plain group photos are cropped to one face, neighbours cut in half (slides 1, 2, 4).
- new-keys FIX: floor plan idea is fresh; plain rooms show mostly ceiling (slides 2, 4).
- two-cities FIX: split screen, two homes, good; plain end slide cuts the man's head, 3-slide version worse; needs 5 photos or more.
- window-seat FIX: the windows on cover and end are in the sample photos, not the design; with own photos cover and end are just a dull picture, words on it.
- one-long-sentence FIX: big words pull you on; plain crops cut the woman out or at the face (slides 1, 2); "ours." lands on the photo at 6 photos.
- birthday REMOVE: pink number, boxed prints, solid red end, nothing links; plain cake loses its body. It is the only birthday carousel (gap).
- scrapbook (3 slides) REMOVE: Album again with drawn heart and stars; its 1-slide look not judged.
- beforeafter FIX: the only before/after; same box three times; sample pairs are not the same thing (cup / window, alley / arches).
- festive FIX: arches fit, glow links slides; last slide is a tiny photo and a big blank. Other occasions drawn, not looked at.
- dumpgrid REMOVE: White lines does this better; caption on the hands cannot be read.
- monthrecap REMOVE: lime dots on black, boxed photos, nothing crosses; December and wrapped12 are better.
- catalogue REMOVE: solid bright blue, tea glass priced ₹1,299 as a bottle, empty white pill on the end. Only product carousel (gap).
