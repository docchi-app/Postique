# Design thread (G2, G3 for thread, G5, optional Hindi): handoff 3
Branch `feat/design-thread`, from ee5b892 (main + ground's handoff note). Built: `src/engine/design/thread.ts` and small hooks. No ground here.

## How it works
- The line is a periodic cubic spline over one slide's points; pattern counts are whole per slide. `before` marks the frame, the first slide drawn in pass 1 paints the thread for the whole strip: one slide's piece is painted once on its own canvas (`tileOf`) and stamped on every slide (`stamp`).
- `hang()` runs on the parts at compile, after `pullBack` and after `clearJoins`. `over` paints the thread again, clipped to that photo.
- `light`: `underLight()` in `strip-b.ts` sets it round a slide's prints; without it `shadow()` makes the same call as before.
- Shared files touched, for the join with ground: `types.ts`, `validate.ts`, `compile.ts` (makeSlide has a new argument `first`), `parts.ts` (`colour` exported, `photoEdge` added), `strip-b.ts` (`shadow`), `show.ts` and `faults.ts` (missing Hindi is skipped).

## Checked (session 2)
- **Joins: 0 difference** at 3 to 10 slides, also alone and after an add and a remove (`thread.mjs`, 24 of 24). Cause: the thread was one long line. The canvas's own edge changed pixels at the joins (all of the ribbon's), and smoothing far along the strip changed a few everywhere. Picture before the fix: `docs/team/mockups/design-thread/join-difference-before.png` (cord above, ribbon below).
- `editor.mjs` ok for all four examples, one run each (`ONLY=thread-cord` and so on). `old.mjs` against main 877dff4: 147 rows, 0 differ. Build (with tsc), `saved`, `drag`, `joins` ok. `speed`: a thread costs nothing that can be measured.
- 18 bad designs for the thread, hang, over and light messages, all rejected for their own fault. `bad.mjs` runs three at a time.

## Red
(Before the samples moved to `parts/`, session 2:)
- `judge.mjs` fails all four examples: cord has a face on a join, road and ribbon have no photo over a join, stitch looks too like road (0.40, at least 0.50). Faults of the examples, not of the thread.
- `bad.mjs`: `face-on-join` is rejected as a lookalike of `thread-stitch` (0.48, at least 0.50), because the examples are compared with. 30 of 31 right.

## Design B's wire and lights (session 3): written, NOT LOOKED AT
`src/engine/design/wire.ts` (new) holds all of it; hooks in `thread.ts`, `compile.ts`, `types.ts`, `validate.ts`. No picture has been drawn or seen yet.
- `kind: "wire"`: `points` are nails `[x, y, sag?]`, none on a join. The join lies inside a curve worked out from the same two nails on both sides.
- `cover` / `end`: nails and bulbs of their own; the nail next to the join must equal the thread's.
- `bulbs`: x places in the order they are lit. Lit = slide number, all on the last slide.
- The wire is painted at the start of pass 2: in front of photos, under words.
- `lit` on a photo (thin or full): how far a lit bulb reaches, in units. `drawLit` keeps a copy of the wall, draws the photo as usual, lays a light map on it, then puts the wall back over edges and dark parts.
- Samples moved to `qa/design-engine/parts/`; `files.mjs` lists them, `judge.mjs` compares with `designs/` only.

Checked: tsc and build pass; `thread.mjs` 24 of 24 for the four OLD kinds. It does not cover the wire.

## Left, in order
1. `parts/thread-wire.json` (first try at a B sample) is rejected by `check.mjs`: see its first "thread" line. The "lit" lines after it only follow from that one.
2. Draw it and look: warm bulbs on a wall at home? A dark wire on a dark wall may not be seen; the halo may be weak.
3. `thread.mjs` for the wire: strip against alone, body slides against each other, height and slope at the cover and end joins, 3, 5, 8 slides, after an add, a remove and a move.
4. `drawLit` copies from the page's own canvas: check strip against alone (`api.alone`), the editor, and the saving time (limit 10% over the same design without wire and lights). Add wire and lit cases to `speed.mjs`.
5. Picture sheet in `docs/team/mockups/design-thread/`: strip at 5, 3 and 8 slides, 2x close-ups of a nail, a lit bulb and a join.
6. Not run at all this session: `editor`, `old` (against origin/main), `saved`, `speed`, `joins`, `bad` (31 of 31 expected after the move, unproven). Bad designs for the wire's messages are not written.
