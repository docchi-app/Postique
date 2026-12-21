# R1 fix-3: layout options per photos-per-frame (samples, for owner approval)

Sheets (real doc engine: `compileDoc` + `renderFrame`, cr-newin docs, sample photos, 300 px tiles, "today" = current layout):
- `docs/design/r1f3-layouts-feed45.png` (Post 4:5), `docs/design/r1f3-layouts-status916.png` (Status 9:16)
- Extra: `r1f3-frames-feed45.png`, `r1f3-frames-status916.png` = recommended layout x 8 frames (print, deckle, cameo, scallop, stack, tag, roundel, garland).
- Regenerate: `node qa/design-layouts.mjs` (slot rects live in `qa/design-layouts-defs.ts`).

## Options (id, name) and the recommended default (**bold**)
| Per frame | Options | Both aspects? |
|---|---|---|
| 1 | **`hero` Hero** (today) · `full` Full bleed (shade, name over photo) · `side` Side caption (tall photo, name beside) | yes |
| 2 | **`sbs` Side by side** (456 x 780 feed / 840 status, name+price under) · `rows` Stacked (540 wide photo, words right) · `bigsmall` Big + small (hero name top right, small bottom right) | yes |
| 3 | **`hero2` Hero + 2** (feed default) · **`rows` Rows** (status default) · `zigzag` Zigzag rows · `stagger` Stagger (3 offset columns) | yes |
| 4 | **`grid` 2x2 grid** · `herostrip` Hero + 3 strip · `offset` Offset grid · `zigzag` Zigzag (status only, rows too small on 4:5) | zigzag status only |

Why these defaults: no slot thinner than ~0.58 (old 3-up "tubelight" was 0.37); words always sit beside/under the photo, never overlap it (except Full bleed, by design); header and foot/CTA stay clear.

## Mapping to the doc engine
Add `layout?: string` (a layout id) to the `items` layer, and a `perPage.layouts?: Record<n, string[]>` / default id in `ItemsSpec`; the user's pick is a draft field (`layout` per count) next to `perFrame`. `cellsOf(layout, n, area, tall)` in `itemlayout.ts` becomes a table `LAYOUTS[id][fmt] -> Slot[]`, where `Slot = { photo: PBox, mode: 'under'|'line'|'side'|'sideL', big?: boolean, at?: custom name/price boxes }` (exactly `Slot` in `qa/design-layouts-defs.ts`; boxes are POST px in the item area, so templates with another `area` scale or offset them). `Cell` stays `{photo, text, wide}`; `side`/`sideL` set `wide` (text beside), `line` = one-line name with the price pill right. `full` needs the `photo` `'full'` box + `shade` (the samples draw it with existing `photo`/`text`/`sticker` layers). Frames need no change: `boxFor` still squares scallopc/circle/roundel inside the slot. Samples were built from plain `photo`/`text`/`sticker` layers, so every rect above is valid today.

## Risks / notes for the build
- Roundel (and circle, cameo) shrink a photo in small slots (see frames sheets, 2-up/3-up/4-up). Suggest: hide `roundel` when the slot < ~400 px, or let `boxFor` use the slot's short side.
- 4-up and small slots run names at the 26 px floor (about 9 px on a 390 px phone). `grid` is fine on status; on 4:5 consider limiting 4-up to a word-light look.
- Stagger on status is the thinnest slot (296 x 560 = 0.53), left on the sheet to judge; cut if disliked.
- Full bleed puts the header wordmark over the photo (top shade added); check contrast with bright photos.
- The cr-newin tail page (order steps) is unaffected. Layout choice does not change slide count (that is `perFrame`).
