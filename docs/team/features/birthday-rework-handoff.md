# Birthday rework (pictures only, nothing live). Branch design/birthday-rework
Done: Guess who, Before the cake. NOT started: Candles (builder hit its context stop).
Pictures: `docs/team/mockups/birthday-rework/`. Redraw: `node qa/design-engine/show.mjs qa/design-engine/designs/<id>.json`.
Best first. Both: about "family", check.mjs passes, longer words fit, example name "Laddoo".

## 1. d-guess-who (4 slides)
Idea: a window with yellow paper shutters; one pane open, then two, then three, then the whole person and the answer.
Built from: a photo the size of the window, sheets `over` it. Added slides repeat slides 2 and 3 and stay sound.
Judge fails (box rules do not see shutters): Lookalike 0.40 w5-magazine and 4 of 5 d-her-hands-b; Even photos; Pace 2-3, 3-4; Cut face 15% on a group test photo in the cover pane.
Weak: each slide is its own photo, not one photo (a repeated photo is drawn blurred when big, and only reaches one slide).
Which part of a person's photo a pane shows cannot be chosen: on a plain phone crop a face can show early. Slide 3 shows the sample face.

## 2. d-before-the-cake (5 slides)
Idea: cream and straight before; one full-slide lit cake; crimson, tilted, overlapping after. Same couple and woman calm, then loud.
Judge fails: Lookalike 0.38 w5-magazine (box rule); Slide alone on slide 2 and Pace 4-5 (hard cut into the cake is the turn).
Weak: added slides repeat calm, cake, loud in turn, which breaks the two halves. The plain-photo strip loses the candles (the test crop cuts the tall sample).
Cover is quiet at 110 px. Slides 2 to 3 join carries nothing, on purpose.

## 3. d-candles: unchanged, still the old version
To do (brief): candle reads at 110 px from shape and light alone, strips wide enough for one standing person, no strip across the 1/2 join,
no groups in narrow strips, bigger cover strip, photos from one day, one lights-out slide; replace the idea if it still does not read.
Then: add its strips (2x, max 2600 px) to the mockups folder and redraw covers.jpg with `show.mjs --covers`.
Useful: holes in sheets are "not open to designs yet"; `same` repeats reach one slide only and break when slides are added; zoom is 1 to 4.

## Missing sample photos (none downloaded)
One person at several moments with face-free details (hands, back of head); a child; one party's before and after; cake being cut and blown out with faces.
