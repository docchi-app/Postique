# Design thread (G2, G3 for thread, G5, optional Hindi): handoff 4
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

## Design B's wire and lights (session 4): looked at over seven rounds
Picture: `qa/design-engine/parts/t-wire.jpg`. Sample: `parts/thread-wire.json` (home photos of people now; nails and evenly spaced bulbs moved).
- `wire.ts` holds all of it. `points` are nails `[x, y, sag?]`, none on a join; `cover` / `end` have their own; `bulbs` are x places in the order they are lit. Lit = slide number, all on the last slide.
- `lightWall` runs first of all on a frame (before any photo): `color-dodge` multiplies the wall, so its grain shows in the light. `drawWire` in pass 2: wire, glass bulbs, a glare round the lit ones. `drawLit`: a light map multiplies the photo, `more` brightens it past itself right under a bulb, then the wall comes back over edges and dark parts.
- A `lit` full photo (the end) is held a little under full, or the bulbs do not show on it.
- `grown()`: light maps are enlarged on a canvas of their own at half a unit a pixel, then laid on with smoothing off. Stretching smoothly at 2160 x 2700 cost four times as much.

## Checked (session 4)
- `thread.mjs`: old kinds 24 of 24, wire 6 of 6 (3, 5, 8, 10 slides, after an add and a remove): alone = strip, same height and slope at the join, no step in the light. It fails when the light of the next slide is left out on purpose.
- `show.mjs --alone` on the sample with its photos: 0 on all 6 slides. `check.mjs` ok on the sample as of round 5. tsc ok.
- `old.mjs` against main e30f951: 147 rows, 0 differ. `joins`: no problems. Both ran before the speed change, which touched only `wire.ts` and `saved.*`.

## Red
- **Saving is 29% slower with wire and lights (limit 10%)**: `node qa/design-engine/saved.mjs --wire` (new; 3 turns, median; was 113%). Per slide at 2160 x 2700: wall 45 ms, wire 25 ms, a 300 x 330 lit photo 90 ms, a full one 45 ms. Ideas: keep the wall copy to the photo's edges and dark part; light the wall only near lit bulbs; fewer strokes in `paintWire`.
- `editor.mjs` for the wire (`ONLY=thread-wire`), two runs: FAIL "add, remove, undo both" and "drag a photo" both times, "undo after a remove" in one. Cause not looked for.
- `bad.mjs` alone: 30 of 31, `face-on-join` passes the check but must not. Beside other work two more (`weak-contrast`, `too-small`) passed: run it alone, and find out why load changes a verdict.

## Left, in order
1. The editor failures, then the saving time.
2. Not run: `speed.mjs` (has no wire case), `saved.mjs` in full, `editor` for the other designs.
3. Bad designs for the wire's own messages. Hindi and the faces sheet of the sample were not looked at. Then the whole of design B.
