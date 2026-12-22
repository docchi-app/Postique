# R1 fix-2: Review DA (feat/creator-r1-fix2 @ 4ffb83f)
Report to: session_01DKV8rgc1ccZTksvURPNmDq · Built app walked at 360x640 EN and 390x844 HI, keyboard up (viewport 55 %), on the real path: onboarding with 3 photos → Creator feed → each of the 4 jobs → Items (add to cap, Per frame, reorder, remove) → Words → Look → View → Share. 0 console errors. `qa/r1f2-codec.mjs` passes 45/45. Not done: 360 HI, 390 EN, Personal S3.4 half-detent re-diff, desktop (out of scope).

## Verdict
**Not ready for the owner.** The editor now does multi-item, but what you **share** does not match the editor once Per frame > 1 (B1), and switching View loses items (B2). Fix B1 to B3, then retest. Everything else is SHOULD or LATER.

## Owner complaints (D-076), are they gone?
| Complaint | State |
|---|---|
| Multi-item | Editor: yes (10 max; Offer 4 by spec; Per frame 1–4; frame counts right). **Share/export: broken (B1). Feed card opens 1 item, not up to 3 (B3).** |
| Real text options | Yes: Example/My words, Type Classic·Modern·Hand·Bold·Mono, Size S·M·L, Aa/AA, align, fields grouped by item. |
| More frames/styles | Look = Style · Photo size · Frame · Colours. I did not count frames (≥7). |
| Back to plain | Yes: Personal row is Plain·Story·Status·Reels, Plain on at open. |
| Small pills | Yes, 44 px hit at both sizes. Creator 360: Offer's 4th pill "◎ Safe zones" is cut at the edge (it scrolls, so this is a peek). |
| Trust line | Yes, EN + HI, placeholder "Your number". |
| ✓/› overlap | Gone: clear gaps in the keyboard bar at 360 EN (shot). |
| Motion repetitive | PASS per the motion re-check (not re-reviewed here). |

## H1–H12 (Plan DA)
H1 partly (B1, B3) · H2 solved (no Sample tiles) · H3 solved (one SHOULD, S5) · H4 solved · H5 solved (real formats + Safe zones; New in has no Safe zones pill, S6) · H6 solved (the card opens the inline editor, then the post) · H7 solved · H8 not seen (no badge on the stamp) · H9 partly (S2) · H10 solved · H11 not re-checked · H12 not re-checked.

## BLOCKING
- **B1 Share/export ignore Per frame.** `src/creator/share/render.ts:43-49` `variantOf` uses the base `templateOf(id)`, so `seq.perPage` falls back to the doc default, while `creatorDraw` still draws with `c.perFrame` (`src/engine/doc/compile.ts:129`). Example: New in, 5 items, Per frame 2. The editor shows 3 frames, but `exportImages`/`motionPlan` count 5 pages, so files 4–5 are blank and the 9:16 clip has 5 frames at 3 s with 2 blank ones. The "N slides" copy is wrong too (`CreatorShare.tsx:23`, `WhatIsIt.tsx:37`). **Fix:** `variantOf` returns `tpl: withPerFrame(tpl, perFrameFor(doc, c.perFrame))`; perFrameFor = c.perFrame if the doc allows it, else the doc default. Test: share New in with 5 items at Per frame 2 → 3 files, no blank ones, and a clip of 3 frames at 4 s.
- **B2 View switch drops items.** `src/creator/panels/format.ts:16-28` `switchCreatorFmt` builds from `newDraft(tpl)`: seq becomes 1 item, raw/crop take `tpl.slots` length, and text keeps only `b1.*`. Example: Status with 4 items → tap Post 4:5: items 2–4 lose photos and words, and switching back doesn't restore them. A price list keeps only row 1. `creator.perFrame` stays while `tpl.perPage` resets, so the strip and the picture disagree. **Fix:** keep `d.seq` clamped to the new doc's max, size raw/crop with `seqSlots(tpl, seq)`, use `text = {...newDefaults, ...d.text}` and `tpl = withPerFrame(tpl, clampedPerFrame)`, and don't call `newDraft` (it has side effects: refreshDateCopy, pendingReel). Test: 4 items with words → switch → switch back → same 4 items and words.
- **B3 (AC S2.3) Feed cards open with 1 item.** `src/creator/CreatorFeed.tsx:182` passes `kit.photoIds.slice(0, 1)`, and so does the Price list path at :194. With a 3-photo kit, New in/Restock/Offer open as "1 of 1 photo", which is the owner's original "one item only" (H1) on the main path. **Fix:** pass `slice(0, 3)` for photo jobs (createCreatorDraft clamps to the doc max). Check the D-A4 single-item renders still apply to Today (which uses todayIds).

