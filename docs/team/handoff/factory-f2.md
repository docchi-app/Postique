# F2 hand-off (schema + primitives) · branch feat/factory-f2 (from feat/creator-r1-fix3 @ 3c7440a)

Done (all additive; the 9 existing docs and every old code path are unchanged)
- `types.ts`: `items.photo: 0|1|2`; photo layer `half`, `crop {top,bottom}`, `tilt`, `blur:'top-line'`; items layer `pair`; shape `vrule`; `When.date`; `changes?: ChangeDeclDoc[]` (declared, NOT read by compile: F5 maps them).
- `validate.ts`: rules for all of the above + item field keys from `ITEM_FIELDS`, `items.fields` may be empty when the doc has shared fields (Product Reel), ≥7 frames for photo 1 and 2, motion move must be known (`MOVES` + `type`,`draw`, which F5 registers), changes only on reel916/status916, `at` ≤ duration (default 8), `own` video only, pairs ≤2 per frame.
- NEW `pairLayouts.ts` (diptych, split, stacked, after-hero for 1 pair; splits, columns for 2): plain layers; split = bleed halves + 4 px Paper divider at x 538..542. Draw: items layer `pair: true`; pick = `draft.layout[n]`.
- NEW `photofx.ts` (`fxImg`): crop before the frame fit, `show.hideName === true` → mosaic over the top 9% (on-device, opaque). draw.ts applies crop/blur/tilt in the photo layer.
- NEW plugins `chatCard` (Paper card r24, shadow, top/bottom crop defaults 0.12/0.08, tilt, hideName), `motifLine` (jharokha/diya/kite; draws over 1.2 s when `rt.mo`), `quoteMark`; 3 lines in `plugins/all.ts`.
- NEW `src/creator/festivals.ts`: 14 festivals, names + greetings + motif + look only. No dates, no windows (D-094; the spec's "offer-first window" dropped). `orderLine()` only quotes the user's date. Hindi spellings need Design DA.
- `contract.ts`: `ITEM_FIELDS` += `who`,`line`; NEW `NewJobId` + `DOC_JOB_IDS` (all 8, used by validate).
- `compile.ts` (not on my list, minimal): `photo: 2` slot stride + `PageItem.photo2/sharp2` for seq pages and reels.
- NEW `qa/doc-validate.{mjs,html,ts}`.

Deviation (decision for the lead)
- `JobId` / `JOB_IDS` NOT widened. Widening breaks `Record<JobId,…>` in strings-a.ts, share/caption.ts, CreatorFeed.tsx, jobs.ts (all F3/F4/UI-owned, and PINNED_JOBS needs contract-ids.json). F3/F4 add each id to `JobId` + `JOB_IDS` (one line each) when its JobDoc lands; lead then writes contract-ids.json. Docs of the new jobs already validate through `DOC_JOB_IDS`. `TemplateDoc.job` stays typed `JobId` (JSON docs are cast).
- codec.ts: no change needed. Slots come from `seqSlots`/`body.slots`, which `photo: 2` already feeds (`slots: 2`). Not exercised end to end until a pair doc exists (F3).

Gates (build A = worktree of 3c7440a, B = this branch)
- `CREATOR=1 node qa/same.mjs`: 9 templates, 1170 draws, 0 different, 0 missing.
- plain same.mjs: carousels/grids/puzzles 229 identical, 0 different; stories 126 identical, 0 changed.
- creator-check 1344/1344 (32 s) + docs 720/720 (50 s). tsc -b clean. vite build ok.
- doc-validate: 49/49 (37 validateDoc cases incl. all 9 existing docs, + 12 pair-layout geometry checks).
- hits-mine all passed; music-mine PASS.

Not done
- No new JobDocs, docs JSON, panels (F3/F4). `chatCard`, `motifLine`, `quoteMark`, `pairLayersOf` draw paths are only unit/geometry-checked; no render of a pair or chat doc exists yet, so no pixel proof (F3 renders them first).
- `blur` is a mosaic keyed on `show.hideName`; the Items-panel toggle is F3's. No drag blur (D-093).
- JobDoc `day1`/`unit` not added (nothing reads them; §1.1 lists them for F3/F4 when the Items panel needs `unit`).
- Moves `type/draw/sweep/drop/pop` poses and `changes` wiring: F5.
