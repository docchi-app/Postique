# Design thinking: spec (B7, B8)
Status: lead's decisions below win over the text after them. Design DA runs beside slices A, C and D. Reasons and pictures: `../research/design-thinking-study.md`.

## Lead's decisions (25 Dec)
- L1 Hindi is paused (D-124): drop every Hindi check, sheet and font reason below. `hindi` becomes optional for new designs (the English word is used). Old designs keep theirs and their hashes.
- L2 Q1 yes: the person's own scenery photo runs behind when it is good enough, else the design's own drawn ground. The owner sees it in the proof.
- L3 Q2 changed: Rozha One was picked for its Hindi. Without that need, slice D draws 6 to 8 free (OFL) Latin display faces plus Anton and Unbounded, which the app already has, on real cover words, and picks at most 3 with clearly different voices (for example: high-contrast poster serif, narrow heavy, painted or cut). Each loads only when a design uses it.
- L4 The three rough proofs are not good enough. What I see: every photo is a small white-edged print at about the same size, titles are small and polite, the middle is flat, nothing surprises. The proof set must fix this:
  - Scale: in every post at least one photo fills 60% of a slide or more, and words stay small and few, or absent (D-127 replaced the 70% title rule). Largest and smallest photo differ at least 4 times in area.
  - White-edged prints in at most 2 of the 6. Others use bleeds, cut shapes, windows, halves over a join, photos standing on or behind things.
  - The object is drawn well enough to be recognised without the title, with one light and real thickness, or it is left out. No clip art.
  - Every join carries something, and at least one join in the post holds a real surprise (a photo finished on the next slide, the thread entering a frame).
  - The cover alone must make a stranger stop at 110 px wide in a grid. Check it at that size.
- L5 Slices A and B are one session, one after the other (same files). Slice C and D beside it. Slice E waits for the owner's yes to the proof.
- L6 F (the proof) starts when A and B are in, two sessions with 3 designs each, both judged by a third that did not draw them.

- L7 (lead 17, 25 Dec) Design DA's `design-proof-briefs.md` accepted: it replaces "Proof set" below and changes two rules here. Three proofs dropped (Sunday line, 8:14 local, steel shelf), One shore redrawn. The six: A Out all day, B One more light, C Weekend itemised, D House full, E Still raining, F Inland letter. **E, D and F are drawn first.**
  - Ground photo = an extra optional slot, outside the photo count; empty = the drawn ground.
  - Once per post a join may carry only the ground. Lookalike also compares with `w5-*` and `w3-*`. The 110 px cover check is done in a grid of 8 other posts.
  - Every design is tested on the 4 ugly sets (3 photos; all upright; all selfies and groups; yellow indoor). A set that fails stops that design.
  - Who builds the format gaps: feat/design-ink = 1 clear shape in fog, 2 ink print, 5 join part, 9 stamp and torn edge, 10 faces open to designs. feat/design-ground = ground, 6 optional slot, 7 ink by background. feat/design-thread = thread (slack wire). Later: 3, 4, 8. `hang`, `holes` and photos standing on a band wait.

## What must be gained (B7)
| # | Gain | Files | Risk to frozen designs | Cost |
|---|---|---|---|---|
| G1 | **Ground**: top-level `ground` in strip coordinates. Kinds: `photo` (a photo spot of the post), `fade` (colours along the strip), `bands` (wall, floor, shelf) | `src/engine/design/` types, validate, compile, parts (pass 0) | None if missing = old path; `old.mjs` hashes must stay equal | M |
| G2 | **Thread**: top-level `thread`: points, width, colour, kind (cord, road, ribbon, stitch), smooth joins, own shadow. `hang` on a photo: its top and turn come from the thread | types, validate, new `thread.ts`, compile, pull | Low: new fields only | M |
| G3 | **Add and remove slides**: ground and thread are laid out again for the slide count. The photo crop keeps its middle; the thread repeats per slide so it meets itself | compile, pull, pages, slide (`overhang`) | Low | M, the hard part |
| G4 | **Ground photo choice** on the phone: no people, wider than tall, at least 2700 px wide; else the design's own drawn ground | read, arrange, choose, photos | None | S |
| G5 | **Light**: one top-level `light` (direction, softness) for all shadows | parts | Must default to today's shadow | S |
| G6 | **Faces**: `poster` (Rozha One, 91 KB, loaded on use); mono Hindi in Anek 600 for new designs only | hindi, parts, fonts, faces, `public/fonts` | Mono Hindi would change live designs: switch by a top-level field | S |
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
Done when: `old.mjs` equal for all live designs; join drift 0 px at 3, 5, 8 and 10 slides; one bad design per new judge rule is rejected for that rule only (`bad.mjs`); en, Hindi and plain sheets looked at.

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
2. Add the font Rozha One (91 KB, loaded only when used)? *Recommended: yes.*

## Not checked
Judge and `check.mjs` not run on the rough proofs; no phone, no saving time, no added or removed slides with a ground; Hindi not read by a native reader; web sources read as search summaries; "not used today" comes from the files of live designs, not from the 12 `w5-*`.
