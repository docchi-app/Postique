# R1 fix-2: builder briefs (ready to paste)
One per slice. Each is a `create_session` prompt: model sonnet, effort medium, repo docchi-app/Postique, tags postique-team. The lead fills `session_01DKV8rgc1ccZTksvURPNmDq` with its session id.

---
## S0 contract (branch feat/r1f2-s0, from feat/creator-r1-fix2)
You are builder S0 for Postique "Creator R1 fix-2". Report to: session_01DKV8rgc1ccZTksvURPNmDq (send_message; never "@parent").
Read docs/team/START.md, then docs/team/features/creator-r1-fix2.md (whole spec; your ACs are S0.1–S0.4), then research/r1-fix2-da.md §3. Work on branch feat/r1f2-s0 off feat/creator-r1-fix2. You own only: src/creator/contract.ts, src/engine/seq.ts, src/drafts/codec.ts, src/engine/doc/types.ts, src/creator/contract-ids.json, qa/r1f2-codec.mjs.
Do: `SeqSpec.perPage` (undefined = today), CreatorState v2, codec +1 with the old single-item fields mapped to item 1, contract ids, compile-free doc type stubs so S1/S3 can start.
Gate: tsc, build, qa/same.mjs STRICT on every seq template = 0 diffs, codec test green. Push once at the end; message the lead with the sha. This is small (~0.5 d): don't touch UI or templates.
Never edit docs/team INDEX/NOW/decisions; never merge to main. At 200K context: push, handoff note on your branch, message the lead, stop.

