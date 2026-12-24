# Design thinking: spec (B7, B8)
Status: proposal, 2026-12-24. English and Hinglish only, Hindi is paused (D-124). Needs Design DA, then the lead. Reasons and pictures: `../research/design-thinking-study.md`.

## What must be gained (B7)
| # | Gain | Files | Risk to frozen designs | Cost |
|---|---|---|---|---|
| G1 | **Ground**: top-level `ground` in strip coordinates. Kinds: `photo` (a photo spot of the post), `fade` (colours along the strip), `bands` (wall, floor, shelf) | `src/engine/design/` types, validate, compile, parts (pass 0) | None if missing = old path; `old.mjs` hashes must stay equal | M |
| G2 | **Thread**: top-level `thread`: points, width, colour, kind (cord, road, ribbon, stitch), smooth joins, own shadow. `hang` on a photo: its top and turn come from the thread | types, validate, new `thread.ts`, compile, pull | Low: new fields only | M |
| G3 | **Add and remove slides**: ground and thread are laid out again for the slide count. The photo crop keeps its middle; the thread repeats per slide so it meets itself | compile, pull, pages, slide (`overhang`) | Low | M, the hard part |
| G4 | **Ground photo choice** on the phone: no people, wider than tall, at least 2700 px wide; else the design's own drawn ground | read, arrange, choose, photos | None | S |
| G5 | **Light**: one top-level `light` (direction, softness) for all shadows | parts | Must default to today's shadow | S |
| G6 | **Words**: face `poster` (Rozha One, 18 KB, loaded on use). The `hindi` word field becomes optional for new designs (D-124); old designs unchanged | types, validate, compile, parts, fonts, `public/fonts` | Low: live designs keep their `hindi` text and faces | S |
| G7 | **Judge, lookalike**: compare five things: photo boxes, ground kind, thread kind, type set (faces and size steps), word places. Same boxes with another ground = warning; 4 of 5 alike = fail | `qa/design-engine/faults.ts`, judge | None (studio only) | M |
| G8 | **Judge, details**: rules 1, 2, 3, 8, 9, 11, 12, 13 of B6; pace (largest photo changes 1.5 times); each slide alone; contrast against the **real ground**, in the dulled plain set too | faults, show (dull the ground photo also) | None | M |

Must hold: a ground costs one image draw per slide, blurred or scaled once and kept. Measure with `speed.mjs` and `saved.mjs`; a saved picture may take at most 10% longer.

**Studio rules, words for the AI designer, no code**: B2 idea and B3 object named before drawing; the object gives the rule; pace; colour picking and shares; type jobs; line breaks by sense; no solid loud ground; the last slide ends the story. Put them in one page the designer reads with taste.md.
**Code**: everything in G1 to G8.

## Slices (B8)
| Slice | Holds | Needs | Can run beside |
|---|---|---|---|
| A | G1 + G3 for ground, G5 | none | C, D |
| B | G2 + G3 for thread | A merged (same files) | C, D |
| C | G7, G8 (reads the new fields as optional) | field names below | A, D |
| D | G6 and the designer's page | none | A, C |
| E | G4 in the app | A | F |
| F | Proof of 6 | A, B, C, D | E |

Field names, fixed now so C can start:
```
"ground": { "kind": "photo", "fy": 0.5, "dim": 0.1, "else": { "kind": "fade", "cols": ["#…", "#…"] } }
"ground": { "kind": "bands", "bands": [{ "y": 396, "h": 54, "col": "#…" }] }
"thread": { "kind": "cord", "points": [[0, 62], [180, 78], [360, 62]], "width": 2, "col": "#…" }     // one slide's worth, repeated; first y = last y
photo: "hang": true        top level: "light": { "dx": 1, "dy": 3, "soft": 1 }
```
Done when: `old.mjs` equal for all live designs; join drift 0 px at 3, 5, 8 and 10 slides; one bad design per new judge rule is rejected for that rule only (`bad.mjs`); English, Hinglish and plain sheets looked at.

## Proof set: 6 new designs
Shown to the owner before anything goes in the app. Each has its own B2 idea, category, colours and type.

| # | Name | Idea (B2) | Category | Colour, type | Hard part |
|---|---|---|---|---|---|
| 1 | One shore | 1, full running photo | Weekend trip | one soft tint on all prints; serif | Title contrast on a bright sky |
| 2 | Sunday line | 2, cord | Washing, home | Morning kitchen; sans 800 | Different heights and sizes, poles, smooth cord |
| 3 | One more diya | 4, ground darkens to night | Festival at home | Marigold to Night drive; poster face | Real-looking flame light, never cartoon |
| 4 | 8:14 local | 6, one view behind a row of windows | Commute | Rain; mono for times only | Ground seen through cut windows |
| 5 | The steel shelf | 12, shelf | Kitchen | Hills; sans labels | Photos stand at true heights, 0 px gap |
| 6 | Sunday bill | 11, long bill, redrawn | Market | Market bill on grey stone, no orange; mono | Break the even row: one photo pinned over the edge |

3 needs `fade`, 4 needs `ground` plus openings: a `sheet` with holes (add to G1), or the ground photo drawn again inside each frame.
If 1 or 4 fails with plain photos, fix the ground before drawing more.

## Questions for the owner
1. May the running background be the person's own scenery photo when they have a good one, and a drawn ground when not? *Recommended: yes.* People photos as background came out badly.
2. Add the font Rozha One (18 KB, loaded only when used)? *Recommended: yes.*

## Not checked
Judge and `check.mjs` not run on the rough proofs; no phone, no saving time, no added or removed slides with a ground; Hinglish not drawn; web sources read as search summaries; "not used today" comes from the files of live designs, not from the 12 `w5-*`.