## SHOULD
- **S1 Old drafts (codec v3).** `src/drafts/codec.ts:52-58, :185, :245`. (a) An R1 Price list opens as one empty "Item" row (R1 drew rows from `kit.priceLists`): when job = cr-prices and there's no `seq` and no `b\d+.` keys, seed rows like `withItems(draft, 0)` (`draft.ts:36`). (b) An R1 Offer (3 slots) opens as 1 item, which hides photos 2–3: with no `seq`, set the seq length to the count of filled raw, clamped to min..max. (c) perFrame isn't checked against the doc: R1 Offer opens at 1 (doc default 4) and Price list at 1 (8), and a value of 5–8 on a photo job gives a 5-cell layout with no pill on. If it's not in `items.perPage.allowed`, use the default. Add these cases to qa/r1f2-codec.mjs (today every R1 record there has `raw: []` and no perFrame).
- **S2 Small targets (X1, qa.md ≥44).** Words Size chips S/L are 42–43 px wide at 360 EN and 40–41 px in HI (L/M/S chip in the Words panel): use `min-width: 44px`. The preview chip "Framed to look sharper" (`.cr-pchip`) is 32 px tall and 42 px with the keyboard up: pad the hit area to 44. The soft-photo badge `.slot-soft` is 36x36: add a ::before 44x44 hit pad.
- **S3 withPerFrame freezes the New in "How to order" tail.** `compile.ts:162` spreads `{...tpl.seq}`, which turns the `tail` getter (`compile.ts:118`, kit WA number) into a fixed array. At Per frame ≥2, editing the kit number doesn't update the editor tail, but the share does. **Fix:** copy with `Object.defineProperties({}, Object.getOwnPropertyDescriptors(tpl.seq))`, then set `perPage`.
- **S4 Items Undo restores a full snapshot.** `src/creator/panels/items.tsx:42-48, 118-123`: Undo is `set(() => undo.prev)` and never expires, so any edit made after the remove (words, Look, Per frame, reorder) is silently lost. **Fix:** clear the undo on any other edit, with a 6 s timeout like `Editor.tsx:581`, or re-insert just the removed item.
- **S5 Price list heading field vs post.** Words shows Heading "Menu · December" in value style, while the post reads "PRICE LIST · DECEMBER" (shot p-prices-words). Either the field is a placeholder that looks like a value (X2: use the dimmed italic placeholder style), or the post ignores it. Make the field and the post agree.
- **S6 Video/Photo toggle missing for some targets.** `src/creator/share/ShareSheet.tsx:446` shows the toggle only when `canMotion(lay.lead.fmt)`. When the last target was the IG Reel (Offer), there's no toggle, and the Status tile then sends video with no "Photo instead" (M1.4). One global `pick` also carries Status's "Video" over to IG Post. **Fix:** show it whenever any target can do motion, and keep the pick per target kind.
- **S7 Known, confirmed:** creator-share D2 (Price list Status expects 2+ files; M1 now makes one 9:16 clip) is a stale test, so update the expectation. The Video/"Photo instead" chips at 40 px need 44 (360 EN/HI, 390 HI).

## LATER
- New in View row has no "◎ Safe zones" pill (Restock and Offer do). Fine if 4:5 has no zones, but it's missing on New in Status too: check.
- Reorder is ‹ › buttons, not long-press (S3.1 says long-press). Acceptable; note it in the spec.
- Each Creator panel is mounted twice (two "Up to 10 items" hints in the DOM, one hidden): mount one.
- Price list header reads "1 of 1 photo" on a rows-only post.
- Decode doesn't clamp a corrupt v3 `seq` (length 0 or > max) (`codec.ts:245`).
- Carried over: port-review R2, R4–R7, N5–N7, N9, N10, O3 vs O9; New in 4:5 wipe dip; Personal S3.4 half-detent re-diff.

