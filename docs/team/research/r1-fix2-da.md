# Creator R1 fix-2: Plan DA
Plan DA for "R1 fix-2" (owner phone test of feat/creator-r1 @ 1d24b28 said "half baked", D-076). Branch da/r1-fix2. Report to: session_01DKV8rgc1ccZTksvURPNmDq.
Evidence: app run on 1d24b28 (vite dev, `postique.dev.creator=1`, Playwright Chromium 360×640 + 390×844, keyboard = viewport cut to 55 %). Shots of today's app are in `mockups/r1-fix2/now/e*.png`. The proposed screens are `mockups/r1-fix2/[1-5]-*-{360x640,390x844}.png`, made from `mock.html` and re-shot with `shoot.mjs`.

> Round 3 (D-078, final): the owner said yes to items and to engine-then-new-4. Minimal/Playful are NOT now (later). Amended: backup stays as today (exclusion LATER, no new APK); trust line = "Saved only in Postique on this phone. We never upload your number or share it. It shows only on the posts you share." Motion length per the owner rule. The spec is `features/creator-r1-fix2.md`, the briefs are `research/r1-fix2-briefs.md`.

## TL;DR
- Root cause: the 4 jobs are ~2.5K lines of hand-drawn, single-photo, fixed-field templates. Every owner point (items, text, frames, styles) has to be added 4 times now and 8 times later. So **fix-2 = land a small engine first** and move the 4 jobs onto it. Items, text options, frames and styles then live in the engine, and every template gets them (owner point 8).
- The engine is study A's TemplateDoc (0db56dd), cut down to what Creator needs, plus **items**. Items reuse today's `defineSeq` (add and remove body slides, per-body words `${id}.${key}`, per-body photo slots), with one new knob: `perPage`, the number of items on each frame.
- The two UI bugs that need no engine (the format row has no way back to plain, the pills are too big) and the share trust line go into one small UI slice that runs in parallel.
- Ship order: S0 contract → (S1 engine ∥ S3 UI ∥ S5 fixes) → S2 ports → owner retest → S4 four new templates through the factory. About 4–5 working days with 3 parallel Sonnet builders to the owner retest; S4 +3–4 days.

## 1. Half-baked issues found (ranked)
**BLOCKING**
| # | Issue | Evidence |
|---|---|---|
| H1 | One item only. New in and Restock have `slots: 1` ("Add 1/1"). The 4:5 New in carousel shows the same photo reframed 4 times. You can't add a second product to any job. | e1, e4 |
| H2 | Offer has 3 slots, but the kit's 3 photos fill only 1. Slots 2–3 show **"Sample"** tiles in a shop post: fake data (X2). | e2 |
| H3 | Words = fixed fields only. There's no type, size, case, alignment, show/hide or phrase help (Personal has a Type tool, Creator has none). On Offer, the *placeholder* "15" in "Offer %" looks like a typed value while the post says "Add your offer": the fields and the post disagree. | e3 |
| H4 | "Preview as Story/Status/Reels" has **no Off state** on either side. The only way back is to tap the lit pill again (hidden), and the choice is *saved* (`saveSafe`), so every story opens with the overlay. | e5, e6 |
| H5 | On Creator the row is the wrong control. Restock and New in have a real 4:5 variant that can't be seen or edited in the editor, yet "Share → Instagram Post" exports it. A static Restock offers a "Reels" preview. | e4, e5 |
| H6 | Price list can't be found. Its card is hidden until a price list exists, and the only place to make one is Settings › Your shop › Price lists. The feed says "Creator 3". | e7 |

**SHOULD**
| # | Issue |
|---|---|
| H7 | The format row is 44 px tall, full width, 3 boxes. At 360×640 the 9:16 post is ~150 px wide and half-detent Words shows **one** field. (Owner point 5.) |
| H8 | The orange lint "!" badge is drawn on the Restock stamp and covers the loud word ("BAC!"). Lint badges must never sit on the post's loud element. |
| H9 | Preview-only chips ("Framed to look sharper", "+ Add price", "Taking orders?") render at ~5–7 px on screen. They're unreadable and don't look tappable. Make them editor overlays (HTML, ≥12 px, tappable → open the right field) instead of canvas text. |
| H10 | Share: no trust line. The number placeholder "98765 43210" reads like a real number. The copy says where the number goes but not where it's kept. (Owner point 6.) |
| H11 | Personal story: the safe-zone hint in the sheet header is cut off ("Preview only,…"), and the "Sample photos" pill overlaps the "PROFILE & PROGRESS BAR" band. |
| H12 | Today card skip chip "Sun · Skip" reads as a broken label. Write "Skip · photo from Sun". |

