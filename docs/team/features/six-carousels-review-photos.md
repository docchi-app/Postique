# Six carousels: review of photos, old drafts, empty spots (2 Jan 2027)

Code f49f0d7 against main 0488a83. Production builds side by side, 390x844. **Verdict: PASS for these jobs, with the gaps under "Not run".**

## Must fix
- None found.

## Small
- **"Good for 10 to 20 photos" is not what happens** (All of it; One then many has the same rule). "Start with your photos" offers both only from 18
  (`"from": 18` in the two files). All of it from Home with 12 photos keeps 7 slides; slide 6 is saved with a large blurred repeat of a photo.
  "Good for 18 to 20" would match today's behaviour.
- **Nobody is told about the blurred repeats at saving.** All of it, 12 photos: the preview has no words about empty spots, and the reminder
  after "Save" is only about example words. The blur can be seen in the preview. The editor's own hints were not checked.

## Was there before (main does the same)
- Changing a word and Undo, in a draft begun with 7 photos (Window seat): Undo brings the word back but leaves one extra stored word
  (`b6.stop`) in the draft. Repeated 3 times, once wholly on main. The saved files stay the same.

## Ran, and what came out
1. **"Start with your photos", whole cycle, own word typed first.** No repeat, no lost photo, no page error, none of the old four, back to the first.
   The own word was always in the open draft or in a copy in Drafts (some designs have no place for it; same on main).
   Designs offered, here / main: 1 photo 4/4, 4 photos 16/16, 10 photos 15/15, 18 photos 5/3, 20 photos 3/1 (main: "No other design fits").
   The handoff's "26 designs at 10 photos" is the size of the whole list; 15 of them fit.
2. **Drafts from main, same storage.** Main's code never offers the old four in "Start with your photos", so such a draft cannot come from today's main.
   - Real drafts begun with 7 and 18 photos: same slides, same saved bytes, also after edit + Undo. "Another design" works from there
     (at 18: All of it, then One then many); Undo returns to the first design.
   - Made by hand: the old four from Home with 7 photos, then a `pick` written into the draft so the buttons show. All four: same slides, edit,
     Undo, same saved bytes as main. Photo on photo, Long view, Prints on photos: "Another design" goes to live designs, own words kept, Undo returns.
3. **Bare patches: none seen.** 18 face photos, upright and sideways, faces left / middle / right, added from Home; saved with the face finder on and
   off, and searched by script for flat strips that only the "on" files have. All six, both sets: 4 hits in two designs (One then many
   slide 3; Out all day slides 1, 2, 6). I looked at two (slide 3, slide 2), at small size: no bare strip.
   On main, upright set only: Long view no hit; Till the lights came on, What we ate and In the car 5 hits. I looked at two (In the car
   slide 6, Till the lights slide 7): In the car shows its normal background where a photo moved off the line, no hole. No picture added.
4. **Empty spots.** The old four with 7 photos save the same bytes here and on main, so part-filled posts have not changed. The new copies
   cannot be compared by bytes with the old designs.
5. **`drafts-back.mjs`:** 30 of 30 here, 30 of 30 on main.

## Not run, or weaker than it sounds
- "Another design" from the hand-made Out all day draft: my time limit cut it off.
- Job 3: 5 of the 9 hits were not looked at. One set of photos per shape, so other face places could still leave a patch.
  Live carousels: four of them, upright only. Strips thinner than 25 px or shorter than 175 px are not caught.
- Job 4: 12 photos saved only for All of it, One then many, Long view and Out all day; pictures of One then many and Out all day not looked at.
- A real phone.
