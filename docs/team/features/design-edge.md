# Design edges: fields for D, F (handoff)
Branch `feat/design-edge`, from `feat/design-ink` a830371. Code: `src/engine/design/edge.ts`. All optional.
Test design and strip: `qa/design-engine/edge/`.

| Field | Example | What it does |
|---|---|---|
| frame `"stamp"` | `{"kind":"photo","frame":"stamp","x":24,"y":28,"w":74,"h":92}` | Box = the whole stamp: white punched edge, soft shadow. With `bw` or `ink` too. Shown again it stays sharp and in colour. |
| `rip` | `"rip": "lb"` | Torn sides, bare paper showing. `thin` or `full` only, not with `torn`. |
| `ripCorner` | `"ripCorner": ["tr", 190]` | A corner torn off (tr, br, bl, tl), this far along each side. |
| face `"display"` | `"face": "display"` | Unbounded, weight 900 unless given (700 also loads). |

For D slide 4 to 5: one `full` poster wider than 360 with `ripCorner`, listed after a `full` colour photo under it.

## Checked
tsc, build, check (21 live), joins, old.mjs 147 rows 0 differ; alone against strip 0 px at 3, 5, 8 slides; save 1871 ms with, 1846 ms without; bad.mjs only the known `face-on-join`.
## Not checked
A real phone; type style packs and the editor with these fields; the Hindi strip picture; other qa/design-engine tests; speed.mjs; faces under a torn corner (no rule keeps them clear).
