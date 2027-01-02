# Candles rework (pictures only, nothing live). Branch design/birthday-candles
KEPT. Idea: tall photos are candles on a dark table. Swiping lights 1, 2, 3; then lights out (smoke, "make a wish"); then the lights come on.
File `qa/design-engine/designs/d-candles.json` (5 slides, about "family", 8 photos). Pictures `docs/team/mockups/birthday-candles/` (strip, plain strip, cover at 110).
check.mjs passes; longer name and age fit. judge.mjs fails two rules, both kept on purpose:
- Pace: candles stay one size so that the light is the only thing that changes.
- Cut face (group test photos, slides 1-3): a candle is a one-person spot; 100% of a face can fall outside it.
Lookalike warning 0.52 with d-her-hands-b.
Weak spots:
- A person who adds group or wide photos to candle spots loses people. This is the biggest risk.
- The flame and glow are about 90 KB of drawn lines and sheets (largest live design is 17 KB); speed on a phone is not tested. A real flame/glow part in the engine would fix it.
- Slide 4 has a 14-unit slice of the last photo at its right edge (the light coming on); alone it can look like a stray bar.
- Added slides repeat slides 2 and 3 AFTER the lights-out slide, so candles are lit again after the wish. Wrong order.
- A wide couple photo on the last slide can lose one person (see the plain strip).
- Slide 3's third sample is a cake seen in a narrow slice, which is weak.
Missing sample photos (none downloaded): three or more single standing people from one party; a cake being blown out with a face; a room lit only by candles.
