# Creator R1 (build of "the shovel", D-063..D-070)
Status: planned (lead draft v1, before Plan DA) · Tier: T2 · Integration branch: feat/creator-r1
Report to: session_01DKV8rgc1ccZTksvURPNmDq (lead #14)

## Goal (2 lines)
The Creator side of Home becomes a shop/creator workspace: set up in ~25 s (name + 3 photos), every card renders with the user's own kit and photos,
4 hand-made shop templates (New in, Offer, Restock, Price list) with controlled Look options, and Share by target (Status / IG post / Story / Reel / Save) with a ready caption.

## Sources (canonical; read only what your slice needs)
- Decisions D-063..D-070 (decisions.md). Plan: research/shovel-da.md §9 (briefs), §10 (Today), §11 (R1 MUST), §12 (pre-mortem).
- Screens (approved, review page 2 SR5HqjvvNK4kAZazSuGw32): design/creator-screens 4d40744 `docs/team/mockups/business/screens2/` (index.md lists screens 01–43 + boards 1–8).
- Templates (approved): design/business-templates 4f8ec81 `docs/team/mockups/business/templates/` (index.md "Round 2 fix pass", "Controlled options", "The eight templates"; kits.md = kit data; `_renderer/frames.js` = the 13 frame treatments; `_renderer/check.js` = the rule checker).
- UX plan da/ux-effortless d138893; Design DAs da/business-design 3fff93d, da/design-r2 761b0b5.
- App: architecture.md, design-system.md, qa.md ("UI polish"), features/editor-v2.md, features/b041-sheet-touch.md, features/native-save.md, features/drafts.md.

## Non-goals (R1)
- Video in any slot, background removal (R1.1, D-066/D-068). Personal templates or Personal "twins" (D-066). Product database, gallery permission.
- Template factory (D-064, after B3 is owner-approved). Trending (OFF, D-050). Pro/payments. Logo upload beyond a single image (SHOULD later).
- Reels engine B-056 (own spec after this wave; R1 Reels use today's W2 beat engine + music/v1).

## Slices and order
| Slice | What | Wave | Builder |
|---|---|---|---|
| B0 contract | `src/creator/kit.ts` types + store API + `Job` ids + Look option types, committed by the lead on feat/creator-r1 before builders start | 0 | lead |
| B1+B2 | Kit store + inline setup (first-run card, name, kind chips, 3 photos via Photo Picker, colour from photos) + Creator Home rendered with kit + Recent + chips + Today card | 1 | builder A |
| B3 | 4 templates (New in carousel + Status, Offer 9:16 + 4:5 + beat Reel cut, Restock 9:16 + 4:5, Price list 4:5 + Status) with frame family + Look sheet (Style · Photo size · Frame · Colour) + fit meter | 1 | builder B (+ builder C if the Plan DA splits it) |
| B4 | Share by target + caption + ask-once (WhatsApp number, which WhatsApp) + Share → Postique (Android intent + PWA share_target) | 1 | builder D |
| B5 | Product Reel, Customer love, Before/after, Festival + order, Brand deal (Collab label) | 2 | after B3 approved |
| B6 | Counter fields {job, share target, kit yes/no} (D-042 amendment, D-063 Q4) — stays dormant while trending/counting is OFF (D-050) | 2 | small |
| B-056 | Reels engine (da/reels-engine 232a37a) | 2 | own spec + Plan DA |

## Cross-cutting MUSTs (every slice)
X1 (D-070) Editor sheet layout: every control in the editor bottom sheet and the Look / Words / Photos / Share sheets sits properly: no clipping, even margins (16 px sheet padding, scrollers padded to the edge with a peek), ≥44 px targets, nothing overlapping, at 360×640 and 390×844, keyboard up and down, all detents. Proven by qa.md "UI polish" + audit-ui on phone-real shots, per slice, before the owner sees it.
X2 No invented facts on screen or in captions (screens2 "Rules kept"): day 1 shows only name, photos, neutral lines; missing facts collapse or show as an add pill.
X3 Hindi: Devanagari name → Hindi posts; matras never clipped; 26 px floor (1080 export) on every text; safe zones per format (template index "Controlled options" numbers).
X4 Nothing leaves the device (D-004/D-042). Personal side unchanged except what a slice names.
X5 Behind a flag `creatorR1` (shellFlags) until the owner approves the shots; flag off = today's app pixel-identical (qa/same.mjs 0 diffs).

## B1+B2 Kit, setup, Creator Home (builder A)
AC-A1 First run on Creator: the song card slot shows "Who's this for? Personal · Creator" once (screen 01). Creator → the card grows into the name field (02); kind guessed from the name (e.g. "Bakes" → Food; leading @ → Creator), chips Food · Clothes · Beauty · Jewellery · Creator · Other.
AC-A2 "Add 3 photos of what you sell" opens the Android Photo Picker / web file input (no permission); 1–3 photos accepted; skip allowed.
AC-A3 Aha (05): within 1 s of the last photo the Creator feed repaints with the kit: brand colour derived from the photos (tint / mid / deep + Bold swatches, "Colour from your photos · Change"), name wordmark, Today = New in from their photo. Taps from first run to aha ≤7 + typing.
AC-A4 Kit store on device (IndexedDB, survives reload, part of drafts storage cap rules): name, kind, colour (seed + swatches), language (from name script, else app language), optional WhatsApp number, which WhatsApp, @handle, city, logo, ≤3 price lists (≤36 items). Recent photos per side (30 days, ≤60, Creator posts feed Creator Recent only) + Star (≤12).
AC-A5 Creator feed renders every card with kit + Recent (no sample people/foods once the kit has photos); chips Today · New in · Offers · Prices · Restock (+ chips for B5 templates hidden until they exist). Feed scroll stays within today's feed-scroll budget (qa/feed numbers).
AC-A6 Today card: one filled post per day, rotation from device state (§10), "Add today's photo" + skip chip showing the date of the photo used; after 3 skips → photo-free jobs. No Today notifications in R1 unless B-? (default: none in R1; §10's ≤3/week later).
AC-A7 "Not for the shop? For me" and Personal-only paths reach the Personal side untouched (board 3, screen 20). Settings has a kit row (edit name, colour, number, price lists, delete kit).
AC-A8 Hindi app flow (06–10) works end to end with a Devanagari name.

## B3 Four templates + Look sheet (builder B)
AC-B1 Templates `cr-newin`, `cr-offer`, `cr-restock`, `cr-prices` in `src/templates/creator/`, drawing from the kit (colour, name, number, price list) and matching the approved D-A4 renders (visual diff review against the mockup stills per kit, not pixel-exact).
AC-B2 Frame family in app code: the treatments these 4 templates use (scallop, scallopc, print, cameo, stack, deckle, ticket, stamp, circle, bleed), px-true edges at S/M/L. Auto-mat: bleed needs ≥1600 px photo, else the kit's signature frame + "Framed to look sharper" chip (preview only).
AC-B3 Look sheet with 4 rows (board 4): Style Elegant/Bold · Photo size S/M/L · Frame (allowed set per template; hidden-for-this-shop tiles greyed with reason) · Colour tint/mid/deep. 1 tap per change, state kept through the sequence, autosaves (editor-v2 queue).
AC-B4 Formats: New in 4:5 carousel 5 slides + Status; Offer 9:16 (Status + Reels cut) + 4:5 + beat Reel via today's beat engine; Restock 9:16 + 4:5; Price list 4:5 + native 9:16 (8 rows/frame, overflow → extra frames, band steps down when rows < 30 px).
AC-B5 Words: fit meter Fits / Smaller text (amber) / Too long (red) per screens 28–32; names step down then take a 3rd line; the post keeps the last text that fit. No zoom (live behaviour kept).
AC-B6 Rule checker in app QA: port `check.js` rules (26 px floor, safe zones, text-on-text, text-on-photo without pill/shade, covered text, one loud thing) to `qa/creator-check.mjs`; every allowed option combination × 3 fake kits × formats passes; the long-name set (35 EN, 41 HI) passes in every name slot.
AC-B7 Day-1 copy: "New this week", "Add your offer", greeting only; no invented price/date/order line.

## B4 Share by target (builder D)
AC-D1 Editor CTA on Creator posts reads "Share" (Personal keeps today's). Share sheet lists targets Status · Instagram post · Story · Reel · Save, last-used first; each says what it gets (format).
AC-D2 Each target exports the right format (Status 9:16 ≤15 MB guard B-038, IG post 4:5 carousel/slides, Story 9:16, Reel 9:16 video, Save all) and opens the right app via native share (native-save.md) — direct to WhatsApp / WhatsApp Business when chosen.
AC-D3 Caption ready in the post's language, built only from known facts (name; number once given; price-list item if picked); copied to clipboard with a toast; hashtag = shop name.
AC-D4 Ask once: "Do customers order on WhatsApp?" number pad (screen 12), "Not now"; two WhatsApps → two Status buttons, remembered (13). After the number is given, the post re-renders with "Order on WhatsApp <number>".
AC-D5 Share → Postique: Android share intent (image/*) + PWA share_target → intake sheet "Make a post with this photo" (17) with 3 Creator jobs rendered in the kit, plus "For me" → Personal intake (20). Shared photo says "Fresh today" until an item is picked from the price list (18/18b).
AC-D6 Back button / overlay close stack correct for every new sheet (android-back.md).

## Files owned (proposal; Plan DA to confirm)
- A: src/creator/ (kit store, setup, today), src/ui/Home.tsx Creator branch, src/ui/homeSplit.ts, src/ui/Settings.tsx kit row, new src/ui/creator/*.
- B: src/templates/creator/*, src/engine/frames-creator.ts, src/ui/LookSheet.tsx (new), Editor.tsx Look-tab mount only, qa/creator-check.mjs.
- D: src/ui/ExportSheet.tsx Creator path (or new ShareSheet.tsx), src/creator/caption.ts, android/ intent filter + plugin, public/manifest share_target, src/platform/shareIn.ts.
- Lead (B0): src/creator/kit.ts contract, templates/index.ts registration lines, i18n keys file split.
Hot spots shared: Editor.tsx (B Look mount, D CTA) → one-line mounts only, rest in new files. templates/index.ts → lead adds the 4 ids in B0.

## Defaults for open questions (proceed; flag in report)
Q1 Share intent needs a native change → new APK, NATIVE_API 4 in R1; R1.1 video moves to NATIVE_API 5. (Plan DA: check whether a send-intent can avoid a bump.)
Q2 Today notifications: none in R1 (drafts R2 nudges unchanged).
Q3 Colour from photos: median-cut on the 3 setup photos, pick the most saturated non-skin cluster, then derive tint/mid/deep with OKLCH like the mockups.
Q4 Kit is one per device in R1 (Pro = several kits later).
Q5 Feed chips with no template yet are hidden, not "coming soon".

## QA steps
qa.md gate + UI polish checklist (X1) on 360×640 + 390×844, Hindi + English; qa/same.mjs 0 diffs with flag off; qa/creator-check.mjs green; phone-real shots per screen of screens2 that the slice covers, on design/creator-r1-shots (one push).

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting. Never wait for a "go". Report at 250K context and hand off from your last pushed commit. One push per real checkpoint (D-057).

## DA outcome
(pending Plan DA round 1)
