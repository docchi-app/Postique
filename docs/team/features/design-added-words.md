# Words for added slides (`added`), and the ink on a ground photo
**`added`** (opt-in, in the design file, next to `samples`): a short list of lines for slides the person adds.
```json
"added": [
  {"text": {"en": "5:20,\nshoes still off", "hinglish": "…", "hindi": "…"}},
  {"text": {…}, "plain": {…}}
]
```
- An added slide repeats a layout. The first word (in part order) of that slide takes the next line; its other words start empty. A layout with no word takes no line.
- List used up: the slide has no words, only its photo. Never a repeat. The person can still type into the empty field.
- A line belongs to the slide's id: taken out and added again, the slide has the same line.
- No `added`: as before, the layout's words again. Live designs stay as they are and must never gain, lose or reorder it.
- `plain`: the line for a post started from the person's own photos. Without it the line is left out of such a post.
- `check.mjs` refuses: an empty list, more than 8, a missing language, a letter the face lacks, more lines than the word holds, a line already in the design, a list no slide can use, a single post.

**How many lines get used.** Added slides take the layouts with a photo in turn, up to 10 slides. Proof A has one such layout with a word, so even at 10 slides only its first line shows ("5:20, shoes still off"); the other two are spare. To show more, give another photo layout a word.

**Proof D:** middle layouts "nobody went home", photos only, "extra chairs came" repeat in that order. At 10 slides five are added and three of them take a line: write 3. Its words have no `lines`, so each line is one row.

**Photos of added slides** are the extra names at the end of `samples`, then `MORE` in compile.ts. Proof A now has four of its own (picnic, sand-feet, friends-two-now, friends-sunset-backs), enough for 10 slides.

**Ink (`inks` grounds only).** Measured on the closing words at 3 slides: ratio 3.4 for dark, 2.96 for light, limit 3, so dark won by a hair though light is far easier to read. The usual ratio favours dark letters on middle tones. `reads` in ground.ts (APCA formula) gives 33 and 57, limit 45. Each ink is still judged on its own hardest tenth; under 45 a glow is added.

**`also`** (opt-in, in an `added` line): the slide's other words, in part order: `{ "text": {…}, "also": [{ "text": {…}, "plain"?: {…} }] }`. Without it they start empty, as before.
First used by proof C (item + price). A line with `plain` needs `plain` on each `also` too. The checks: no more words than the slide has, all three sets, lines and letters that fit.
