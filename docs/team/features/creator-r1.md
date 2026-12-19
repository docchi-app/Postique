# Creator R1 (build of "the shovel", D-063..D-071)
Status: building (spec v3 = final after Plan DA r1 + r1b + r2, da/creator-r1 0e67a7f) · Tier: T2 · Integration branch: feat/creator-r1
Report to: session_01DKV8rgc1ccZTksvURPNmDq (lead #14)

## Goal
The Creator side of Home becomes a shop/creator workspace: set up in ~25 s (name + 3 photos), every card renders with the user's own kit and photos,
4 hand-made shop templates (New in, Offer, Restock, Price list) with controlled Look options, and Share by target (Status / IG post / Story / Reel / Save) with a ready caption, plus Share → Postique from any Android app.

## Sources (read only what your slice needs)
- Decisions D-063..D-071 (decisions.md). Plan: research/shovel-da.md §9 (briefs), §10 (Today), §11, §12. Plan DA: da/creator-r1 `research/creator-r1-da.md` (r1, addendum r1b, round 2).
- Screens (owner-approved, page SR5HqjvvNK4kAZazSuGw32): design/creator-screens 4d40744 `docs/team/mockups/business/screens2/` (index.md: screens 01–43, boards 1–8).
- Templates (owner-approved): design/business-templates 4f8ec81 `docs/team/mockups/business/templates/` (index.md "Round 2 fix pass", "Controlled options", "The eight templates"; kits.md; `_renderer/frames.js`, `draw.js`, `check.js`, `reelcheck.js`, `fonts.local.css`).
- App: architecture.md, design-system.md, qa.md ("UI polish"), features/editor-v2.md, b041-sheet-touch.md, native-save.md, drafts.md, android-back.md, ota-updates.md.

## Non-goals (R1)
Video in any slot, background removal (R1.1 = NATIVE_API 5). Personal templates/twins (D-066). Product DB, gallery permission. Template factory (D-064). Trending (OFF, D-050). Pro/payments. PWA share_target, Today notifications, several kits, logo beyond one image, Price list on 2 slides (all LATER → backlog). Reels engine B-056 (own spec; R1 Offer Reel uses today's W2 beat engine + music/v1). B5 templates + Brand deal, B6 counter fields (wave 2).

## Builders, order, critical path (≈12–13 working days: B0 → C frames → B templates → checker/diff)
| Builder | Branch | Starts | Owns |
|---|---|---|---|
| N (D-native) | feat/creator-sharekit | now, from main | ShareKitPlugin (in + out), activity-alias, src/platform/shareKit.ts + web stand-in, native-api.json → 4, android/ci/sharein.sh in android.yml. Merges to main FIRST with the flag off (≈2 days) → APK to owner's S24 in week 1 → lead dispatches pages.yml once with ota_flag=none. |
| C (contract + core) | feat/creator-r1 (C pushes B0 there first) | now | B0 contract (all seams below, with stubs) → then frames-creator.ts, fonts, oklch/themeOf, ring slice-warp, fitText, markLog, qa/creator-check.mjs, diff sheets. ≈day 5. |
| A (kit, setup, Home, Today) | feat/creator-r1-a | after B0 push | src/creator/kit store + setup + colour-from-photos + today, Home Creator branch, homeSplit, Settings kit row, `<CreatorFirstRun/>`. |
| B (templates + Look) | feat/creator-r1-b | after B0 push | src/templates/creator/* (4 jobs, 9 format variants), Look panel via `creatorTools(d)`, `wordsMeter(d,key)` mount. ≈8–9 days. |
| D (share) | feat/creator-r1-d | after B0 push + N's JS API | Share sheet by target via `ctaFor(d)`, caption, ask-once, `shareRender`, `<ShareIntake/>` intake sheet (17/18/20). |

Builders don't edit types.ts, render.ts, codec.ts, App.tsx, Editor.tsx or i18n.ts beyond the B0 mount points/stubs; strings go in src/creator/strings-{a,b,c,d}.ts. The lead merges A/B/D into feat/creator-r1; one main merge at the end (after owner OK on shots).

## B0 contract (builder C, first push on feat/creator-r1; Plan DA draft + round-2 seams)
`src/creator/contract.ts`: Fmt ('feed45'|'status916'|'reel916'|'story916'), JobId (cr-newin, cr-offer, cr-restock, cr-prices), FrameId, Swatch, Look {style, size, frame, swatch}, KitColour, Kit (v1: name, kind, lang, colour, colourAuto, signature, wa?{number, app wa|wab|both}, handle?, city?, logoId?, priceLists ≤3 × ≤36 items, photoIds), Job {id, formats, templateOf, options {sizes, frames, needsSharp}, defaults(kit)}, CreatorDraw {kit, look, fmt, sharp[]}, Mark/markLog, KitStore, useKit, shareRender(draftId, fmt). Plus the seven seams:
1. `drawFrame(ctx, id, box, o:{size, theme, photo, sharp}) → {clip: Path2D, inner: Box, marks: Mark[]}` (C owns; stub draws a plain rect).
2. `src/creator/oklch.ts` + `themeOf(kit, look) → {bg, ground, mat, ink, acc}` (C owns; A consumes).
3. `fitText(ctx, s, box, {lines, min, maxH}) → {size, lines, state: 'fits'|'smaller'|'long'}` (C owns, port of draw.js data-fit) + `wordsMeter(d, key)` mount in Editor.tsx (B owns).
4. `createCreatorDraft({job, fmt, photos, look?}) → draftId` (one implementation; A's Today and D's intake both call it).
5. Live kit: drafts read the live kit at render time (the number given later re-renders the post); "Saved ✓" snaps are not re-made; deleted kit → neutral kit, no crash.
6. Watermark: render/export forces `watermark=false` whenever `creator` is set (D-063: no Postique watermark on Creator posts).
7. `creatorR1()` in shellFlags.ts (`postique.dev.creator`, like shellFlags.ts:9); every builder gates on it.

DrawArgs and RenderInput gain `creator?: CreatorDraw`; draft state gains `creator?: {job, fmt, look}` (codec +1, old drafts decode unchanged). Mount points, one owner each: Editor.tsx `creatorTools(d)` (B), `ctaFor(d)` (D), `wordsMeter(d,key)` (B); App.tsx `<CreatorFirstRun/>` (A), `<ShareIntake/>` (D). The 4 job ids are registered with stub templates that draw a labelled box per format.

## Cross-cutting MUSTs (every builder)
X1 (D-070, owner) Editor sheet layout perfect: every control in the editor bottom sheet and the Look / Words / Photos / Share / intake sheets sits properly. No clipping. Even margins (16 px sheet padding, scrollers padded to the edge with a peek). ≥44 px targets. Nothing overlaps at 360×640 and 390×844, keyboard up and down, at every detent. Proof: qa/sheet-sweep.mjs extended to 360×640 + a keyboard pass (viewport cut to 55 %) + the Creator tools, then qa.md "UI polish" + audit-ui on phone-real shots, EN + HI, before the owner sees anything.
X2 No invented facts on screen or in captions (screens2 "Rules kept"): day 1 = name, photos, neutral lines; missing facts collapse or show as an add pill.
X3 Hindi: Devanagari name → Hindi posts, matras never clipped, 26 px floor at 1080, safe zones per format (templates index numbers).
X4 Photos, words, kit never leave the device (D-042).
X5 Flag off = today's app pixel-identical: creator templates registered but not in homeSplit lists; no FACES/index.html font change while off; activity-alias disabled while off; qa/same.mjs on the flag-off build incl. the Personal editor at both detents → 0 diffs.

## N: ShareKit native (feat/creator-sharekit, NATIVE_API 4, D-071)
AC-N1 In: `<activity-alias android:enabled="false">` → MainActivity, intent-filter SEND + SEND_MULTIPLE image/*; enabled/disabled from JS (`setComponentEnabledSetting`) to match `creatorR1()`.
AC-N2 Handle in `load()` (cold) and `handleOnNewIntent()` (warm), NotifyPlugin pattern (NotifyPlugin.java:33-60); read EXTRA_STREAM via ClipData; copy on a background thread with a timeout to `cache/in/<uuid>.jpg` (not FileProvider `out/`): HEIC/HEIF decode, EXIF rotation, 2048 px long side, JPEG q90, max 10 (toast beyond); `setAction(ACTION_MAIN)` after consuming.
AC-N3 `getPending()` (persisted list in cache/in until `ack(id)`) is the source of truth; the `shared` event is only a nudge, ids deduped. Survives an OTA bundle swap/reload on cold start and process death (no duplicate intake, no crash).
AC-N4 Out: `<queries>` for com.whatsapp, com.whatsapp.w4b, com.instagram.android; `installed() → {wa, wab, ig}`; `shareTo({files, pkg, text})` with setPackage + FileProvider grant + EXTRA_TEXT; Instagram Story via `com.instagram.share.ADD_TO_STORY`, feed via setPackage; missing package or throw → system chooser.
AC-N5 JS wrapper src/platform/shareKit.ts + web stand-in in the vite alias list (vite.config.ts:92-99); JS reads files via `fetch(Capacitor.convertFileSrc(uri))`. Shared video → toast (R1 is photo-only).
AC-N6 native-api.json → 4 with the fingerprint updated (`--update`). android/ci/sharein.sh (am start SEND 1 and 3 images, cold + warm, process death, HEIC) runs inside the existing android.yml (no new workflow). Flag off: the app behaves exactly as today.
AC-N7 Back: Share from WhatsApp opens Postique (singleTask). Back closes the intake sheet first, then follows today's root rule (android-back.md).

## A: kit, setup, Creator Home, Today
AC-A1 First run on Creator: the song-card slot shows "Who's this for? Personal · Creator" once (screen 01). Creator → the card grows into the name field (02). Kind is guessed from the name ("Bakes" → Food, leading @ → Creator). Chips: Food · Clothes · Beauty · Jewellery · Creator · Other.
AC-A2 "Add 3 photos of what you sell" opens the Photo Picker / web file input (no permission); 1–3 photos, skip allowed. Photos are stored at 2048 px long side (JPEG q85) with the original size recorded (`PhotoInfo.ow`) so `sharp` comes from the original.
AC-A3 Aha (05): ≤1 s after the last photo the Creator feed repaints with the kit: colour from the photos (median-cut on 64 px thumbs, hue/chroma from photos, L fixed per swatch tint≈0.95 / mid 0.86 / deep 0.30, skin/beige rejected only if another cluster has C>0.06, per-kind palette fallback, deterministic + unit test; "Colour from your photos · Change"), name wordmark, Today = New in from their photo. ≤7 taps + typing from first run to aha.
AC-A4 Kit store = own IndexedDB `postique-kit` (kit, photos, recent, star), outside drafts `sweep()`; counts toward MAX_BYTES via a shared usage(); Recent is evicted first, Star and kit never. Recent per side (Creator posts feed Creator Recent only), 30 days, ≤60; Star ≤12.
AC-A5 Creator feed renders every card with kit + Recent (no sample people/foods once the kit has photos). Chips: Today · New in · Offers · Prices · Restock (chips with no template stay hidden). Thumbs cached by (kit hash, photo id, template, look) in one render queue; the feed-scroll budget holds with 3 real photos in ~10 cards.
AC-A6 Today card: one filled post per day, rotation from device state (§10). "Add today's photo" plus a skip chip showing the date of the photo used; after 3 skips → photo-free jobs (Prices, type-led Offer). No Today notifications in R1.
AC-A7 "Not for the shop? For me" and Personal-only paths reach the Personal side untouched (board 3, screen 20). Settings kit row: edit name, colour, number, price lists, delete kit.
AC-A8 Hindi app flow (06–10) works end to end with a Devanagari name.

## C: frames, fonts, colour, fit, checker
AC-C1 frames-creator.ts = verbatim port of `_renderer/frames.js` path generators as Path2D (bleed, scallop, scallopc, circle, cameo, deckle, print, stack, ticket, stamp), px-true edges at S/M/L, shadows/echo baked once per (photo, size, frame).
AC-C2 Fonts Tiro Devanagari Hindi, Mukta, Kalam self-hosted (offline native) and lazy-loaded on first Creator open (like loadChipFonts, Editor.tsx:417); no change to FACES/index.html for Personal.
AC-C3 oklch.ts (OKLCH→hex, no CSS oklch/color-mix) + themeOf; ring text by slice-warp (draw straight offscreen, warp onto the arc in 1–2 px slices; Hindi "सिर्फ़ 3 बचे" shaped correctly); fitText per draw.js data-fit (step down, then a 3rd line at a smaller size).
AC-C4 markLog: templates log text ink boxes (measureText actualBoundingBox per line), photo/opaque/shade rects, loud tag, label. qa/creator-check.mjs runs check.js's rules 1:1 (26 px floor, safe zones, text on text, text on photo without pill/shade, covered text, exactly one loud thing, label rule) over every Job.options combination × 3 fake kits × formats in one Chromium page, ≤60 s, plus long names (35 EN "Eggless Dark Chocolate Truffle Cake", 41 HI) in every name slot. Runs in builder QA and as one step in the existing Pages job (no new workflow).
AC-C5 Diff sheets per template × kit × format (mockup still | app export) for the Design DA.

## B: four templates + Look
AC-B1 cr-newin (4:5 carousel 5 slides: cover, wide/mid/close reframes, How to order + Status 9:16), cr-offer (9:16 Status + Reels cut + 4:5 + beat Reel via the W2 beat engine + music/v1), cr-restock (9:16 + 4:5; ring stamp the one loud thing), cr-prices (4:5 + native 9:16, 8 rows per frame, overflow → extra frames, band steps down when rows < 30 px). They draw from the live kit and match the approved D-A4 renders (diff sheets, Design DA sign-off).
AC-B2 Frames per template and auto-mat exactly as the templates index "Controlled options" table: bleed/garland need an original ≥1600 px wide (9:16 bleed needs the 2048 copy) else the kit's signature frame + "Framed to look sharper" chip (preview only); frames that do nothing for this shop are hidden with a reason.
AC-B3 Creator tools = Photos · Words · Look (+Music on the Offer Reel); Colour and Type live inside Look. At half detent Look shows ONE row with sub-tabs Style · Size · Frame · Colour (lookSubs, Editor.tsx:1808), so the ghost-measured half height is unchanged. Full detent shows board 4's 4 rows. 1 tap per change, state kept through the sequence (M → L → L·ticket → deep → Bold), autosaved through the editor-v2 queue.
AC-B4 Words: fit meter Fits / Smaller text (amber) / Too long (red) via wordsMeter + fitText (screens 27–32); the post keeps the last text that fit; no zoom (live behaviour).
AC-B5 Day-1 copy only true things: "New this week", "Add your offer", "Taking orders?" add pill; no invented price/date/order line. creator-check green for all 4.

## D: share by target + intake
AC-D1 Creator posts: editor CTA "Share" (Personal unchanged). Share sheet lists Status · Instagram post · Story · Reel · Save, last-used first; each target says what it gets.
AC-D2 Each target exports its own variant: New in → Status exports the Status variant (one frame), not slide 1; Reel renders from music/v1 + the beat engine even if the user edited the 4:5; B-038 ≤15 MB guard. Delivery via ShareKit `shareTo(pkg)`: "WhatsApp → My status" (honest: the WA picker opens, My status on top; never "Posted"), WhatsApp Business, IG feed/Story; chooser fallback.
AC-D3 Caption in the post's language from known facts only (name; number once given; picked price-list item); hashtag = shop name; "Caption copied" toast only after the clipboard write resolves. Instagram gets the caption via the clipboard only.
AC-D4 Ask once: "Do customers order on WhatsApp?" with the number pad (12), "Not now"; `installed()` shows both WAs → two Status buttons, remembered (13). After the number is given, the post re-renders with "Order on WhatsApp <number>".
AC-D5 `<ShareIntake/>`: from ShareKit `getPending()` → "Make a post with this photo" (17), 3 Creator jobs rendered in the kit; "Not for the shop? For me" → Personal intake (20); shared photo says "Fresh today" until an item is picked from the price list (18/18b); "Getting your photo…" state while native copies; ack(id) after the draft is created.
AC-D6 Back/overlay close stack correct for every new sheet (android-back.md).

## Defaults for open questions (proceed; flag in report)
Q1 DECIDED D-071: share-in + out in R1, NATIVE_API 4; R1.1 = 5. The v3 channel freezes for API-3 installs (pre-launch, accepted).
Q2 Today notifications: none in R1. Q3 One kit per device. Q4 Hidden chips, never "coming soon". Q5 Offer Reel audio = the music/v1 default track for the kit's kind.

## QA steps
qa.md gate; X1 sweep + UI polish on 360×640 + 390×844, EN + HI; qa/same.mjs 0 diffs flag off; qa/creator-check.mjs green; diff sheets; phone-real shots for the screens2 screens your slice covers, on design/creator-r1-shots (one push per builder). One QA suite at a time (no parallel suites under a live dev server).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead (id above, never "@parent") unasked when done, blocked or waiting. Never wait for a "go". At 250K context, push and report for hand-off. Push only at real checkpoints (D-057); never dispatch or loop CI; only one session runs CI per branch.

## DA outcome
Plan DA (session_01DKV8rhm94VtKfbyvPh3eMT), da/creator-r1: r1 ea2594a, r1b e9bd50e, r2 0e67a7f.
- Taken: r1 M1, M3, M4, M5, S1–S6; r1b M2′ (ShareKit in + out); r2 MUST 1–5 (B0 seams, alias + getPending/ack + ClipData, D-native first, 2048 px + sharp from original, body rewritten = this v3).
- Rejected: r1 M2 (move share-in to R1.1): owner D-071. r1 Q3 keep watermark: D-063 Q3 says no watermark on Creator posts.
- LATER → backlog: PWA share_target, Today notifications, several kits, logo >1 image, Price list on 2 slides.

## Built / Review DA / Decisions / Incidents
(filled at merge)
