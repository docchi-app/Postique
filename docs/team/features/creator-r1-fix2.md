# Creator R1 fix-2 (spec v1)
Status: ready to build · Tier: T2 · Integration branch: `feat/creator-r1-fix2` (from feat/creator-r1 @ 1d24b28; the lead merges slices into it; one main merge after owner OK)
Report to: session_01DKV8rgc1ccZTksvURPNmDq (lead)
Sources: D-076 (owner test "half baked"), D-077 (motion), D-078 (owner answers). Plan DA: da/r1-fix2 `research/r1-fix2-da.md` (issues H1–H12, designs, engine plan). Mockups: `mockups/r1-fix2/` (1-items, 2-words, 3-look, 4-personal-view-pills, 5-share-trust @360x640 + 390x844; `now/` = today's bugs; `motion/restock-9x16-concept.mp4`). Briefs: `research/r1-fix2-briefs.md`.

## Goal
Every Creator template takes several items, has real but controlled text options, more frames, a way back to plain, small format pills, an honest trust line and a short professional motion video. All of this lives in a small template **engine** (D-064 study A, cut to Creator), so the 4 current jobs (ported now) and the 4 new ones (S4, later) all get it.

## Owner decisions (D-078)
1. Items up to 10, shown 1–4 per frame; extra frames are made automatically. 2. Engine + port the 4 first, then the new 4. 3. **No Minimal/Playful now** (later); keep Elegant/Bold; the frame registry opening stays. 4. Kit store excluded from Android backup + the stronger trust line (new APK).
Motion length: single frame → duration = that frame's animation. Several frames in one 9:16 video → per-frame animation × frames, per-frame time shrinking with count (curve below), ≤15 MB. 4:5 carousels: one clip per slide, each a single-frame length; no stitched video.

## Non-goals
Minimal/Playful styles; new frame art beyond tag/roundel/garland ported from `_renderer/frames.js`; Personal-side templates; video slots / background removal (R1.1); the factory tooling (S4); free positions, free colours, font upload.

## Order and ownership (one owner per file; nobody else edits it)
| Slice | Branch | Starts | Owns |
|---|---|---|---|
| S0 contract | feat/r1f2-s0 | first | src/creator/contract.ts, src/engine/seq.ts, src/drafts/codec.ts (+1), src/engine/doc/types.ts (types only), src/creator/contract-ids.json, qa/r1f2-codec.mjs |
| S1 engine | feat/r1f2-s1 | after S0 merge | src/engine/doc/* (except types.ts schema changes → ask lead), src/engine/frames/* (moves frames-creator.ts, frames-paths.ts; adds tag, roundel, garland), src/templates/plugins/*, qa/creator-check.mjs + qa/creator-rules.ts |
| S3 UI | feat/r1f2-s3 | after S0 merge, ∥ S1 | src/ui/Editor.tsx, src/ui/editor-v2.css, src/creator/tools.tsx → src/creator/panels/{items,words,look}.tsx, src/creator/strings-b*.ts, src/i18n.ts |
| S5 fixes | feat/r1f2-s5 | now, ∥ | src/creator/CreatorFeed.tsx, src/creator/KitPage.tsx (price list inline editor reuse), src/creator/share/* + strings-d.ts (trust line), android/app/src/main/AndroidManifest.xml + res/xml/data_extraction_rules.xml + backup_rules.xml, native-api.json (if the APK fingerprint changes) |
| S2a ports | feat/r1f2-s2a | after S1 day-2 push (layers + items) | src/templates/creator/docs/{restock,newin}.json + their plugins; deletes restock.ts, newin.ts after the gate |
| S2b ports | feat/r1f2-s2b | same | src/templates/creator/docs/{offer,prices}.json + plugins; deletes offer*.ts, prices*.ts after the gate |
| M0 motion samples | design/r1f2-motion | now (designer) | docs/team/mockups/r1-fix2/motion/* only |
| M1 motion | feat/r1f2-m1 | after S1 merge + owner OK on M0 | src/engine/doc/motion.ts, src/engine/export.ts (per-format size), src/engine/videoBudget.ts, share target video/photo choice in src/creator/share/* (after S5 merged) |
| S4 new templates | feat/r1f2-s4 | after S2 green + owner retest | 4 docs + ≤1 plugin each + qa/factory.mjs |
Shared hot files (types.ts, render.ts, App.tsx): mount points only, through the lead.

## Cross-cutting MUSTs (carried from creator-r1.md, every slice)
- **X1** (D-070) Every control in the editor sheet and the Items/Words/Look/Share/intake sheets sits properly: no clipping, even 16 px margins, scrollers padded to the edge with a peek, ≥44 px hit targets, nothing overlapping at 360×640 and 390×844, keyboard up and down (viewport cut to 55 %), at every detent, EN + HI. Proof: the qa/sheet-sweep.mjs Creator pass + qa.md "UI polish" on phone-real shots.
- **X2** No invented facts: no sample photos or "Sample" tiles on Creator, no made-up price/date/count; phrase chips are generic true lines only; placeholders look like placeholders (dimmed, italic), never like values.
- **X3** Hindi: Devanagari name → Hindi posts, matras never clipped, 26 px floor at 1080, safe zones per format.
- **X4** Photos, words and kit never leave the device; the counter sends no kit data.
- **X5** Flag off = today's app pixel-identical (qa/same.mjs 0 diffs incl. every Personal seq carousel and the Personal editor at both detents), except AC-S3.4, which deliberately changes the Personal format row (owner point 4); same.mjs shots for that row are re-based and shown to the owner.
- **D-069** Every template output goes through creator-check + diff sheets + Design DA before the owner sees it.

## ACs
**S0 contract**
- S0.1 `SeqSpec.perPage?: number` (undefined = 1 = today). `seqPages`, `slidesOf`, `photoRange`, add/remove use ceil(items / perPage) pages. Personal templates leave it undefined → same.mjs strict 0 diffs.
- S0.2 CreatorState v2: `{ job, fmt, look, type: { pair, size, case, align }, perFrame, show: Record<field, boolean> }`. Items = seq bodies (words `${id}.name|price|note`, one photo slot each). Look.style stays 'elegant'|'bold'.
- S0.3 Codec +1: an R1 draft opens as 1 item (old `name/price/sub/title` → `b1.*`); unit test on real R1 drafts (qa/r1f2-codec.mjs). Ids unchanged; contract-ids.json pins template ids + field keys and fails the build on a change.
- S0.4 Doc types (TemplateDoc schema 1 + `items {min,max,perPage{default,allowed}}`, `type`, `frames` order, `motion`) compile-free stubs so S1/S3 can start in parallel.

**S1 engine**
- S1.1 `compileDoc(doc) → Template` (study §2.1) with the validator; no eval, no URLs; compile once, lay out once per input change, draw per frame (no gradient/measure per frame after the first).
- S1.2 Layers: ground, photo (frame from the registry + auto-mat + sharp), text (role, fitText, meter, markLog), sticker (pill, price pill), shape (rule, leaders), counter, plugin, **items** (`hero|duo|trio|grid4|list` boxes per format from one table).
- S1.3 Text options applied by the engine: 5 type pairs (Classic serif · Modern sans · Hand · Bold display · Mono), each with a Devanagari partner; size S/M/L scales the fit max (floor 26 px); case Aa/AA (Latin only); align start/centre where the layout allows; per-field `show`.
- S1.4 Frame registry: today's 10 + tag, roundel, garland (verbatim from `_renderer/frames.js`); any photo layer can take any frame that passes auto-mat; jobs give a preferred order (≥7 shown per photo job).
- S1.5 creator-check reads docs: every job × 3 kits × formats × items 1/2/3/4/10 × perFrame allowed × type pair × size × Elegant/Bold × long EN (35) / HI (41) names, pairwise-sampled to ≤60 s in CI; the full product nightly/local. Rules = check.js 1:1 (floor, safe zones, text on text, text on photo without pill/shade, covered text, exactly one loud thing per frame, label rule).
- S1.6 Perf: editor redraw p95 with 10 items ≤ today's single-item Restock at 4× CPU throttle.

**S2a/S2b ports** (Restock + New in / Offer + Price list)
- S2.1 Each job is a doc; ids, formats and the 9 format variants unchanged; the Restock ring stamp, Price list menu rows, Offer ticket stub and Offer Reel choreography are plugins (≤150 lines each).
- S2.2 Items per job (default perFrame / allowed): New in 1/[1,2,3,4] (4:5 = carousel of items + How to order; no more 4 reframes of one photo); Restock 1/[1,2,3,4]; Offer 1 hero + up to 3 small items [1,2,3,4]; Price list = rows (items without photos, 8 rows per frame, overflow → frames) + an optional photo band.
- S2.3 A new draft takes up to 3 kit photos as items (createCreatorDraft); no "Sample" slot is ever shown.
- S2.4 At 1 item the post matches the approved D-A4 renders (diff sheets; Design DA signs off) before the old .ts files are deleted. creator-check green.

**S3 UI**
- S3.1 Creator tools = Items · Words · Look (+ Music on Reel). Items panel (mockup 1): item strip with Add item (≤10), long-press reorder, remove, "Per frame 1·2·3·4" (only the allowed ones), undo.
- S3.2 Words panel (mockup 2): Type pairs, Size S/M/L, Aa/AA, align; fields grouped by item ("Item 1 ▾"); per-field show/hide toggles for optional lines; phrase chips in the kit's language (generic, true; from a strings table); fit meter kept; placeholder styled as a placeholder (fixes the Offer "15").
- S3.3 Look panel (mockup 3, without Minimal/Playful): Style Elegant/Bold, Frame (registry, ≥7 per photo job, reason for hidden ones), Colour (tint, mid, deep + paper, ink), Photo size S/M/L. Half detent = one row of sub-tabs as today.
- S3.4 Format row, both sides (mockups 1, 4): small pills 32 px visual / 44 px hit, auto width, label "View". Personal: **Plain · Story · Status · Reels**, Plain on at every open (`safeOn` is no longer persisted; the last preset is). Creator: the real formats of the job (Status 9:16 · Post 4:5 · Reel where it exists) switch the variant being edited, plus a separate "◎ Safe zones" toggle; no Reels preview on a static job.
- S3.5 **Words ✓ / › overlap** (owner, D-078): in the keyboard words bar (`.words.solo`, editor-v2.css ~701–765) the › (wnext) and ✓ (wdone) cells sit in adjacent 44 px columns with 0 gap, so their rings touch/overlap on a phone. Give ≥8 px clear space between every pair of controls in that bar (prev, field, next, done, meter) and keep each ≥44 px. AC at 360×640 and 390×844, keyboard up and down, EN + HI, Personal and Creator, with a long word in the field; checked by an overlap test (bounding boxes of .wprev/.wnext/.wdone/.wstat/the field are pairwise ≥8 px apart) + shots.
- S3.6 Lint "!" badges are never drawn over the frame's loud element (H8). Preview-only chips ("Framed to look sharper", "Add price", "Taking orders?") become HTML overlays ≥12 px that open the right field (H9). The safe-zone hint in the sheet header is not truncated (H11).

**S5 fixes**
- S5.1 Price list card is always in the Creator feed; with no list it shows "Add your prices", which opens the inline list editor (KitPage's PriceLists component reused in a sheet), then the post (H6).
- S5.2 Today skip chip reads "Skip · photo from Sun" (H12).
- S5.3 Share sheet trust line under the number field: "🔒 Saved only on this phone. We never upload your number or share it. It shows only on the posts you share." Placeholder "Your number" (not a sample number). EN + HI.
- S5.4 Android: `postique-kit` excluded from backup (`dataExtractionRules` + `fullBackupContent`; drafts keep backing up); a new APK (lead decides NATIVE_API bump with the fingerprint script).

**M0 motion samples (designer, before M1)**
- M0.1 For each of the 8 templates: mp4 at 9:16 and 4:5, Elegant and Bold (32 clips), on the 3 fake kits incl. Hindi and one ugly photo; 1 item and 3 items; loop seam check (last frame = first); sizes listed. Owner review page with phone-real frames. Design DA before the owner.

**M1 motion engine**
- M1.1 Motion as data per layer: `enter` (rise, fade, pop, wipe, type; stagger), `settle` (the hold pose = the still image), `loop` (kenburns ≤8 %, breathe, drift, twinkle), optional beat `on` cues; defaults per style (Elegant = slow rise + Ken Burns; Bold = pop + stamp punch); templates only override. The still export, thumbs and the checker use the settle pose; creator-check also runs 3 sampled motion frames (no safe-zone or overlap breach mid-motion).
- M1.2 **Length** (owner rule): one frame → its animation, 5 s (enter ≈1.2 s, hold + loop, return to frame 0 so the loop is seamless). n frames in one 9:16 video → per-frame time `T(n)` = 5 s (n ≤ 2), 4 s (3–4), 3 s (5–6), 2.4 s (7–10); total = n × T(n) ≤ 24 s; a 0.3 s cross-cut between frames; frame 0 is the last frame too. 4:5 carousels export one clip per slide at T(1); no stitched video.
- M1.3 Export: `exportVideo` gains a per-format size (1080×1920, 1080×1350) instead of the fixed OUT_W/OUT_H; Personal output unchanged (same.mjs + exports.mjs). Bitrate from videoBudget so every file ≤15 MB (24 s worst case tested).
- M1.4 Share: Status/Story/Reel default to video with "Photo instead"; IG Post defaults to image with "Video"; Save offers both (last used first). Music off by default for static jobs, "Add music" from music/v1; Offer Reel keeps the W2 beat engine. Web: MP4 where the ladder can, else WebM labelled honestly ("WhatsApp may not take this; use Photo"); iOS Safari slow path says "may take ~10 s".
- M1.5 Clips match the owner-approved M0 samples (Design DA).

**S4 new templates (after the owner retest)**: Customer love, Before/after, Festival + order, Product Reel as docs (research/r1-fix2-da.md §3 table), through D-069; they get items, text options, frames and motion from the engine.

## QA (every slice)
qa.md gate; X1 sweep + UI polish at 360×640 + 390×844, keyboard up/down, EN + HI; qa/same.mjs (flag off; S3.4 re-based as noted); creator-check green; diff sheets; shots on `design/r1f2-shots` (one push per slice). One QA suite at a time.

## Check-ins
Reply to the lead's ping in ≤3 lines; message the lead (id above, never "@parent") unasked when done, blocked or waiting. Push only at real checkpoints (D-057). At 200K context: push, write a handoff note on your branch (branch, sha, what's left, how to verify), message the lead, stop.

## Built / Review DA / Decisions / Incidents
(filled at merge)
