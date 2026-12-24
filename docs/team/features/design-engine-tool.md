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
- Every word needs `en` and `hinglish`. Cover and end keys must all differ. Smallest letter 8.67 (26 px saved).

- Hindi in `serif` is drawn in Tiro Devanagari Hindi, in `hand` in Kalam (never slanted by `italic`); `sans` and `mono` use Anek Devanagari. Give a Hindi line about 1.3 × its size.
- `"surface": "linen"` or `"stone"` at the top of the file makes the whole ground cloth or stone in the `paper` colour. Paper darker than 30% has no fibres.
- A word `under` a print: hide only the lowest third of the letters or 15% of one end. Hindi is lifted by itself, so its lower vowel signs show: keep that much room above. Example: `designs/slow-sunday.json`.

- `"thread": { "kind": "cord", "points": [[0, 70], [180, 104], [360, 70]], "width": 6, "col": "#B98B56" }`: one line through all slides (cord, road, ribbon, stitch), over the ground and sheets, under the prints. Points are one slide's worth, x from 0 to 360, last y = first y.
- On a photo: `"hang": true` (cord or ribbon only; top and turn come from the thread, `x` is yours, captions and tape on it go along, at most 17° askew) and `"over": true` (the thread passes in front of it).
- `"light": { "dx": 1, "dy": 3, "soft": 1 }`: where all shadows fall. Without it: straight down, as before. `hindi` words may be left out: the English is shown.
- Examples: `designs/thread-*.json`. `node qa/design-engine/thread.mjs` compares the thread on every slide with the first.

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
- Rules (`faults.ts`): contrast, long Hindi, nothing big, dead slide, no reason to swipe, same slide again, sliver crop, lookalike (live and code carousels by boxes alone), word on a join, cut face, face on a join, word on a face. Too small letters are caught by the validator, which runs first; if it fails, nothing else is measured.
- Face rules run twice: on the design's own samples (the app's finder) and on the faces test photos.
- Lookalike 0.50 to 0.60 is a warning: show it to the AI look.
## Ground, windows, standing photos
- `"ground"` at the top level, one background under all slides, laid out again for the slide count: `{ "kind": "fade", "cols": [2 to 10] }`, `{ "kind": "bands", "bands": [{ "y", "h", "col", "paper"?, "surface"? }] }`, or `{ "kind": "photo", "sample", "fy"?, "dim"?, "shade"?, "else": a fade or bands }`. Not on a single post for `photo`. Words straight on a ground photo need `shade` or `dim` 0.3.
- `"holes"` on a sheet: windows `{ "x", "y", "w", "h", "rot"?, "shape"?: "round" | "arch" | "point" }` from the sheet's corner. `"stand": true` on a `thin` or edgeless `arch` photo: its foot must lie on a band.
- Never add or remove a photo ground in a live design. Join check: `node qa/design-engine/drift.mjs design.json`. Examples: `designs/ground-*.json`.

- `node qa/design-engine/bad.mjs [names]` (about 6 min for all): one bad design per fault in `bad/`, each must be rejected for that fault only. The studio ones are `bad/base.json`, which passes, with one thing broken.

### Studio rules: new designs only (ids not in `live.json`)
A live design, or `--old-rules`, gets these as warnings. `node qa/design-engine/judge.mjs --live` prints what each live design would fail, as a table.
Add `--only d-dabba,w5-torn` for every finding of these ids (older carousels: Caption, Margins, Pace, Slide alone; there only photos count as leaving a slide, ribbons are not seen), `--joins` for faces left on joins over all 24 test photos.
No Hindi words in a design: no Hindi check (D-124). Fields `ground`, `thread`, `hang`, `light` are optional.
| Fault | Limit |
|---|---|
| Small photos | one photo fills 60% of a slide or more |
| Small title | one title (key `title`/`big`, or near the largest size) fills 70% of the slide's width |
| Even photos | largest ≥ 4× smallest in area (2 photos or more) |
| White edges | at most 2 designs of the set have white-edged prints; give the others with `--batch other.json` |
| Left edges | words and straight photos: 0 px apart, or 12 or more |
| Uneven gaps | photos in a row or column: gaps equal within 1 px, at most half the gap round the group |
| Margins | a word set to a side: 22 to 26, or past 60; nothing 1 to 11 px from an edge or join |
| Turns | prints 1 to 4 degrees, neighbours unlike; tape 3 to 12 from its print |
| Join drift | 0 px: thread runs x 0 to 360 with first y = last y; each slide alone = the strip, also with more slides |
| Caption | (size 20 or less, within 40 px of a photo) 8 to 14 px from it, next photo twice as far |
| Split ground | no word half on a card or band |
| Not touching | a `hang` photo on its thread (2.5 px), a standing one on its shelf (0) |
| Pace | largest photo changes 1.5× between neighbouring slides |
| Slide alone | a photo or word on every slide, and something leaves by its right edge (not the end) |
| Lookalike | 4 of 5 alike: photo boxes, ground kind, thread kind, type set, word places. Same boxes on another ground: warning |

`node qa/design-engine/show.mjs --covers a.json b.json … [out folder]` writes `covers.jpg`: the covers at 110 px wide. Look at it: would a stranger stop?