---
## S1 engine (branch feat/r1f2-s1, after S0 is merged into feat/creator-r1-fix2)
You are builder S1 (engine). Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md, features/creator-r1-fix2.md (your ACs: S1.1–S1.6, X1–X5), research/r1-fix2-da.md §3, and study A: `git show 0db56dd:docs/team/research/study-template-factory.md` §2 and §5.3 only. The frames are in design/business-templates 4f8ec81 `docs/team/mockups/business/templates/_renderer/frames.js` (port tag, roundel, garland verbatim).
You own: src/engine/doc/* (types.ts schema changes go through the lead), src/engine/frames/*, src/templates/plugins/*, qa/creator-check.mjs, qa/creator-rules.ts. Do not edit Editor.tsx or the creator panels (S3).
Push a checkpoint at day 2 when layers + items + text options compile (S2a/S2b start from it); message the lead with the sha. Final: creator-check pairwise ≤60 s, perf gate, tsc/build, X5.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.

---
## S2a ports: Restock + New in (branch feat/r1f2-s2a, from S1's day-2 sha)
You are builder S2a. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md, features/creator-r1-fix2.md (ACs S2.1–S2.4, X1–X5, D-069), the templates index (4f8ec81 `templates/index.md` "Controlled options", "The eight templates": Restock, New in) and today's src/templates/creator/{restock,newin,kitdraw,fitspecs}.ts.
You own: src/templates/creator/docs/{restock,newin}.json + their plugins (Restock ringStamp). Delete restock.ts/newin.ts only after the diff sheets at 1 item are Design-DA-OK (the lead tells you).
Gate: creator-check green for both, diff sheets per kit × format at 1 and 3 items, same template ids and field keys (contract-ids.json), old drafts open. Shots → design/r1f2-shots. Push at the end; message the lead.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.

---
## S2b ports: Offer + Price list (branch feat/r1f2-s2b, from S1's day-2 sha)
Same as S2a, for Offer (ticketStub plugin; the Offer Reel stays on the W2 beat engine through a plugin, music/v1 unchanged) and Price list (menuRows plugin; rows = items without photos, 8 per frame, overflow → frames, band steps down under 30 px). You own src/templates/creator/docs/{offer,prices}.json + plugins; delete offer*.ts/prices*.ts after the Design DA OK. Report to: session_01DKV8rgc1ccZTksvURPNmDq. 200K rule as above.

---
## S3 UI (branch feat/r1f2-s3, after S0 is merged; ∥ S1)
You are builder S3 (editor UI). Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md, qa.md "UI polish", features/creator-r1-fix2.md (ACs S3.1–S3.6, X1, X2, X5), the mockups docs/team/mockups/r1-fix2/1-items, 2-words, 3-look (drop Minimal/Playful: owner D-078), 4-personal-view-pills, both sizes, and now/e3, e5, e6.
You own: src/ui/Editor.tsx, src/ui/editor-v2.css, src/creator/tools.tsx → src/creator/panels/{items,words,look}.tsx, src/creator/strings-b*.ts, src/i18n.ts. Panels read the doc/CreatorState contract (S0); until S1 lands, drive them from the S0 stubs.
Must include S3.5: the Words keyboard bar ✓/› overlap (editor-v2.css `.words.solo`, gap 0 between the 44 px columns) → ≥8 px between every pair of controls, an automatic overlap test at 360×640 + 390×844, keyboard up/down, EN + HI, Personal + Creator.
S3.4 changes the Personal format row on purpose: re-base those same.mjs shots and list them in your report.
Gate: X1 sweep + UI polish shots EN/HI at both sizes and both detents; tsc/build. Push at real checkpoints; message the lead when done.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.

---
## S5 fixes (branch feat/r1f2-s5, now)
You are builder S5. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md, features/creator-r1-fix2.md (ACs S5.1–S5.4, X1, X2, X4), research/r1-fix2-da.md §1 (H6, H10, H12), mockup 5-share-trust and now/e7.
You own: src/creator/CreatorFeed.tsx, src/creator/KitPage.tsx, src/creator/share/* + strings-d.ts.
Do: the Price list card is always present with "Add your prices" → inline list sheet; the Today skip chip copy; the trust line + placeholder (EN + HI) . No Android/native changes (D-078 amend).
Gate: X1 shots for the feed, list sheet and share sheet at both sizes, keyboard up/down; tsc/build; android build in the existing workflow only via the lead (D-057). Push once; message the lead.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.

---
## M0 motion samples (designer; branch design/r1f2-motion, now)
You are the motion designer for Postique Creator. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md ("Template quality process"), features/creator-r1-fix2.md (M0.1, M1.1, M1.2 length rule), research/r1-fix2-da.md §3b, the concept docs/team/mockups/r1-fix2/motion/restock-9x16-concept.mp4, and the renderer in design/business-templates 4f8ec81 `docs/team/mockups/business/templates/_renderer/` (draw.js, frames.js, reelcheck.js, kits.md).
Make, for all 8 templates (New in, Offer, Restock, Price list, Customer love, Before/after, Festival + order, Product Reel): mp4 at 9:16 and 4:5, Elegant and Bold, 1 item and 3 items, on the 3 fake kits incl. Hindi and one ugly photo. Motion: subtle and premium (enter ≈1.2 s, a calm hold with ≤8 % Ken Burns or a breathe, a seamless return to frame 0); one loud moment per frame (a stamp punch, a price pop). Lengths per the M1.2 table. Each file ≤15 MB (target ≤4 MB).
Check every clip: first = last frame, safe zones and the 26 px floor on the settle frame and 3 motion frames, no text over text mid-motion. Make a review page (phone-real frames + the clips) under docs/team/mockups/r1-fix2/motion/. Push once; message the lead. A Design DA reviews before the owner.
At 200K: push, handoff note, message the lead, stop.

---
## M1 motion engine (branch feat/r1f2-m1, after S1 is merged and the owner OKs M0)
You are builder M1. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md, features/creator-r1-fix2.md (ACs M1.1–M1.5, X1–X5), research/r1-fix2-da.md §3b, the approved M0 clips + their notes, src/engine/export.ts (exportVideo ~958, record, the ladder), src/engine/videoBudget.ts.
You own: src/engine/doc/motion.ts, src/engine/export.ts, src/engine/videoBudget.ts, and the share target video/photo choice in src/creator/share/* (after S5 is merged).
Gate: every ported job exports a seamless loop at both formats (first = last frame, checked), the 24 s worst case ≤15 MB, Personal exports unchanged (qa/same.mjs + qa/exports.mjs), the web WebM fallback labelled, motion frames pass creator-check; clips vs M0 for the Design DA. Push at checkpoints; message the lead.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.

---
## S4 new templates (branch feat/r1f2-s4, after S2 green + the owner retest)
You are builder S4. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Read START.md ("Template quality process"), features/creator-r1-fix2.md (S4, X1–X5), research/r1-fix2-da.md §3 (table), the templates index (4f8ec81) for Customer love, Before/after, Festival + order, Product Reel, and the approved M0 clips.
You own: src/templates/creator/docs/{love,beforeafter,festival,productreel}.json, ≤1 plugin each (chatCard, splitKnob, motif; Product Reel uses the beat engine), qa/factory.mjs (study A §3.2: key frames, slides, webm, contact sheet, report.json).
Gate: creator-check green incl. items and motion frames; diff sheets vs the D-A4 mockups; Design DA; owner review page. Push at checkpoints; message the lead.
Never edit INDEX/NOW/decisions; never merge to main. At 200K: push, handoff note, message the lead, stop.
