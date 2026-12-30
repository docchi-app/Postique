# Faces in the older photo carousels (spec v1, 30 Dec 2026)

Problem: the first photo carousels (`w5-*`) put prints on top of photos and cut photos narrow without looking where the faces are. The newer
designs (engine, `src/engine/design/`) do look. Goal: the same care for the older ones, with the same layout and feel.
**Nothing goes live without the owner's yes on before and after pictures. Saved drafts must look exactly as they do now.**

## Measured on main (`qa/design-engine/hidden.mjs --step 2`, 26 test photos with faces)
"Cut" = part of the face is covered or cut off. "None" = photos in which no face at all is whole.

| Design | hidden | cut | none | | Design | hidden | cut | none |
|---|---|---|---|---|---|---|---|---|
| Inset | 36 | 31 | 23 | | White room | 18 | 12 | 4 |
| Out all day | 45 | 24 | 28 | | Album | 17 | 12 | 1 |
| Photo on photo | 24 | 19 | 8 | | Magazine | 20 | 10 | 6 |
| Torn | 21 | 15 | 6 | | Contact, Ribbon | 12 | 7 | 1 |
| Long view | 25 | 13 | 12 | | Gutter | 16 | 7 | 3 |

(per cent.) Good engine designs for comparison: Window seat 5 / 3 / 0, Sea line 7 / 4 / 0, Roll 3 10 / 4 / 0.
**Target for every new copy: cut at most 6, none at most 2, and never worse than the old one in any column.**

## Scope
- Batch 1 (builder A): Inset, Photo on photo, Long view, Torn. Shared code in both kits.
- Batch 2 (same code, only if batch 1 meets the target): Magazine, White room, Album, Gutter.
- Not now: Contact, Ribbon (fine), The night before (6 / 1: what is missing is outside the frame, not cut).
- Out all day: its own small job, section 5.
- Out of scope: words, fonts, colours, number of slides or photos, Creator, Hindi, the engine's own rules in `place.ts`.

## 1. The rule
A new copy passes a `near` (type `Near`, `src/engine/design/place.ts`) to `cover()`, as engine designs do. `joinCrop` then uses `solveNear`: it moves
the photo inside its frame, or zooms out to at most the frame's own fill, so that faces are clear of what lies on top, of the joins and of the words.
No faces found, or the person moved the photo (`pan`): exactly today's crop. Old ids pass no `near` and must draw byte for byte as today.

`near` for photo q of slide i, in strip units (x + i * 360):
- `cut: 'rect'`, `wide: n * 360`, `tall: 450`, `lift`: how far the print still has to rise at this moment (strip-b `(1-k)*14`, strip-a `(1-k)*12`, 0 for `still`/`flow`), so the answer does not change while it settles; `zoom`: the spot's own zoom.
- `over`: (a) photos of the same slide listed after q, with border, foot and tilt; (b) photos of the NEXT slide that reach back over the join, or cover what q sends over it (slides paint left to right); (c) photos of the PREVIOUS slide only where the design keeps them on top (`around()` in over.ts); (d) paper with words on it (Torn's title and caption scraps).
- `words`: the box of each word that lies on q, from the words actually typed.
- Ragged edges (Torn): `solveNear` ignores `to` and `inset`. Give the frame and `cut` without what the tear eats, or pass the eaten strips as `over` slabs. The builder picks one and says why.
- A photo that runs on over the join (`to`, `spill`): what ends up under the next slide counts as `over`.

Use the real geometry: strip-a changes boxes at draw time (`clear()`, `flow`, `tight`, `open`), so the neighbour's boxes must come from the same function
that draws them, not from the data. If that needs a small split of `slide()` into "work out boxes" and "paint", old ids must stay byte-equal.
Cost: build `near` once per slide, neighbours, photos and words, and keep it (WeakMap), not on every frame.

## 2. Where moving the photo is not enough
Two spots cannot meet the target by cropping, so the new copy also moves a print. Same number, same tilt, same style:
- **Inset, cover:** the print (44,62, 214x274) covers 60 % of the big photo. Smaller, and off the middle, so a head has room beside or above it, and the title keeps its place. Try three places, measure, keep the best; show me all three.
- **Photo on photo, prints on the cover and slide 2, and the booth strip:** the same if section 1 leaves them over the target.
Do not blur or drop photos. Any other move: ask me first.

## 3. New ids
`w5-inset-b`, `w5-over-b`, `w5-long-view-b`, `w5-torn-b`: one `make(safe)` per file gives the old and the new template, no copied layout code.
On the branch both exist, the new ones behind `RETIRED`/`REPLACED` in the direction the other copies use, so that the lead can switch them with one small commit after the yes.
Every place that names the ids must know the new ones: `ui/templateAbout.ts`, `ui/homeSplit.ts`, `engine/placed.ts`, `engine/examples.ts`, `templates/retired.ts`, `templates/wave5/index.ts` (incl. `DRAFT_COPY`), `notify/seen.ts`, `qa/notify-known-ids.json`, `qa/design-engine/live.json`; grep for each id. An open draft or an old link keeps its id.

## 4. Proof
1. Old ids: `node qa/design-engine/old.mjs` unchanged, plus byte comparison against main of all four old ids with faces, without faces, and with a moved photo.
2. `hidden.mjs` for old and new ids side by side: the target above, at default length and `--long 8`, and at 3 and 4 photos.
3. Photos without faces: the new copy equals the old one byte for byte, except prints moved in section 2.
4. A moved photo stays where the person put it. Dragging and zooming in the editor starts from what is on screen (no jump). Save and reopen: same picture. Preview equals saved file. Film (video): no jump of the photo while a print settles.
5. Reordering, adding and removing a slide in the middle: the crop follows, no error.
6. Speed: Home card and editor open no slower than the old id (median of 5).
7. tsc, build, all53 at 360 and 412, drafts.mjs, same.mjs for the new ids.
8. Pictures for the owner: old above new, same photos, two sets each, whole strip.

## 5. Out all day (study first, no build)
It is an engine design with very tight close crops on purpose. Red spots: 3 (a face cut by the slice standing on it) and 5 (the slice itself; a face lies half behind the join).
Find out why the place finder accepts them (zoom floor, `whole`, blurred repeats, `clearJoins`), and propose the smallest change in the design's own JSON as `d-out-all-day-b`. Report before building.

## 6. Risks to attack
Cache keys that miss a neighbour's change; `near` changing during the film; `solveNear` zooming out so far that a full-page photo no longer fills; boxes moved by long words; three-photo length; a draft made with the old id reopened after the switch; the same photo used twice.
