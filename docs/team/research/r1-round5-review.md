# R1 owner round 5: Review DA
Branch reviewed: feat/creator-r1-fix3 at 2516ecb1. 0cb9027 is not on its history, so the diff read was `90cdf603..2516ecb1 -- src` (the five merges named in the brief). S5 / AC10 skipped.

**Verdict: 1 STOP, 5 LATER.** Everything else that was checked holds.

## STOP
### S1. "Blur the first line" leaves the sender readable on a short chat picture
The blurred strip is 9% of the height left after the cut, but a sender line has a fixed height on screen (a share of the WIDTH). On a picture trimmed to one or two messages the strip is thinner than the line.
Exported Post files, switch ON, 1080 px wide picture trimmed to the bubble, sender line at y 25..75:

| Picture h/w | Cut | Result in the exported file |
|---|---|---|
| 0.60 | 0 | lower half of the name shows |
| 0.40 | 0 | name and number fully readable |
| 0.28 | 0 | name and number fully readable |
| 0.28 | automatic | lower part shows |
| 0.40, 0.60 | automatic | hidden |
| 1.0 | 0 or automatic | hidden |

The drafts thumbnail comes from the same picture, and sharp name pixels were counted in it too at 0.40 and 0.28.
- See it: Customer love, add a chat trimmed to one group message, Items, tap "−" on Cut the top until 0, switch on "Blur the first line", Share.
- Why STOP: the switch says it hides the line. The strip rule is older than this round; "Cut the top" down to 0 makes it easy to reach. The preview does show it, so a careful person can notice.
- Where: src/engine/doc/photofx.ts:52 (`bh = Math.round(sh * NAME_LINE)`).
- Smallest fix: `bh = Math.min(sh, Math.round(Math.max(sh * NAME_LINE, img.w * 0.08)))`. By arithmetic this covers every row above and leaves tall screenshots as they are; not run. qa/r5-hide.mjs only checks that the blur changes pixels, at h/w 1.0 and up: add 0.6, 0.4 and 0.28 with a coloured sender line that must be gone.

## LATER
1. **The name bar warning shows once per device, not once per picture.** With h/w 1.19 and the automatic cut, the header is in the exported file (accepted in AC8), but the second short picture gets no warning. src/creator/panels/items.tsx:54-55. Fix: remember it per photo, or show it for every picture under 1.2 with no cut of its own. AC8 says "once", so this is the lead's call.
2. **Two fast taps on a started card push two history entries.** One Back closes the sheet, and the next Back does nothing visible. Seen with two clicks in one tick: 2 pushes, state still `creatorAsk` after one Back. src/creator/CreatorFeed.tsx, `tapCard` (the `await todayDraftOf` sits between the guard and `setAsk`). Fix: a ref set before the await.
3. **Festival bands just over AC9's 220 px.** Status 1/side with no order line: 222 px with a number, 235 without. Status 1/side with no name or price: 233. 2/sbs and 3/stagger with no name or price: 242 (Status), 236 (Post). `filled()` always keeps room for the words. src/engine/doc/layouts.ts, `filled`. Fix: pass "no words on this page" and give the photo that space.
4. **Reel end screen prices are drawn at 25 to 26 px**; AC3 asks for 28. They come from the 48 px price height in the S2 table. src/engine/doc/endslots.ts:39 (`h: 48`). Fix: about 54, then check the 5-product top row.
5. **qa/r5-hide.mjs has no motion-clip check of the cut and blur.** The code path is shared (`prepare` in share/render.ts carries the cut), so this is a missing test, not a known fault.

## Checked and fine
- AC1: the circle is drawn only when `htmlChips` is set, and only the editor stage sets it (Editor.tsx:1744). By reading, not run.
- Cut and blur on full-screen group chats at h/w 2.2, 1.5, 1.19, 1.0 and 0.8, once the cut is past the header: no sharp header or sender pixels in the exported Post or the drafts picture.
- By reading: the cut is stored per photo, carried by export, draft picture, reopen and format switch, and a replaced photo starts without one. Chats are not remembered for other posts.
- Reel end screen, 44 renders: 2 to 5 products, long English and Hindi names, long price, missing price, missing name; with and without a number for the long names. No word on a photo, no words overlapping, nothing past x 880 below y 730, no band over 200 px.
- Festival, 90 renders: every offered layout, 1 to 3 products, Status and Post. No word on a photo, no overlap. Only the bands in LATER 3.
- By taps at 360 px, English and Hindi: Back closes the ask sheet and stays on Home; "Continue your post" opens the draft with its photo; leaving keeps it. In "Start new" the old draft is still there after going back. The first Back in the editor closes the open tool panel, the second goes Home (existing rule, App.tsx:411).

## Not checked
- The clip (motion video) and a real Reel MP4: the end screen was drawn by the engine with an end-card clock, not exported.
- Cut after reorder, undo and replace by real taps (read only; qa/r5-hide.mjs covers these).
- Festival and end screen with frames other than Print, and other type styles or sizes.
- Old drafts from before this branch opened for real; pixel comparison of New in, Restock, Offer and Personal templates. By reading, the new layout rules are behind `fill`, `flow` and `end`, set only in the Festival and Product Reel docs.
- Today card (Skip loop, no Share without a photo), the "+" add-photo flow, the Status version of the Product Reel, real phones, iOS Safari.
- The full suites, tsc and build (left to the lead).