**NIT**: the Look sub-tab "Colours" is cut at 360 (a scroller, but there's no visible peek pad); New in's scallop on a dark photo reads as a black ring (needs the Design DA to look); the "Twelve frames, one …" title truncates.
Not re-tested (no device): the Android share-in/out flows and the Reel audio. They're covered by D-073 and the owner test sheet C/D.

## 2. Design per owner point (all engine-level defaults)
1. **Items (multi-item)** (mockup 1). An *item* is {photo, name, price?, note?}. The Items tab replaces Photos on Creator posts: a strip of items + **Add item** (max 10), long-press to reorder, swipe-up on an item to remove it. **Per frame 1 · 2 · 3 · 4** sets the layout (1 = hero, 2 = duo, 3 = trio, 4 = grid). Items past one frame flow to the next frame: a 4:5 post becomes a carousel, Status sends every frame (the Price list overflow rule, generalised). Each job sets its default and maximum per frame (Offer is 1 hero + up to 3 small items). A new draft pulls up to 3 kit photos as items, so the 3 setup photos are used and there are **no "Sample" tiles on Creator**.
2. **Words with controlled options** (mockup 2). These are post-level, from closed lists:
   - **Type**: 5 pairs (Classic serif · Modern sans · Hand · Bold display · Mono), each with a Devanagari partner.
   - **Size**: S / M / L. This is a scale on the fit maximum; fitText still steps down, and there's a 26 px floor.
   - **Case**: Aa / AA (Latin only).
   - **Align**: start / centre, where the layout allows.
   Per field:
   - A **show/hide toggle** for optional lines (price, note, city, CTA).
   - **Phrase chips**: true, generic lines in the kit's language ("Back in stock", "Fresh batch today", "Only a few left"). Never a price, date or count (X2).
   - The fit meter stays.
   Words are grouped by item ("Item 1 ▾") so the list stays short. A placeholder is shown dimmed and italic, never like a value (H3).
3. **More frames and styles** (mockup 3).
   - **Frames**: the engine has one frame registry (today's 10 + `tag`, `roundel`, `garland`, already drawn in `_renderer/frames.js`). Any photo slot may take any frame that passes auto-mat and the checker. Jobs give a *preferred order*, not a whitelist, so every job offers ~8 frames instead of 3–4.
   - **Styles**: 2 → 4 (Elegant · Bold · **Minimal** · **Playful**). A style is a token set (type pair default, ground swatch, ornament density, rule weight). Minimal = no ornament, sans, hairlines. Playful = hand type, tilted prints, tape. Colour swatches gain paper (cream) and ink (near-black) next to tint / mid / deep. Photo size S/M/L stays.
   - New art (Minimal / Playful tokens, the 3 ported frames) goes through the D-069 quality process: designer → Design DA. The engine work doesn't wait for it.
4. **Way back to plain** (mockups 1, 4). Personal: **View: Plain · Story · Status · Reels**, with Plain on by default *every time the editor opens* (stop persisting `safeOn`). Creator: the row shows the post's **real formats** (Status 9:16 · Post 4:5; Offer adds Reel) and switches the variant being edited, plus a separate **◎ Safe zones** toggle. Plain is always one tap away.
5. **Small pills** (mockups 1, 4). 32 px visual / 44 px hit (`::after` inset), auto width, left-aligned row, label "View". This frees ~12 px of height and the 3 full-width boxes. Mockup PNGs at 360×640 and 390×844 (@2x): `1-items`, `4-personal-view-pills`.
6. **Share trust line** (mockup 5). Under the number field: "🔒 Saved only on this phone. We never upload your number or share it. It shows only on the posts you share." (with the kit kept out of Android backup, the lead default under Q4) Placeholder: "Your number". This is honest: the counter (src/usage/queue.ts) sends template counts only, and the number lives in the `postique-kit` IndexedDB. Caveat: `android:allowBackup="true"`, so Android's own Google backup may copy app data. So the line says "we never upload", not "never leaves the phone" (see Q4).
7. The issue list is in §1.
8. The engine is in §3.

## 3. Engine plan (D-064, study A 0db56dd, cut to Creator)
**What lands now (P0 + a Creator P1, not the Personal factory):**
- `src/engine/doc/types.ts`: TemplateDoc schema 1 (study §2.2) + **`items`**: `{ min, max, perPage: {default, allowed[]}, fields: Field[] /* per item: name, price, note */, photo: 1 }`, **`type`** (pair, size, case, align, from closed lists), `look` (style tokens), and `frames` (preferred order). No eval, no URLs.
- `validate.ts`, `compile.ts` → a normal `Template` (same id, fields, seq, layouts). Items compile to a `SeqSpec`: head (cover) / body (one per item) / tail (How to order, etc.). **The engine change**: `SeqSpec.perPage?: number` (default 1 = today's behaviour) packs N bodies per page. `seqPages`/`slidesOf` group bodies by page; only seq.ts changes, and Personal's carousels keep `perPage` undefined → identical (`same.mjs`).
- Layers (Creator subset): ground, photo (frame from the registry + auto-mat), text (role + fitText + markLog), sticker (pill, price pill), shape (rule, dot leaders), counter, plugin. **Item layouts** are a layer `{k:'items', layout: 'hero'|'duo'|'trio'|'grid4'|'list'}` with boxes per format from one table, so every template gets 1–4 per frame for free.
- Plugins (code, ≤150 lines each, Review DA): `ringStamp` (Restock), `menuRows` (Price list leaders + tabular ₹), `ticketStub` (Offer), `beatOffer` (Offer Reel choreography stays on the W2 beat engine).
- The frame registry moves to `src/engine/frames/` (frames-creator.ts + tag, roundel, garland). Style tokens live in `src/engine/doc/styles.ts`.
- One generic Creator tools panel reads the doc (Items / Words / Look). tools.tsx stops knowing the jobs.

**The 4 current templates: PORT, don't keep.** Keeping them means adding items and type to 2.5K lines of bespoke code (it would be rewritten anyway), and point 8 says every template must get the features. Draft safety:
- Ids stay (`cr-newin`, `cr-restock-feed45`…).
- A contract file pins field keys.
- Codec +1 maps the old single-item fields (`name`, `price`, `sub`) to item 1 (`b1.name`…).
- Old drafts open with 1 item.
- The old code is deleted only after the doc version passes creator-check + the diff sheets against the D-A4 mockups at 1 item (visual near-parity, judged by the Design DA; not pixel parity, because the behaviour changes on purpose).

**The 4 approved new templates come from docs** (mockups 4f8ec81 `templates/index.md`):
| Template | Items | Plugin | Notes |
|---|---|---|---|
| Customer love | items = quotes (text-only item, no photo), perPage 2 | `chatCard` | cover quote → cards → "Your turn?"; order count hidden when empty |
| Before / after | items = pairs (2 photos per item) | `splitKnob` | layouts split · diptych · prints; Reel wipe via `beat.choreo` |
| Festival + order | items 1–4 | `motif` (gift tag, postmark, rangoli) | frames tag · stamp · roundel · garland; deep ground for evening |
| Product Reel | items = shots (1 per beat) | none (beat engine) | frame 0 = name + price on ≥60 % shade; the end equals frame 0 |
Each goes through D-069: doc → `qa/factory.mjs`-style render + creator-check → Design DA → owner shots. The factory tooling (study P2) is in S4.

## 3b. Motion export for every template (D-077, owner addendum)
Owner: every static template (e.g. Restock) also exports a short, small, professional **motion video**, not a slideshow.
- **Length reading** (owner Q4): one seamless **5 s loop** (4–6 s range; WhatsApp Status and IG Story replay it, a Reel loops it). Not 3–4 s per item or per slide. With several frames, items enter in turn inside the same 5–6 s (≤8 s at 10 items); it is never 5 s × frames. Concept: `mockups/r1-fix2/motion/restock-9x16-concept.mp4` (CSS concept, 5 s, 180 KB; real art comes in M0).
- **Engine level, as data.** Every doc layer may carry `enter` (rise, fade, pop, wipe, type; with stagger), `settle` (the hold pose = the still image), `loop` (kenburns ≤8 %, breathe, drift, twinkle) and optional `on` beat cues (study §2.2 Enter/Loop/Cue). The defaults come per **style** (Elegant = slow rise + Ken Burns; Bold = pop + stamp punch; Minimal = fade only; Playful = drop + tilt). Templates only override. Loop rule: frame N equals frame 0 (the end fades back to the start pose, checked).
- **The still image = the settle pose** (t = settle), so the image export, thumbs and the checker are unchanged. The checker runs on the settle frame plus 3 sampled motion frames (nothing enters a safe zone or overlaps mid-motion).
- **Export path**: reuse `exportVideo` (export.ts:958, `renderFrame(c, input, t)`, encoder ladder + slow path, `videoBudget.ts` ≤15 MB), so a 5 s 1080p clip is ~2–4 MB. Two gaps to build:
  - (a) export.ts hard-codes 1080×1920 (`OUT_W/OUT_H`); the 4:5 video needs 1080×1350 per format.
  - (b) Creator jobs today set `duration: 6` but draw with no motion.
- **Music** is optional: off by default for static posts; "Add music" uses music/v1 (Offer Reel keeps the W2 beat engine), and the B-038 guard holds.
- **Targets**:
  - Status, Story and Reel get a video by default. The image stays one tap away ("Photo instead").
  - IG Post gets the image by default, with a video option.
  - Save offers both, defaulting to the last one used.
- **Web vs app**: the app (WebView) uses WebCodecs MP4. The web uses the same ladder: MP4 where WebCodecs/MediaRecorder-MP4 exists, otherwise WebM (Chrome desktop), which WhatsApp may refuse. The Share sheet labels this honestly and offers the image. iOS Safari can export only on the slow path; state "may take ~10 s".
- **Approval first (D-069)**: slice **M0**, by the designer: for each of the 8 templates, rendered mp4s at 9:16 and 4:5, Elegant and Bold (32 clips) + phone-real frames + the loop check. Then Design DA, then the owner review page, then build. M0 runs alongside S0–S2 and doesn't block the fix-2 retest of items/words/look.

## 4. Build slices (Sonnet builders; file ownership; ACs)
| Slice | Owner files | Starts |
|---|---|---|
| **S0 contract** (lead-merged, ~0.5 d) | contract.ts (CreatorState v2: `items` via seq, `type`, Look v2), engine/doc/types.ts stubs, seq.ts `perPage`, codec +1 migration, the contract-ids file | first |
| **S1 engine** (~2 d) | src/engine/doc/*, src/engine/frames/*, plugins dir, qa/creator-check.mjs → reads docs | after S0 |
| **S2a ports: Restock + New in** / **S2b ports: Offer + Price list** (~2 d, 2 builders) | src/templates/creator/docs/*.json + plugins; delete the old files after the gate | after S1's first layer set (day 2) |
| **S3 UI** (~2 d) | Editor.tsx format row + mount points, creator/tools.tsx → generic Items/Words/Look panels, words.tsx, share sheet strings + trust line, editor-v2.css | after S0, ∥ S1 |
| **S5 fixes** (~1 d) | CreatorFeed (H6 Price list card "Add your prices" opens an inline list editor; H12), lint badge placement (H8), preview chips → HTML overlays (H9), H11 | now, ∥ |
| **M0 motion samples** (designer, ~1.5 d) | mockups only: 32 mp4s + review page | now, ∥ S0 |
| **M1 motion engine** (~2 d, after S1 + owner OK on M0) | engine/doc enter/settle/loop/cue + style motion defaults; export.ts per-format size; share sheet video/photo choice; checker motion frames | after S1 |
| **S4 new templates** (~3–4 d) | 4 docs + 3 plugins + qa/factory.mjs | after S2 green + owner retest |

**ACs (every slice also keeps X1–X5 from creator-r1.md):**
- AC1 Items: add, remove and reorder 1–10 items on every Creator job. Per frame 1/2/3/4 where the job allows. Overflow makes extra frames. Status shares every frame. Undo works.
- AC2 A new Creator draft fills items from the kit photos (≤3). No "Sample" tile or sample photo is ever shown or exported on Creator.
- AC3 Words: Type 5 pairs × Size S/M/L × Case × Align, per-field show/hide, phrase chips in the kit's language. creator-check is green on every combination × 3 kits × formats × item counts 1/2/3/4/10 × long EN/HI names (≤60 s budget: sample, don't take the full product).
- AC4 Frames: every photo job offers ≥7 frames from the registry; auto-mat is honoured. Styles: 4, each with its token set.
- AC5 Personal: View row Plain · Story · Status · Reels, Plain on at every open, small pills (32 px visual / 44 px hit). Creator: real format switch + Safe zones toggle. The Reels preview only on Reel variants.
- AC6 Share trust line as written in §2.6; the placeholder is not a number.
- AC7 Old R1 drafts open unchanged as 1 item (codec test). Flag off = `same.mjs` 0 diffs (Personal carousels with `perPage` undefined).
- AC9 Motion: every Creator template exports a ≤6 s seamless loop (≤8 s at 10 items) at 9:16 and 4:5, ≤15 MB (typ. ≤4 MB), first frame = last frame, still image = settle pose. Status/Story/Reel default to video with "Photo instead". The web WebM fallback is labelled. Matches the owner-approved M0 clips (Design DA).
- AC8 Perf: the editor redraw p95 with 10 items is ≤ today's single-item Restock at 4× CPU throttle; the feed thumbs budget holds.

## 5. Risks
- R1 `seq.ts perPage` touches the Personal carousels. Mitigation: default undefined + same.mjs strict on every seq template.
- R2 The ports lose design detail. Mitigation: diff sheets against D-A4 at 1 item, and the Design DA signs off before the old code is deleted.
- R3 Combinatorial checker time. Mitigation: pairwise sampling + the full run nightly only.
- R4 New styles/frames need design (D-069). Mitigation: the engine ships with Elegant/Bold + the existing frames unlocked; Minimal/Playful + tag/roundel/garland land when the Design DA passes.
- R5 Draft migration on the owner's phone. Mitigation: codec test with real R1 drafts exported from the test APK.
- R6 Scope creep toward free editing. Mitigation: every option is a closed list; no positions, no free colours, no font upload.

## 6. Owner questions (≤4, each with a recommendation)
1. **Items**: one post holds up to 10 products, shown 1, 2, 3 or 4 per frame, with extra frames added by themselves. *Rec: yes.*
2. **Order**: fix the 4 templates on the new engine first (owner retest in ~4–5 days), then the 4 new templates from it (~3–4 days more), rather than all 8 at once. *Rec: yes, the 4 first.*
3. **Styles**: add Minimal and Playful (designer round first), and open every frame to every template (~8 per job). *Rec: yes; until the designer round passes, ship with Elegant/Bold + all existing frames.*
4. **Motion length**: each post's video is one seamless ~5 s loop (4–6 s; up to 8 s with many items), not 3–4 s per item or slide. *Rec: yes, 5 s loop; the concept mp4 shows it.*
(Lead default, no owner Q: exclude the kit store from Android backup (dataExtractionRules) and use the stronger trust line "Saved only on this phone. We never upload or share it." Drafts keep backing up.)

## 7. Estimate
S0 0.5 d → S1 2 d ∥ S3 2 d ∥ S5 1 d ∥ M0 1.5 d → S2 2 d (2 builders) → Review DA 0.5 d → owner retest ≈ **4.5–5 days** (images; M0 clips shown at the same review). M1 motion +2 d (overlaps S2 once M0 is approved) → retest with video ≈ **6–7 days**. S4 + factory tooling ≈ 3–4 days after that (the new 4 get motion for free).

## Self-critique (round 1, applied)
- "Port all 4" risks losing the approved look. Kept, with the gate added (Design DA diff at 1 item before deletion). The alternative (bolting features onto the old code ×4) fails point 8.
- I first wrote "never leaves your phone" for the trust line. That is not true with `allowBackup=true`, so the wording was changed and Q4 added.
- The mockup first said "2 frames" with 3 items per frame. Fixed: the counts are internally consistent now.
- Items as a new structure would fork the editor's words/photos UI. Reusing seq bodies + `perPage` keeps one model for both sides (the editor's +/− slide code already exists).
- Round 2 (D-077): motion lives on the same layers (settle = the still image), so it adds no second template model, and the checker/still path is unchanged. Risk: the motion art needs design too (M0); the 4:5 video needs an export.ts size change (it is shared with Personal; same.mjs covers it).
- Not verified: on-device share flows and Reel audio (no device). Hindi was not re-run this round; X3 stays in every AC.
