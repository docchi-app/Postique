# Birthday designs, ranked by the designer (best first)

`designs.js` holds the drawing code. `sheet.jpg` = all 8, Status and Post. `hard.jpg` = empty age, 1, 12, 50, 22-letter name, long Hindi name, dark blurry and landscape photos.

1. **Superhit** (`bday-film`): hand-painted cinema poster; the name is the title, on a slant, with a billing block. Loud and funny.
2. **Front page** (`bday-news`): a newspaper from a bundle; the headline writes itself from name and age. The funniest to read.
3. **Party table** (`bday-table`): cut-paper cake, presents and bunting in front of the photo, as if the person sits at the table. 1 to 9 = that many candles, 10 and up = number candle.
4. **Star card** (`bday-card`): seventies stripes round the photo, three facts typed by the family.
5. **Every year** (`bday-years`): pencil height marks climb a door frame, slide by slide; the last slide shows every photo.
6. **Come to the party** (`bday-invite`): overprinted balloons, one holds the photo; its string becomes the rule under the headline.
7. **A letter** (`bday-letter`): the photo is a giant postage stamp on airmail paper, with a note underneath.
8. **Big number** (`bday-number`): the age as a sheet of coloured film over the photo. With no age it uses the first letter of the name.

## Weak spots
- Big number: the plainest idea; the number tints the body in a full-length photo.
- A letter: airmail edges are a familiar device; the words the family writes must carry it.
- Party table: a very tight close-up can put the cake or presents over the chin.
- Front page: on Status the last rows of the story run under the app's buttons on purpose (filler). Headline, photo and caption stay clear.
- Come to the party: the balloon crops the corners of a group photo.
- The sample photos are cleaner than most phone photos. Dark ones were made by darkening and blurring; no real family photo was tried.

## For the builder
- `draw(ctx, W, H, { photos, text, accent, lang, slide })`; `accent` is 0 or 1. Call it as a method (`design.draw(...)`): it reads `this.accents`.
- Every year: `slides(n)` = n + 1; `slide` 0 to n - 1 are the photos, `slide` n is the last page.
- Load before drawing: Yatra One, Playfair Display 400/900, Khand 600/700, Martel 400/700/900, Kalam 400, as well as the index.html fonts.
- `cover()` lifts dark photos by itself (reads a 24 px thumbnail, so pictures must be same-origin).
- Fixed words inside the code (headline patterns, "Superhit", "Birthday Special", "Price: one hug") come in English and Hindi; Hindi needs a native read.
- These are stills: no motion is designed.
