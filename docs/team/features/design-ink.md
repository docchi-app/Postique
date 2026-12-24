# Design ink: fields for D, E, F
Branch `feat/design-ink`. Code: `src/engine/design/ink.ts`, `join.ts`. Every field is optional; without it a design draws as before.
Test designs and pictures: `qa/design-engine/ink/`.

## On a photo
| Field | Example | What it does |
|---|---|---|
| `ink` | `["#A3271F", "#E9DFC8"]` | One ink on paper: dark colour first. Levels are stretched to the photo's own darks and lights, so dull or yellow photos still print. Not with `bw`. |
| `tint` | `["#C98A5A", 0.3]` | A soft colour over the photo, and how much, up to 1. |
| `onto` | `true` | Printed into what lies under it (multiply). Only frames with no white border: `full`, `thin`, `circle`, `arch`. For design F: `"bw": true, "onto": true`. |

- Colours in these fields are hex only, not `ink` or `accent`.
- Paper only shows through `onto` where something lies under the photo.
- The same photo again (`same`) with `ink` stays sharp; it is not blurred as a repeat.
- One copy per photo and colours is made once and kept, longest side 1620 px.

## On the design (top level)
```
"join": { "kind": "fold" }                                   // also dark, light (hex), k (strength, above 0 to 1)
"join": { "kind": "bar", "width": 16, "col": "#56636A" }     // width 4 to 40
```
Drawn at every join, over photos and prints, under words. Each slide draws its own half, so added and removed slides still meet.
Every second fold goes the other way, counted from the cover. Not for a single post.

## Check
`node qa/design-engine/show.mjs qa/design-engine/ink/t-fold.json out --alone --bodies 6` : pixels that differ between a slide saved alone and the strip (`--bodies` = middle slides; now also obeyed by `--alone`).
