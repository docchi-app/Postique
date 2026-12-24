# Design thread (G2, G3 for thread, G5, optional Hindi): handoff 1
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
- `judge.mjs` fails all four examples: cord has a face on a join, road and ribbon have no photo over a join, stitch looks too like road (0.40, at least 0.50). Faults of the examples, not of the thread.
- `bad.mjs`: `face-on-join` is rejected as a lookalike of `thread-stitch` (0.48, at least 0.50), because the examples are compared with. 30 of 31 right.

## Design B's wire
Tried as a cord 1.2 wide: `docs/team/mockups/design-thread/wire-2x.jpg` (`wire.json` beside it). It meets itself at the joins. Missing for the brief:
1. A plain `wire` kind. A cord paints light strands, so `#0E0D16` comes out as a grey twisted rope.
2. Slack: the spline is round at the top too, so it reads as a wave. A wire between nails needs a corner at each nail and a hanging curve between.
3. A path of its own per slide: `points` are the same on every slide (the end needs it across the top 60, the cover through 262, 118).
4. Bulbs on the line, lit and unlit, one more on each slide. (Glow, dark wall and soft photo edges are not the thread's.)

## Left
- `over` and pegs at 2x, and the plain and faces sheets, were not looked at. The examples' taste is not at the L4 bar.
