# F5 hand-off (moves + change wiring + panel hooks) · branch feat/factory-f5 (from feat/creator-r1-fix3 @ d961f56)

Done
- Moves (`engine/doc/moves.ts`, extends the S3 registry): `type` (words reveal left to right in 4 steps, each rising), `draw` (line/motif opens, wipe), `sweep` (reveal across, even ease), `drop` (card falls + spring + small tilt, no shake), `pop` (spring to 1.15x, 0.6 s). Own poses now (sweep/drop/pop were aliases of wipe/slam/spin); only the new docs name them. `rise` stays = soft. u>=1 is exactly the settle pose.
- `validate.ts`: move names come from the registry (NEW_MOVES list gone); change kind `step` accepted. `types.ts`: `ChangeDeclDoc.kind` + `'step'`; items layer `family?: 'pair' | 'chat'`.
- `compile.ts` `beatChangesOf(doc)`: doc `changes` -> `beat.changes` (the field BeatPlanSpec has; one block). Seconds are the no-song grid; with a song a point snaps to the nearest beat (`land: 'down'` = a bar's first). `photo`+`per:'item'` = the plan's own cuts before the end card; `end` = the end card; a declared point wins over a cut on the same frame. Only docs with `beat` (Reel916 docs) get it; status docs without a beat plan still only declare.
- Docs: `family` on the items layer of love-feed45/status916 (`chat`) and ba-feed45/reel916 (`pair`); `motion.parts` added to them (`cards`: drop, `pair`: sweep) with `part` on the items layer. The whole items layer moves as one part (not card by card). No sweep KNOB is drawn (the pose is the left-to-right reveal only); a knob is a layer/plugin job.
- Layout row: `look.tsx` registers the `pair` and `chat` families via `registerLayoutFamily` (glyphs from the real photo boxes); `hasLayouts` is true for a doc with a registered `family`; the default for a family is its first option (so a pick equal to the default is not stored).
- Items panel: "One product | Several products" chips (+ one-line caption) for a doc where `hasProductSwitch` (cr-reel), writes `show.several`. Max = `items.max` (5). Strings en+hi in `strings-b3.ts`. CSS in `ui/editor-v2.css`: `.ci-kind`, and a before/after item (two thumbs) is now as wide as it is (it overlapped the Add cell).
- Festival: date chips are data: `jobs/fest.json` `phrases.date` = today / this Sunday / this weekend (आज / इस रविवार / इस वीकेंड). Words, no date is ever computed.
- QA: NEW `qa/factory-f5.{mjs,html,ts}` (82 checks): five moves registered + settle at u=1; cr-reel / cr-ba docs: decl counts (>= n+2, one must+down+own drop, one must+down end, sweep own), compiled `beat.changes`, short+long x no song + 120 BPM: points sorted, every change within 1 frame of a beat, must points on a bar's first beat, `own` changes keep len 0 / cut.

Gates (A = worktree of d961f56, B = this branch)
- `CREATOR=1 same.mjs`: 17 templates, 2754 draws, 0 different, 0 missing (the 9 old docs identical incl. 0.4/1.2 s moments).
- plain `same.mjs`: carousels/grids/puzzles 253 identical, 0 different; stories 132 identical.
- `tc-s3-equal` no song: 12 cases all frames 0 differ. `doc-validate` 57/57. `r1f2-codec` all ok. `factory-f3` 15/15. `factory-f5` 82/82. `creator-check` docs 1262/1262 (87 s). `tsc -b` clean. `vite build` ok.
- Shots (390 + 360, en + hi) of Items (pair row, Hide name line, One/Several) + Look on design/factory-next4 `f5/`.

Open / for the lead
- `own` + a status916 doc: status docs have no beat plan, so their `changes` are not scheduled (no change to do until Status gets one).
- `hasLayouts`/Layout row for the chat family is verified by screenshot only at the Look sub-tab list (Layout tab shows); the layout glyph shapes were not eyeballed at 360 px.
- "Hide name line" sits below the fold at the half detent (switch + 2-line hint after the strip); scroll reaches it. Consider moving it above the strip.
- Several products: Words panel does not yet hide the shared name/price (F4 note); not in this task.
- `Editor.tsx` / `ui/reels/*` untouched. motion.ts untouched.
