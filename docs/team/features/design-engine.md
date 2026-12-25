# Design engine: one engine for carousels and single posts
Status: owner agreed the direction 2026-12-23 (D-103). Architecture study running; nothing is built. Replaces the draft plan in carousels.md C1 to C7 (kinds and rules there still count).

## Goal (owner)
"A robust carousel engine, like the SCRL ones I shared: an engine that can think and come up with better designs." A single post is a one-slide carousel, so there is no separate template engine.

## Decided (owner, 2026-12-23)
1. It thinks in two places. **Studio first:** AI sessions make new designs on our side. **Then in the app:** the phone arranges each person's own photos into the best design, free and offline. No live AI per user, photos never leave the phone.
2. A person starts from a finished design and adjusts it: move and resize words and photos, swap frames, add or remove slides. No blank canvas.
3. The owner approves every batch (about 12 designs on one page: keep, change, drop). Only kept designs go live. The choices feed the taste memory.
4. The study runs now, beside the fixes. Video in posts comes later.

## Parts
| Part | Job |
|---|---|
| Library | Layouts, frames, papers, tape, film, type pairs, as data. Every part can run across slides |
| Composer | Builds a whole carousel from parts: a story from cover to end, big against quiet, joins that pull the swipe |
| Photo reader | Faces, light, colour, upright or wide: picks the design, order and crop |
| Judge | Scores and rejects: cut faces, faces or words on a join, dead space, clashing colour, lookalikes, long Hindi |
| Taste memory | The owner's verdicts with reasons, read before each batch |
Later: monthly trends (features/trend-scout.md) → engine → judge → owner → app.

## Proof before the full build
6 engine-made carousels shown beside our 12 w5-* ones. If they do not reach the level below, fix the engine, do not make more.

## What the owner likes (from 3 SCRL recordings, in words; never copy a design)
- The photo is the design. Paper, frames and words stay small; type is tiny, or one thin handwritten word.
- White-bordered prints, tilted and overlapping, real soft shadows; a print over a full-page photo of the same day, blurred or darker.
- Photo-booth strips, contact sheets of 12 small photos with wide margins, black-and-white mixed with one colour photo.
- Quiet pages: one small photo on grey-white paper with loose letters around it. Then a full-page landscape with three tiny words.
- The next photo peeks in at the slide's edge.
- Grids with thin white lines and uneven cells; a cut-out person over prints (needs background removal: later).
- One season object at most (ribbon, snowflake, pine), real-looking, never cartoon.
- Rejected before: cartoon props, loud solid colour bands, joke lines, the same boxed photo on every slide.
Counts seen there: 8 to 24 photos over 5 to 15 slides.

## Rules
**Few words (D-127).** Start with no words, then add only what the photos can't say. Most slides carry none; a whole design may have none. A title is one small line, never a block that takes the photo's room.
Samples show people, never animals. Hindi and long words fit. Everyday phone photos must still look good. A colour change alone is never a new design. Runs in Canvas 2D on the phone; no new paid service. Template quality process in START.md.
