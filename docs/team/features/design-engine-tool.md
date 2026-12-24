# Design tool: write a design, see it
`node qa/design-engine/show.mjs my-design.json [out folder]` (about 3 s; run `npm ci` once first). Copy a file in `qa/design-engine/designs/` to start.
It writes `<name>.jpg` (all slides as one strip), `<name>-hindi.jpg`, and `<name>-plain.jpg` (samples dulled and cropped 3:4 and 4:3 like phone photos, with the app's face finder run on them), and prints a note for words that shrink a lot, are cut or are missing.
`node qa/design-engine/check.mjs my-design.json` (no file: all in `designs/` and the app's own in `src/templates/designs/`) says which slide and part is wrong and what to do; run it first.
Extra: `--big` (2x), `--bodies 8` (more or fewer middle slides), `--one` (the same photo everywhere), `--no-finder` (plain photos where the finder has not answered), `--found` (what it sees in them), `--alone` (slide drawn alone = strip?), `--old w5-album` (an old carousel and its pixel hash).
- A slide is 360 × 450. `x` may be below 0 or run past 360: the part then crosses into the next slide. `rot` is in radians.
- 1 slide = single post. Otherwise 3 to 10: the first is the cover, the last the end, the person can add and remove the middle ones.
- Colours: any CSS colour, or `ink`, `paper`, `accent`. Paint order over the whole post: sheets and `full` photos, then prints, tape and lines, then words. `z` only reorders inside one of those layers.
- `"keepTop": true` at the top of the file, in every new design: a person's photo with no known face shows its top, so heads stay in. A spot's own `fy` wins. Not in the six designs from December (frozen).
- `samples`: one per photo spot in reading order (shortcuts count each cell, `same` spots take none). Extra ones go to added slides. People, never animals.
- A photo shows big and sharp once. Again at 20% of a slide or more, it is drawn blurred (full, thin) or sharp in black and white (print, instant, booth, strip); smaller, it may repeat.
- Every word needs `en`, `hinglish` and `hindi`. Cover and end keys must all differ. Smallest letter 8.67 (26 px saved).

- Hindi in `serif` is drawn in Tiro Devanagari Hindi, in `hand` in Kalam (never slanted by `italic`); `sans` and `mono` use Anek Devanagari. Give a Hindi line about 1.3 × its size.
- `"surface": "linen"` or `"stone"` at the top of the file makes the whole ground cloth or stone in the `paper` colour. Paper darker than 30% has no fibres.
- A word `under` a print: hide only the lowest third of the letters or 15% of one end. Hindi is lifted by itself, so its lower vowel signs show: keep that much room above. Example: `designs/slow-sunday.json`.

| Part | Fields (? = optional) |
|---|---|
| photo | x y w h rot? · frame: full, thin, print, instant, booth, circle, arch · edge? (circle, arch: white paper edge and shadow) · top? (arch: round, the default, or point) · a circle needs w = h, an arch h of at least 0.75 w · bw? · dim? 0–1 · shade? foot, top (for light words) · blur? · same? (number of another photo on this slide, from 0) · zoom? · fy? (0 = keep the top of a tall photo, for heads) · torn? (thin only: torn edges, letters of `trbl`) · z? |
| sheet | x y w h rot? · col · paper? (fibres) · over? (among the prints) · shadow? · torn? (`trbl`) · surface? linen, stone · z? |
| tape | x y w h rot? · col? · z? |
| line | x1 y1 x2 y2 · width · col · z? |
| word | key · label? [en, hi] · text · x y (anchor, first baseline) · up? (y is the last baseline) · w (room) · size · hindi? (0.5–1: Hindi drawn smaller, when its lines run into a photo below) · min? · lines? · face: hand, serif, sans, mono · weight? italic? lead? align? rot? col? · loose? [[dx, dy], …] (letters set loose, one line) · track? (wide spacing, × size; Hindi between words) · vertical? (stacked letters, `w` = column height) · under? z? (among the prints: later parts lie over it) |
| contact | x y w h rot? · cols rows gap · bw? · colour? (cells left in colour, from 0) · sheet? (its own white paper) |
| strip | x y w h rot? · n · dir: down, across · bw? (a photo-booth strip on white paper) |
| grid | x y w h rot? · cols rows (shares, such as [3, 2]) · gap |

## Going live
1. Put the file in `src/templates/designs/`, import it in `index.ts` there and add it to `LIVE`.
2. `node qa/design-engine/check.mjs --add` writes its photo spots and word keys to `qa/design-engine/live.json`. Commit that file too.
3. From then on its slides, photo spots (number and order) and word keys are frozen, because people's drafts are stored by them. `check.mjs` fails when one changes: give the changed design a new id and keep the old one. Colours, fonts, example words and small moves may change.
- The app leaves out a design it cannot build and keeps the rest; `check.mjs` fails for it. Run it before every merge.
- `node qa/design-engine/saved.mjs` checks that every part is in the saved picture, and what saving costs (`--quick` for less).

## How to run the judge
`node qa/design-engine/judge.mjs my-design.json` (about 5 to 10 s). Exit 1 and a line per fault: which rule, slide, the number it got and the limit. It never says a design is good.
- `--faces-warn`: face faults on the faces test photos are printed as warnings, not counted (for the six while face placing is being fixed).
- `--against other.json` (repeatable): also compare for lookalikes with this batch and dropped designs. All carousel templates and `designs/` are always compared; a design is never compared with its own id.
- Rules (`faults.ts`): contrast, long Hindi, nothing big, dead slide, no reason to swipe, same slide again, sliver crop, lookalike, word on a join, cut face, face on a join, word on a face. Too small letters are caught by the validator, which runs first; if it fails, nothing else is measured.
- Face rules run twice: on the design's own samples (the app's finder) and on the faces test photos.
- Lookalike 0.50 to 0.60 is a warning: show it to the AI look.
- `node qa/design-engine/bad.mjs` (about 80 s): one bad design per fault in `bad/`, each must be rejected for that fault only.

## Ground, windows, standing photos
- `"ground"` at the top level, one background under all slides, laid out again for the slide count: `{ "kind": "fade", "cols": [2 to 10] }`, `{ "kind": "bands", "bands": [{ "y", "h", "col", "paper"?, "surface"? }] }`, or `{ "kind": "photo", "sample", "fy"?, "dim"?, "shade"?, "else": a fade or bands }`. Not on a single post for `photo`. Words straight on a ground photo need `shade` or `dim` 0.3.
- `"holes"` on a sheet: windows `{ "x", "y", "w", "h", "rot"?, "shape"?: "round" | "arch" | "point" }` from the sheet's corner. `"stand": true` on a `thin` or edgeless `arch` photo: its foot must lie on a band.
- Never add or remove a photo ground in a live design. Join check: `node qa/design-engine/drift.mjs design.json`. Examples: `designs/ground-*.json`.
