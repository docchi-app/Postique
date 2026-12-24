# Slice D (faces): state, 2026-12-24
Branch `feat/design-type`, from main 455b7f4f. Faces finished; not merged. Picture: `../research/design-thinking/faces-words.jpg` (engine drawings on top, comparisons below).

## Final faces (52 KB in all, each fetched only when used)
| `face` | Font | KB | Used by |
|---|---|---|---|
| `poster` | Gloock | 24 | A all words; F the name |
| `narrow` | Anton, own file | 15 | D |
| `finger` | Nanum Pen, cut down, renamed Postique Finger (its name is reserved) | 12 | E title |

F's letter lines: today's Instrument Serif italic, no new file. Shrikhand dropped.
Compared: A Instrument Serif, DM Serif, Playfair, Bodoni Moda, Abril. F Newsreader, IM Fell, EB Garamond, Libre Caslon, Cormorant, Playfair. E Caveat (letters close and join when thickened), Reenie Beanie, Covered By Your Grace, Gaegu, Shadows Into Light, Kalam, Patrick Hand, Just Me Again, Gochi.

## Differences from the briefs
- A's title at 76 is about 213 wide, under the 252 rule: use 92. E's title fits at about 126, not 150.
- `track` in the format starts at 0: A's −0.02 cannot be written yet.
- Thickening letters is not in the format on this branch; the thickened pictures are plain canvas, not the engine.

## Why latin.mjs hung
`./show` meant `show.mjs` (Vite tries .mjs first), which brought Vite itself into the page; and the page lacked `/@vite/client`, which sets the build's constants. Page errors are now printed.

## Checked
- latin.mjs: valid, screen, saved, no save when the file is blocked, same with the network off, nothing fetched before use.
- old.mjs against 455b7f4f: 147 rows, 0 differ. tsc, build, build:native pass.
- Real build with its service worker: start-up asks for no design file. `sw.js` now also keeps Google Fonts (list: network first; files: cache first). With the browser's cache emptied and no network, Unbounded 700, Space Mono 400/700, the page's other faces and a used design face all load.

## Missing
- **Android: Unbounded and Space Mono are not in the build.** Like all page faces they come from Google Fonts, and the app has no service worker. A first start without network draws stand-ins, and later ones depend on the WebView's cache. Fix: put the page's fonts in the app build (more files than this slice was allowed). The three faces above are in the build.
- On the website they work offline from the second visit: the worker is not there yet when the first page load asks for fonts.
- Not looked at: the app's own screens (editor, Home cards, a type style over a new face), a real phone, the merge with main or with feat/design-ink.
- `hindi` optional: feat/design-thread.
