# Plan DA: template factory + the next 4 Creator templates (D-092, D-064 amended)
Date 2026-12-21 · Plan DA (no build) · Code read: feat/creator-r1-fix3 @ 625a89b · Briefs: research/shovel-da.md §9.0, 9.2, 9.5, 9.7, 9.8, 9.10 ·
Mockups: design/business-templates (docs/team/mockups/business/templates/index.md, round 2 + fix pass) · Study A: study/template-factory @ 0db56dd ·
Transitions: features/transitions-core.md + da/transitions-core (slices S1–S4).

## 0. The one finding that changes the plan
**The factory core already exists.** fix-2/fix-3 built the first 4 as data: `src/engine/doc/{types,compile,validate,draw,layouts,itemlayout,frames,styles,typeopts,motion}.ts`,
9 JSON docs in `src/templates/creator/docs/`, 20 plugin files in `src/templates/plugins/`, 13 frames in `src/engine/frames/creator.ts` (incl. tag, stamp, roundel, garland).
So "build the factory" is NOT a new engine. It is: (a) take the job's remaining **hand-coded TS** out of the engine (job names in `compile.ts ENGINE_NAME`,
`stubs.ts NAMES`, `jobs.ts make(...)` + `SIGNATURE`, `strings-b3.ts PHRASES`, `copy-b*.ts` samples, `contract.ts JobId/JOB_IDS`, `'cr-prices'` special cases in
`jobs.ts`/`CreatorFeed.tsx`), so a job = data; (b) add the 6 schema/primitive gaps the next 4 hit (§2); (c) a Creator mode for the pixel gate (`qa/same.mjs` today
lists Personal/Home templates only: `harness.ts list()` never draws a `cr-*` doc with creator args, so it would pass vacuously).

"Max 3 pilot ports" therefore means: move New in, Offer, Restock's job TS into JobDoc data, proven byte-identical; Price list stays on its TS job entry
(menu plugin, photo-band default, `'cr-prices'` feed rule; polish builder is fixing its D2 test) until a later round.

## 1. The factory

