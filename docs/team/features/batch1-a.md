# Batch 1, designer A: handoff
Designs: `qa/design-engine/designs/{window-seat,since-1987,jharokha}.json`. Strips: branch `design/batch1-a`, `shots/`.

- **Jharokha**: judge passes (lookalike warning 0.53, `cr-newin`).
- **Since 1987**: judge fails on one rule: slide 2 cuts one of two people in "grandparents" (narrow upright photo). To try: make that photo wider than 214.
- **Window seat**: judge fails on one rule: lookalike 0.43 with `d-six-yards` (limit 0.50). Three other layouts were tried and also failed (0.43 to 0.46). It compares outlines only; needs the AI look or the lead's decision.

Engine gaps
- No round-cornered photo frame: each window's corners are hidden by 12 small `over` sheets in the ground colour. If a person moves the photo in the editor the corners will not follow. Not tested in the editor.
- No heavy sign-painter serif, and letters stop at size 240.
- An arch cannot be a plain shape, so the jharokha's carving is only straight sheets.

Photos: the eight `train-*` photos and `tool-wall` were cropped by hand (from the `page` in samples.json), so they have no `src` or `photoPath`; the `carver-*`, `old-bench` and `nani-flowers` files are whole photos made smaller.
