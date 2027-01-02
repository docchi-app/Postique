# Birthday carousels drawn with the design engine (pictures only, nothing live)
Designs: `qa/design-engine/designs/d-*.json`. Pictures: `docs/team/mockups/birthday-engine/` (one 2x strip each, `covers.jpg`).
Redraw: `node qa/design-engine/show.mjs <file>`. Every word is typed by the person. "Laddoo" is the example name. No Hindi check (D-124).
Best first.

## 1. d-candles, Candles (5 slides)
Photos stand as narrow strips with a small wick on one amber line; one large photo; a last strip with "make a wish".
Judge: fails only "cut face" on the group test photos in narrow strips (slides 1, 4). Broken on purpose: tall strips are the idea and suit one person each.
Lookalike warning 0.54 (d-sold-by-noon).
Weak: group photos lose people. The candle reading rests on the wicks and is faint at cover size.

## 2. d-guess-who, Guess who (5 slides; new idea, replaces the open slot)
Blue paper, round and arched windows as clues, a window half in at the edge pulls the swipe, last slide fills: "it's Laddoo".
Judge: passes. Lookalike warning 0.54 (d-till-the-lights).
Weak: cover and last photo must be the same person, which the person has to know to choose. A clear face on the cover makes the guess easy.

## 3. d-before-the-cake, Before the cake (6 slides)
Ground fades cream to red. Straight, spaced photos, then the lit cake, then tilted piled prints, then one hug: "after the cake".
Judge: passes. Lookalike warning 0.50 (d-one-long-sentence-c).
Weak: the joke is only as good as the photos; the sample set mixes different people, so it reads as stock.

## 4. d-every-year, Every year (8 slides)
A height chart on a doorframe: each year's photo taller, pencil mark and number, the last fills the page.
Judge: fails only "wordy" (words on 7 of 8). Broken on purpose: one number a year is the content.
Weak: no child faces in the samples, so it shows backs. Added slides past 8 restart the sizes; with slides removed it still rises but jumps to full at the end.

## Missing sample photos (none downloaded)
A child's face at several ages; one person at several ages; a children's party; an adults' party; cake cutting and blowing out; a messy face with cake.
Non-Indian, per the brief. The group selfies and walking-away photos stand in.

## Before any goes live
Check added and removed slides on a phone, the editor with the word fields empty (the age line), and real Indian family photos in the narrow strips.
