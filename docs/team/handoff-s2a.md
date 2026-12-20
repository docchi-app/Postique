# S2a handoff (Restock + New in ports)
Branch `feat/r1f2-s2a` (from S1 4c21b4e). Docs: `src/templates/creator/docs/{cr-restock,cr-restock-feed45,cr-newin,cr-newin-status916}.json` (one per format; ids unchanged). Plugins: `ringStamp`, `defaultLine`, `orderSteps` (src/templates/plugins). Mount: 3 lines in `src/templates/creator/index.ts` (glob docs/*.json). restock.ts / newin.ts are no longer imported but NOT deleted (gate not passed).
Checks: `node qa/creator-check.mjs` old runner 1344/1344; docs 426/460 (all 34 fails: Restock 9:16 at ≥2 items, stamp vs wide-cell text). `OUT=dir ONLY=cr-restock,cr-newin node qa/creator-diff.mjs` (harness now draws 1 item with `b1.*` words; New in slide 5 = the tail).
## Blockers (need S1 / lead)
1. **9:16 docs cannot render at the right size**: `defineSeq` makes every seq `format:'carousel'` (SLIDE_H 450), so Status docs export 1080×1350 and clip the bottom (see diff sheets *-status916: headline at y≈1430 is cut). Needs a story-height seq strip.
2. Layer `when` by item count ({items:'1'|'2+'}) and by resolved frame ({frame:'bleed'}) for Restock (full-bleed K1/K3-style; stamp/area per count).
3. Optional tail ("How to order" only with a typed step or a WhatsApp number; old rule 4 vs 5 slides).
4. Engine `drawItem` puts name above price in a plain text cell; D-A4 has the 76–128 px serif headline + pill on the right, the print caption ("new in ✦ / winter edit") and the kicker row. 1-item parity with D-A4 is NOT reached (not Design-DA-ready). Restock headline is `defaultLine` at a fixed y.
## Left
Fix 9:16, then re-run check + diff, tune 1-item parity, per-kit × format sheets at 1 and 3 items, shots → design/r1f2-shots, then delete restock.ts/newin.ts after the lead's OK; check `node qa/r1f2-codec.mjs` (pins) and old drafts.