## Fix-round brief (paste to the builder)
> R1 fix-2, fix round 1 on feat/creator-r1-fix2 @ 4ffb83f. Report to: session_01DKV8rgc1ccZTksvURPNmDq. Source: docs/team/research/r1-fix2-review.md.
> MUST: B1 share/export honour Per frame (`variantOf` + `withPerFrame`, clamped to allowed); B2 `switchCreatorFmt` keeps seq/raw/crop/text/perFrame (no `newDraft`); B3 feed cards pass up to 3 kit photos (CreatorFeed.tsx:182, :194).
> SHOULD: S1 codec v3 migration for R1 Price list rows, R1 Offer 3 photos, perFrame checked against the doc (+ cases in qa/r1f2-codec.mjs); S2 ≥44 px on the Size chips, `.cr-pchip`, `.slot-soft`, and the Share Video/Photo chips; S3 `withPerFrame` keeps the `tail` getter; S4 Items undo expires or re-inserts only the item; S5 Price list Heading field = post (placeholder style if empty); S6 Video/Photo toggle whenever any target can do motion, pick per target kind; S7 update creator-share D2.
> Tests: share New in with 5 items at Per frame 2 → 3 files and a 3-frame clip; 4 items → switch View → switch back → same items; R1 Offer/Price list records open with their photos/rows. Gate: qa.md + creator-share + r1f2-codec + r1f2-words-overlap + same.mjs (flag off). One push at the end. Don't touch INDEX/NOW/decisions.

## Re-check (feat/creator-r1-fix2 @ cd34ad9)
**Verdict: PASS.** Ready for the owner's phone retest (`features/creator-r1-fix2-owner-test.md`).
- **B1 fixed.** `variantOf` now returns `withPerFrame(tpl, perFrameFor(doc, c.perFrame))` and sets `creator.perFrame` to the same value (`share/render.ts:51-52`). `qa/r1f2-fix2.mjs`: 5 items at Per frame 2 → 3 files, none blank; 9:16 = one 3-frame clip (12 s); 4:5 = 3 clips. Walk: Share sheet says "Post · 3 slides"; Save gave 3 files (`postique-new-in-post-01..03.mp4`).
- **B2 fixed.** `switchCreatorFmt` no longer calls `newDraft`; seq is clamped to the new doc, raw/crop sized by `seqSlots`, words kept, `tpl` and `creator.perFrame` both set from the clamped value (`panels/format.ts`). Test: 5 items → Status → Post gives the same draft. Walk at 390x844: "5 items · 3 frames" at Post 4:5, after Status 9:16 and after back to Post.
- **B3 fixed.** Feed cards and the Price list path pass `photoIds.slice(0, 3)` (`CreatorFeed.tsx:182, :194`); Today still uses `todayIds`. Test + walk: a 3-photo kit opens New in as 3 items, 3 frames.
- `qa/r1f2-fix2.mjs` 12/12 here; 0 page errors in the walk.
- **S1–S7:** all addressed in 040b1f0 / 463318d (S2 44 px on Size chips, `.cr-pchip`, share chips; `.slot-soft` already had a 44 px pad; S4 undo clears on the next edit or after 6 s; S5 hint "Price list · December"; S6 picks per target kind; S7 D2 updated). Not re-walked one by one; code read only.
- **Nits (LATER):** (1) Items panel shows "5 items · 3 frames" twice (head and under Per frame); at 390x844 the second sits right on top of the tab bar. (2) S6: when the lead isn't motion-capable, the "Send as" row is not labelled with the target it applies to (the first motion-capable tile's kind only). (3) Still open from F1/F2: R1 Offer photo-count migration is code-covered, not test-covered; offer-tag-bold-1item-calm re-render / review-m1.mp4 not done.