### 1.1 Data shape (TemplateDoc schema 1 → 1, additive; no old doc changes)
New `src/engine/doc/jobdoc.ts` (types + table loader) — one **JobDoc** per job, JSON in `src/templates/creator/jobs/<job>.json`:
```ts
type JobDoc = {
  schema: 1; id: JobId;                      // pinned in contract-ids.json (lead-only, node qa/r1f2-codec.mjs --write)
  name: [string, string];                    // replaces ENGINE_NAME + stubs NAMES
  formats: Fmt[];                            // first = job id (templateId rule unchanged)
  signature: Partial<Record<FrameId, FrameId>>; // kit signature → this job's frame (was SIGNATURE)
  look: { size: Size; sizeFood?: Size };     // defaults() inputs; style 'elegant', swatch 'tint' stay engine defaults
  nameKeys: string[];                        // card title keys (was make(..., nameKeys))
  phrases?: Record<string, { en: string[]; hi: string[] }>;   // Words "Quick lines" (was PHRASES[job])
  sample: Record<'food' | 'other' | 'hi', Record<string, string>>; // feed-card sample words; `{wa}` `{city}` tokens only (was copy-b*.ts fns)
  day1: Record<'en' | 'hi', Record<string, string>>;           // AC-B5 true-only starter words (may be empty strings)
  unit?: { en: [string, string]; hi: [string, string] };       // Items panel noun ("pair", "review")
};
```
TemplateDoc gains (all optional, old docs unchanged):
| Field | Why (template) | Shape |
|---|---|---|
| `items.photo: 0 \| 1 \| 2` | Before/after pairs | 2 = photos `2i` (before) and `2i+1` (after) of item i; layout table `pair` (§1.2) |
| `items.fields[].key` + `'who' \| 'line'` | Customer love (`line` = one-line caption, `who` = first name or blank, hidden by default), Product Reel benefit words stay shared fields | closed list grows from 3 to 5; codec pin updated by lead |
| photo layer `crop: { top, bottom }` (0–0.3) + `tilt: number` (−4..4°) + `blur?: 'top-line'` | Customer love screenshots (cut header, card tilt, hide name line) | engine crop before frame fit; pure, still |
| `changes?: ChangeDeclDoc[]` (reel916/status916 video only) | Product Reel, Before/after Reel: change points for the TC Schedule | `{ kind: 'photo'\|'frame'\|'text'\|'end'; scope: 'full'\|'local'; at: number /*s, template timing*/; keep: 'must'\|'may'; land?: 'down'\|'beat'; own?: true; per?: 'item' }` — `per:'item'` repeats one decl per filled item |
| `when.date` | Festival: order line only when the user typed a date | `{ date: true }` in `When` |
| `motion.parts[].move` new names | signature moves (D-079) | `type`→ word-by-word rise (NOT letters, fix-pass #3), `draw` (garland/motif line), `sweep` (before/after knob), `drop` (cards settle), `pop` (price spring 1.15×) |
`own: true` = the template animates this change itself (Before/after sweep, Product Reel scallop→bleed opening): the Schedule lands it on the beat but paints NO
transition there (a dissolve on top of a wipe = mush). This flag is not in the TC DA's `ChangeDecl` → interface ask I-1 (§4).

`compile.ts`: reads names from JobDoc; maps `doc.changes` → the Template change-source field TC-S1 defines (I-2); `photo: 2` slots = 2 × items.
`jobs.ts`: `JOBS = { ...fromJobDocs(JOBDOCS), 'cr-prices': PRICES_LEGACY }`. `JOB_IDS` stays a typed literal in `contract.ts` (tsc pin), extended by 4 ids.

### 1.2 Primitives taken from the first 4 (reuse, do not fork)
| Primitive | From | Used by |
|---|---|---|
| Item layouts per count 1–4 (hero/full/side, sbs/rows/bigsmall, hero2/rows/zigzag/stagger, grid/herostrip/offset), `layersOf` | New in / Restock (layouts.ts) | Festival (products in motif), Product Reel status916 still, Customer love (1–2 cards/frame) |
| 13 frames + auto-mat (`NEEDS_SHARP`, `autoFrameDoc`) | all 4 | all; Festival defaults tag/stamp/roundel/garland (exist) |
| Price sticker (`solid`, `loud`), pill sticker, wordmark, cta, counter, rule | New in / Offer | all |
| Ring stamp plugin (`ringStamp`) | Restock | Festival "orders open" seal (optional) |
| Order steps (`orderSteps`) / `cta` + `tailWhen: {kit:'wa'}` | New in | Customer love last slide "Your turn? Order on WhatsApp", Festival tail |
| Type pairs × S/M/L × case × align, 26 px floor (`typeopts.ts`) | all | all (Customer love default pair `hand`, Festival `classic`) |
| Styles elegant/bold tokens | all | all |
| Motion parts `soft/slam/rows/wipe/spin` + Look Motion Calm/Lively/Bold/None | M1 | `wipe`→ Festival motif fallback, `slam`→ Product Reel price on the drop |
| Reel compile (`compileReel`: fixed + items, `b{n}.key`) | Offer Reel | Product Reel, Before/after Reel |
New in the factory (each ≤150 lines, its own file): `pairLayouts.ts` (split / diptych / stacked prints, for `photo: 2`), `chatCard` plugin (Paper card r24,
soft shadow, crop+tilt, used by Customer love), `motifLine` plugin (jharokha/diya/kite line sets lifted from `wave1/festive.ts` as paths, accent 2 px),
`quoteMark` sticker shape (240 px accent “). A plugin used by 2 templates becomes a primitive (study A rule).

### 1.3 Gates
- **G1 same-creator (new `qa/same-creator.mjs` + `qa/same-creator.html`/`.ts`)**: draws every Creator doc variant × kits K1/K2/K3 (qa/creator-kits.ts) ×
  per-frame counts allowed × every layout for that count × frames {signature, first, bleed→auto-mat, garland} × style {elegant, bold} × t ∈ {still, motion 0.4 s,
  1.2 s at Lively} on build A and build B, sha256 of PNG bytes, seeded RNG (same.mjs pattern). Exit 1 on any byte diff in the 9 existing variants. Self-test: a
  1-px change to a doc must be caught (run once with a planted diff, documented in the builder report).
- **G2** `qa/same.mjs` (Personal): 0 carousel/grid/puzzle diffs (factory must not touch Personal).
- **G3** `qa/creator-check.mjs` iterates `JOB_IDS` → picks the 4 new jobs up for free once they are in the table; it must stay ≤ 60 s (today it runs 4 jobs;
  8 jobs may pass the budget → allow ≤ 120 s or shard by job with `JOBS=` env; builder measures and reports).
- **G4** `qa/r1f2-codec.mjs` pin: the 4 new jobs' template ids + field keys written once by the lead.
Pilot order: Restock → Offer → New in (Restock is smallest; New in has the most sample copy). Each pilot is one commit; G1 run after each.

## 2. The next 4

Common to all: `job` ids `cr-reel`, `cr-love`, `cr-ba`, `cr-fest` (pinned, never renamed). Several items (D-076.1), Quick lines on every free-text field
(D-076.2), ≥7 frames offered for photo jobs (validate already enforces), format pills can go back to plain (D-076.4: Look sheet behaviour, generic, no new work),
layout × frame independent per count (D-082), motion plays on any option change (D-082, generic), own signature move + Look Motion row (D-079/80).
Collab label (§9.10) is out of scope here (Collab look is not in R1).

### 2.1 Product Reel (`cr-reel`) — §9.2
- **Formats**: `reel916` (first) + `status916` (still + Status video). No 4:5 (D-090: 4:5 music LATER).
- **Items**: ONE product, its photos (brief: 4–6). Model: `items` = photos of the one product, `photo: 1`, min 1, max 6, no per-item words
  (validate today needs ≥1 item field → allow `fields: []` when the doc has shared fields; F2, tiny). Shared fields: `name`, `price`, `w1..w3` (benefit words, optional,
  hideEmpty), `cta` (from Share target, D-B4 path, not typed). **Several items** for D-076: a second product = a second Reel (Make another); say so in the Items panel caption. → owner Q1.
- **Layouts**: reel916 = one composition (hook arch/scallop → shots → drop → end = hook). status916 still = the 1-photo layouts hero / full / side (reuse).
- **Frames**: scallop, stack, cameo, bleed (mockup) + print, deckle, circle (≥7). Bleed only on sharp photos (auto-mat).
- **Words**: name (Display, ≤2 lines, Hindi 0.9×), price pill visible at frame 0, w1–w3 Quick lines: en "Eggless", "Fresh daily", "Made to order", "Handmade",
  "Small batch"; hi "बिना अंडे", "रोज़ ताज़ा", "ऑर्डर पर बनता है", "हाथ से बना". Generic and true for the category or the user taps none; never a price/size.
- **Motion**: signature = beat cuts + `pop` price on the drop + scallop opening to bleed (`own: true`) on sharp photos; text `type` = whole benefit word rises.
- **Change points** (data, TC Schedule times them, template does NOT): `{photo, full, at: i·0.6, keep: may, land: beat, per: item}` for shots,
  `{text, local, keep: may}` per benefit word, `{frame, full, keep: must, land: down, own: true}` the drop, `{end, full, keep: must, land: down}` return to hook.
  No-music timing (`at`) = 0.6 s per shot (Status default: no song, D-090).
- **Day-1 copy** (AC-B5): name = "" with placeholder "Product name"; price pill shows "Add price" placeholder only in the editor (never exported); w1–w3 empty.
- **Kit data**: wa number (end CTA), handle (DM CTA), logo (drop). None invented when absent: the CTA line hides.
- **Risks**: (R1) owners often have 1 good photo of a product → min 1; alternate beats reframe the same photo 1.0→1.35 (brief §9.2) and TC's repeat-punch covers running out. (R2) Reel text safe zone x ≤ 906 below y 730: price pill at right → creator-check rule exists (safezones). (R3) `own` change unsupported in TC → falls back to a cut; acceptable degraded mode.

### 2.2 Customer love (`cr-love`) — §9.5
- **Formats**: `feed45` (first, 2–5 slides) + `status916`.
- **Items**: screenshots, `photo: 1`, min 1, max 8, perPage default 1, allowed 1–2. Fields: `line` (optional one-line caption, hidden by default), `who` (first name,
  optional, default off). Shared: `head` ("Kind words" + city), `count` (optional, hidden when empty — "12 orders this week" is NEVER prefilled).
- **Layouts**: 1 per frame: card centred (tilt −2°) / card left + caption right (side) / full-height card; 2 per frame: overlapped pair (−2°/+1.5°, mockup) / side by side / stacked. Pair-overlap is a new layout id in the chatCard plugin family (not in layouts.ts).
- **Frames** (= card style): print, stack, deckle (mockup) + scallop, ticket, tag, stamp (≥7). Not offered: cameo/circle/roundel/scallopc (round crops cut the message), bleed, garland.
- **Words**: head Quick lines en "Kind words", "Thank you", "What you said ♡", "Kind words from {city}" (only if kit.city); hi "आपके प्यारे शब्द", "शुक्रिया", "{city} से प्यार" (city only if set). Last slide: "Your turn? Order on WhatsApp" only if kit.wa, else tail hidden (`tailWhen`).
- **Privacy** (D-004, on device): default crop top 12% + bottom 8% (input bar) of every screenshot; `blur: 'top-line'` toggle per card (blurs the first bubble row's
  sender line), no drag box Day 1 → owner Q2. No times or read ticks drawn (fix pass).
- **Motion**: signature `drop` (cards drop and settle one by one, spring); quote mark `pop`.
- **Day-1**: head = "Kind words" / "आपके प्यारे शब्द" (true for any shop), count empty, no invented quote text: the quote IS the user's screenshot.
- **Kit data**: city (optional), wa (tail). **Fixture need**: 3 fake chat screenshots per kit (en, hinglish, hi) with a coloured header band for the privacy AC,
  drawn by a script (no real people's chats) → `qa/fixtures/love/`.
- **Risks**: screenshots are 9:19.5; in a 4:5 card the crop keeps the middle ≈55% — long chats lose words. Card shows top-cropped region (start of the review) by
  default; `focus` not used (faces). Text on a screenshot is not our text: creator-check text rules must skip photo pixels (they already only check marked text).

### 2.3 Before / after (`cr-ba`) — §9.7
- **Formats**: `feed45` (first) + `reel916`. (w1-beforeafter stays as the Personal template; no port.)
- **Items**: pairs, `photo: 2`, min 1, max 4, perPage default 1, allowed 1–2. Fields: `name` (service), `price` (optional). Labels BEFORE/AFTER are shared fields
  with Quick lines (Before/After, Day 1/Day 30, पहले/बाद में) — never typed by default, default "Before"/"After" (true).
- **Layouts** (pair family, `pairLayouts.ts`): split (x 540, 4 px Paper divider), diptych (two framed prints side by side), stacked prints (after over before,
  tilted), and for 2 pairs/frame: two splits stacked, 2×2. feed45 adds an auto "after only" slide per pair? NO (brief slide 2 = full after) → keep as the layout
  `after-hero` option, not an extra slide (slide count must not depend on photos).
- **Frames**: per half: print, deckle, scallop, cameo, stamp, ticket, bleed (split forces bleed halves; other frames apply in diptych/stacked).
- **House grade**: same filter params on both halves (AC-N7) so light differences read as the result.
- **Motion**: signature `sweep` (4 px Paper line + 56 px knob, left→right). Reel: before fills, sweep on the downbeat of bar 2 = change point
  `{frame, full, keep: must, land: down, own: true}`, hold, card y 1300, loop back to before (`{end, full, must, land: down}`). With no music: `at` 1.6 s.
- **Day-1**: labels "Before"/"After", name "" placeholder "Service name", price hidden.
- **Kit data**: none required. **Test data**: the K3 pair in the mockups is ONE recoloured photo (mockup index "MOCK") → owner Q3.
- **Risks**: two photos never aligned (different zoom/angle) → split looks broken; default layout = diptych, split offered (user's choice); smart-crop focus per half.

### 2.4 Festival + order (`cr-fest`) — §9.8
- **Formats**: `feed45` (first) + `status916`.
- **Items**: products, `photo: 1`, min 1, max 4, perPage default 1, allowed 1–4. Fields: name, price (optional). Shared: `greet`, `order` (order line), `date`.
- **Layouts**: the per-count table (layouts.ts) inside the motif window area; 1 = product inside the motif window (tag/stamp/roundel/garland frames ARE the windows).
- **Frames**: tag, stamp, roundel, garland (mockup) + print, scallop, deckle (≥7); garland needs sharp (auto-mat, exists).
- **Words**: greeting = a Quick-lines pick from a **closed festival table** `src/creator/festivals.ts` (name, en/hi greeting, motif set, default look Deep/Paper,
  window of days when it is offered first); the table holds names + greetings only, **no dates** (dates vary by year and lunar calendar → invented-data risk).
  The order line appears only when the user types or picks a date (`when: {date: true}`): "{festival} orders open till {date}" where `{date}` is the user's input (date chips from datecopy: "today", "this Sunday", user-typed). WA number from kit only.
- **Motion**: signature `draw` (motif line draws 1.2 s; brief "shimmer") + greeting `type` (word rise).
- **Day-1**: greeting = the festival the user picks (first chip = nearest from the table window), order line hidden, no date.
- **Kit data**: wa (Label), kind (food → Deep for Diwali evening). Hindi kit → Hindi greeting first.
- **Risks**: festival table correctness (names/greetings only; Design DA checks Hindi spelling); motif line under the 26 px floor? (lines, not text: exempt);
  garland on soft photo (auto-mat exists).

## 3. Acceptance criteria (measurable)
AC-F1 G1 same-creator: 0 byte diffs for the 9 existing variants (full matrix §1.3) between fix-3 integration head and the factory branch, after EACH pilot commit; self-test catches a planted 1-px diff.
AC-F2 G2 same.mjs: 0 carousel/grid/puzzle diffs.
AC-F3 Adding a job touches only: `src/templates/creator/jobs/<job>.json`, its `docs/*.json`, `contract.ts` (`JobId` + `JOB_IDS` literal), `contract-ids.json` (lead). Check: `grep -rnE "'cr-(newin|offer|restock|reel|love|ba|fest)'" src/engine src/creator src/templates/creator --include=*.ts --include=*.tsx` hits only contract.ts and fixtures (cr-prices legacy entry exempt).
AC-F4 validateDoc unit table (new `qa/doc-validate.mjs`, ≥15 cases): rejects photo:2 with a non-pair layout, crop > 0.3, tilt > 4, a change `at` > duration, `own` on a non-video format, unknown move, fit.min < 26, ≥7-frames rule, unknown item field key; accepts all 9 + 8 new docs.
AC-N1 creator-check: all 8 jobs, every option combination × K1/K2/K3 + long names (35-char Latin "Eggless Dark Chocolate Truffle Cake", 40-char Hindi) in every name slot: 0 fails (26 px floor, safe zones incl. Reels right strip, text on text, one loud thing per frame, fit). Runtime reported; ≤ 120 s or sharded.
AC-N2 Options floor per new job: ≥7 frames visible for photo jobs; ≥2 layouts for every allowed per-frame count ≥2; layout × frame: every pair renders (checked by AC-N1 matrix).
AC-N3 AC-B5 invent nothing: an empty Day-1 draft for each new job × K1/K2/K3, exported (not editor), logs NO text containing a digit or ₹ except the kit's own WA number/handle, and no customer name, count, date or price. Script: `qa/day1-true.mjs` over markLog.
AC-N4 Change points: Product Reel (n photos, 3 words) declares ≥ n + 2 changes, exactly one `must+down+own` drop and one `must+down` end; Before/after Reel declares the sweep `must+down+own` + end. With TC S1's `schedule()` on a 120 BPM fixture: every change land within 1 frame of a beat, the `own` changes have `len = 0` (no transition paint). (Runs in TC `qa/trans.mjs` once I-1/I-2 land; until then a unit check on the decl list.)
AC-N5 Still = settle: for every new variant, motion None frame = still render (byte-equal), and t=0 of the video = settle pose (thumbnail never empty).
AC-N6 Privacy: a fixture screenshot with a pure red band in its top 12% and blue in its bottom 8% → 0 pixels within ΔE 10 of red/blue in Customer love output, all layouts/frames.
AC-N7 Before/after: both halves of a pair get identical filter + house-grade params (unit, from the draw log); split divider 4 px Paper at x 540 ±1 on feed45.
AC-N8 Perf: creator-perf draw time per new variant ≤ 1.1 × the median of the first 4 (phone-real CPU ×4 throttle).
AC-N9 D-069 evidence pack: factory renders (contact sheets via existing creator-diff/creator-docs tooling) for the 4 new jobs × K1/K2/K3 (incl. Hindi K3) × the 12-photo UGLY set, plus a profile-grid (3:4 crop) check sheet, on ONE design branch `design/factory-next4`, pushed once.
AC-N10 Editor sheet MUST (D-070): Items/Words/Look sheets for each new job pass qa.md "UI polish" at 360×640 and 390×844, keyboard up/down (Customer love `blur` toggle and Before/after 2-photo item row are new controls).

## 4. Slices (file ownership; never touches TC slices or the polish builder)
**Forbidden to every F slice**: `src/engine/beat/*`, `src/engine/trans/*`, `src/engine/doc/motion.ts`, `src/engine/export.ts`, `src/ui/reels/*`, `src/ui/Editor.tsx`,
`src/ui/LiveCanvas.tsx`, `src/engine/render.ts`, `src/creator/MotionPlay.tsx`, `src/creator/share/*`, `src/creator/tools.tsx`, `src/creator/panels/look.tsx`
(TC S2–S4); the 9 existing `src/templates/creator/docs/*.json`, `src/templates/plugins/*` that exist today, `src/templates/creator/fitspecs.ts`,
`src/engine/doc/layouts.ts` (polish builder: existing layout fixes). A needed change there goes to the lead as an interface ask.

| Slice | Owns | Does | Starts after | Done when |
|---|---|---|---|---|
| **F1 Factory core + gate** (Sonnet high, ≤60K) | NEW `src/engine/doc/jobdoc.ts`, NEW `src/templates/creator/jobs/{newin,offer,restock}.json`, `src/creator/jobs.ts`, `src/engine/doc/compile.ts` (names only), `src/templates/creator/stubs.ts`, `src/creator/strings-b3.ts` (PHRASES → JobDoc), `src/creator/copy-b.ts`, `copy-b2.ts` (samples → JobDoc), `src/creator/CreatorFeed.tsx` (the `'cr-prices'` literal → JobDoc flag), NEW `qa/same-creator.{mjs,html,ts}` | §1.1 JobDoc, 3 pilots (Restock → Offer → New in), G1 tool + self-test | polish builder merged into fix-3 (it may touch copy-b/strings; lead checks its file list) | AC-F1, F2, F3 (for 4 old jobs) |
| **F2 Schema + primitives** (Sonnet high) | `src/engine/doc/{types,validate,draw,itemlayout}.ts` (additive), NEW `src/engine/doc/pairLayouts.ts`, NEW `src/templates/plugins/{chatCard,motifLine,quoteMark}.ts` + `plugins/all.ts` (3 import lines), (crop/tilt done in draw.ts before `drawFrame`; `src/engine/frames/creator.ts` untouched), `src/creator/contract.ts` (ITEM_FIELDS + 4 JobIds), `src/drafts/codec.ts` (photo:2 slots), NEW `qa/doc-validate.mjs`, NEW `src/creator/festivals.ts` | §1.1 table, §1.2 new primitives, `photo: 2` through seq/slots | F1 merged | AC-F4; G1 still 0 diffs |
| **F3 Customer love + Before/after** (Sonnet high) | NEW `jobs/{love,ba}.json`, NEW `docs/{love-feed45,love-status916,ba-feed45,ba-reel916}.json`, NEW `qa/fixtures/love/*` + generator script, `qa/creator-kits.ts` (pair + screenshot photos only), `src/creator/panels/items.tsx` (2-photo row, `blur` toggle), `src/creator/panels/words.tsx` only if a chip rule needs it | §2.2, §2.3 | F2 merged | AC-N1–N3, N5–N7, N10 for these two |
| **F4 Product Reel + Festival** (Sonnet high) | NEW `jobs/{reel,fest}.json`, NEW `docs/{reel-reel916,reel-status916,fest-feed45,fest-status916}.json` | §2.1, §2.4 | F2 merged (‖ F3; no shared files: F4 edits no panel; if it needs one → lead) | AC-N1–N3, N5, N8 for these two |
| **F5 Moves + change wiring** (Sonnet high, small) | NEW `src/engine/doc/moves.ts` (type/draw/sweep/drop/pop poses), `compile.ts` (map `changes` → TC field, one block) | §1.1 moves + changes | TC-S3 merged (it owns motion.ts; I-3) AND F3+F4 | AC-N4 (+ AC-N5 re-run) |
| **F6 Evidence pack** (helper, Haiku/Sonnet, cheap separate session) | `design/factory-next4` branch only | AC-N9 sheets + owner review page; then Design DA → one fix pass → owner review → Review DA (D-069 order) | F5 | AC-N9 |
Order: F1 → F2 → (F3 ‖ F4) → F5 → F6 → Design DA → fix → owner review page → Review DA → merge into the integration branch → owner shots.
`contract-ids.json` pin: lead, once, after F2 (all 8 new template ids) — F slices never write it.

**Interface asks to TC (lead routes before TC-S1/S3 build, they are small):**
- I-1 (S1) `ChangeDecl.own?: true` → Schedule gives `len: 0` and the painter does a hard cut at `land` (the template draws the change). ~5 lines in schedule + painter.
- I-2 (S1) the Template field that carries a change source (name it, e.g. `Template.changes?: ChangeSource`) so F5 maps docs onto it; `per: 'item'` is expanded by compile (F5), not by TC.
- I-3 (S3) `motion.ts`: a move registry (`registerMove(name, poseFn)`), so the 5 new moves live in `moves.ts` and nobody edits motion.ts after S3. If S3 declines: F5 waits for S3 merge and edits motion.ts alone (sequential, not overlapping).
- I-4 (S4) `look.tsx` layout row: pass the doc's layout family (`layoutsFor(per, tall, skip, doc)`), one line, so pair layouts (Before/after) and chatCard layouts (Customer love) show in the Layout row. Without it the row shows photo layouts for a pair job (wrong). If S4 declines: F3 waits for S4 merge and makes the 1-line edit.

## 5. Owner questions (≤4, each with a recommendation)
1. **Product Reel: one product per Reel?** Brief = one product, 3–6 photos; D-076 says "several items". **Recommend:** one product per Reel (a Reel about 3 products reads as a catalogue and loses the hook); "several" = several photos (1–6, 1 photo works with reframes); a second product = "Make another" from the Share sheet.
2. **Customer love privacy control Day 1.** **Recommend:** auto-crop header/input bar (always on) + a per-card "Hide name line" switch; the free drag blur box is LATER (it is free editing and needs a gesture UI on a tilted card).
3. **Before/after test pair.** The mockup K3 pair is one photo recoloured. **Recommend:** the lead buys/finds 2 CC0 real before/after pairs (salon, cleaning) for QA and the owner review; if none in 1 day, the owner shoots one pair on a phone. No ship on the mock.
4. **Festival dates.** **Recommend:** the app never prints a festival date it computed; the festival table holds names + greetings + a rough "offer first" month window only, and the order date is always the user's (date chips). Confirms AC-B5 over convenience.

## 6. Round 2 (adversarial re-read, fixes applied above)
- "Factory = new engine" assumption was wrong (it exists) → plan re-scoped to JobDoc + gaps + Creator pixel gate (§0). Without G1 creator mode the "pixel-equal" promise was vacuous (same.mjs never draws `cr-*`).
- Pilot count: 4 old jobs but max 3 → Price list stays legacy (it has the most special code and is in the polish builder's D2 work); AC-F3 grep exempts it.
- Slice overlap: first draft had F2 editing `layouts.ts` for pair layouts and `look.tsx` for the row → both belong to others (polish / TC-S4): moved to NEW `pairLayouts.ts` + ask I-4. `motion.ts` (TC-S3) → NEW `moves.ts` + ask I-3. `copy-b*.ts` / `strings-b3.ts` may be touched by polish → F1 gated on polish merge.
- Product Reel min photos: "4–6" makes a 1-photo shop unable to post → min 1 with reframes (TC repeat-punch covers it).
- Double transition at a template's own reveal (sweep / scallop opening) → `own` flag (I-1); degraded mode documented.
- AC-B5: first draft prefilled "12 orders this week" and festival dates → removed; AC-N3 tests it on export, not the editor (placeholders allowed only in the editor).
- Festival slide count must not depend on typed words (compile rule `tailWhen` comment) → "after-only" slide for Before/after made a layout, not a page.
- D-069 not skipped: the factory replaces hand mockups with real-engine sheets (F6) but Design DA, owner review page and Review DA all stay, in order.
- creator-check runtime: 8 jobs may double the 60 s budget → AC-N1 allows 120 s or sharding; builder reports.
- Budget: F1–F5 ≈ 5 Sonnet builders × ≤60K + F6 helper; each child ≤200K and hands off at 30 min / 80K (D-082).
