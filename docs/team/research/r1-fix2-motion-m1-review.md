# R1 fix-2 M1 real-engine motion: Design DA review (AC M1.5)

Branch `design/r1f2-motion` @ 20fe429 (clips from `feat/r1f2-m1` @ 71c7ca1). Bar: D-080 (owner-approved v2 @ 8f01935) and the v2 review (`r1-fix2-motion-v2-review.md`).
Method: 12–15 fps contact sheets of every opening (0.5–2 s), both multi-frame cuts and the loop seam, Calm vs Bold side by side. Measured per clip at 30 fps: frames whose content (pixel std-dev) falls under 35 % of the settle frame, mean frame-to-frame change, Calm/Lively/Bold pixel difference, loop seam (frame 0 vs last), frames with black canvas edges. Layout differences from the real templates (README) are not judged.

## Verdict
**FIX before the owner sees it.** Signature moves, intensity levels and the new opening are right, and better than v2 in one way: v2 SHOULD 1 is done (only the signature part clears; the post stays, so the 1-item and Offer/Prices/Restock openings have no blank canvas). But the **3-frame cut regressed to v1's slideshow**: the canvas goes fully empty at every internal cut. Two smaller motion faults (shake shows black edges; New in and Prices leave the signature area empty too long). All fixes are small and in data or one function.

## BLOCKING
| # | Issue | Evidence | Fix |
|---|---|---|---|
| B1 | **Internal cuts dissolve into an empty frame.** On `restock-circle-*-3item` and `newin-cameo-*-3item` (9:16) the canvas is pure background at 3.9–4.5 s and 7.9–8.6 s: Calm 0.57–0.67 s, Lively 0.43–0.50 s, Bold 0.30–0.37 s of nothing (std ratio 0.00–0.03), wordmark and page dots included. v2 B2 fixed exactly this (≤ ~0.35 s near-empty, never fully empty). The loop seam is right (photo-to-photo dissolve onto frame 0's settle). | 15 fps sheet: old frame fades 3.8–4.0, empty 4.0–4.33, new circle fades in from 4.4 (Calm). | `src/engine/export.ts` `motionPainter` paints the next frame at `lt − T` ∈ [−CUT, 0], where every part of it is still at u≈0 (`motion.ts` `poseOf`, non-first frames start at `−CUT/2` + stagger), so the old frame dissolves into the next frame's bare background. Fix in `motion.ts` `poseOf`: on non-first frames treat non-signature (`soft`) parts like frame 0 does, i.e. `if (!sig) return SETTLED` for every frame (or start them at `−CUT` with t=0), so the cut is photo-to-photo like the seam and only the signature part plays after it. For a `wipe` signature (New in), start it at `−CUT` (spec t → 0 on later frames) so half the photo is in by the cut's end. Target: no frame under 35 % content, any level. |
| B2 | **Screen shake shows black canvas edges.** `offer-*` Lively (2 frames) and Bold (4–5 frames, 1.17–1.30 s): the whole post shifts by up to 13·am px and the uncovered strip is black. v2 shook without bare edges. | Edge-luma check; visible at 1.2 s on `offer-tag-bold-1item-bold`. | `src/engine/doc/draw.ts:293` translates before `post()` paints the background. Fill the canvas with the post background before `ctx.translate(sh.x, sh.y)` (or scale about the centre by `1 + 2·max(|x|,|y|)/1080` during the shake). |

## SHOULD (M1 fix pass)
1. **New in wipe starts late after its clear**: the hero is gone 0.83–1.27 s (≈0.45 s, every level identical; 4:5 0.77–1.37 s) before the wipe edge appears. `cr-newin.json` / `cr-newin-status916.json` `motion.parts.hero.t` 0.2 → 0, and consider no clear for `wipe` (wipe over the settled photo at ~30 % alpha) so the photo area never empties.
2. **Prices rows: list area empty ~0.3 s (Lively/Bold), ~0.45 s (Calm)** between rows clearing and row 1 typing in. `prices-status916.json` / `prices-feed45.json` `row.t` 0.6 → 0.2.
3. **Offer 1-item: ticket string runs through the "%"** at the settle pose (thumbnail). Layout, not motion, but it is in every frame: shorten the string or anchor it below the number's baseline in `offer-status916.json` (tag layer).
4. Prices "3-item" 9:16 list shows **2 rows** on screen (Kurtas: 2); check the kit/list really has 3 rows or the README's "two 3-row lists" is wrong.
5. 4:5 New in with 3 items = 4 separate clips (cover + 3 pages, "1/4"). Confirm that is the intended feed behaviour (spec), not one 3-frame clip.

## Checks (AC M1.5)
- **Signature moves kept**: Offer slam (overshoot 2.7× Bold, rotation, impact), Price rows one by one left→right, New in edge wipe with slight zoom, Restock stamp spin-in with overshoot. Same quality as v2. Rest of post quiet.
- **Intensity levels**: clearly three energies (Calm/Bold pixel diff max 23–36 on Offer, New in, Restock); Calm never shakes; Calm slower. Prices levels differ only in speed (expected: rows are small).
- **Start at settle pose**: yes, all 28 (frame 0 = full post).
- **Loop seam**: yes, last frame = frame 0 settle (mean diff ≤ 0.85/255, encode noise); seam is a 0.2 s photo cross-dissolve.
- **3-frame clip, 0.3 s dissolve, no empty frames**: **fail** (B1).
- **4:5 clips**: layouts fit, motion same as 9:16; New in 4:5 has the SHOULD 1 gap.
- **Legibility mid-motion**: OK; Offer slam ghost crosses the wordmark for ~3 frames (as v2, reads as energy); row reveal clips words ~0.3 s (normal).
- **Devanagari** (K3 Restock, headline and stamp ring): shapes correctly at rest and mid-fade.

## Per clip
| Clip | Levels | Verdict | Note |
|---|---|---|---|
| offer-tag-bold-1item | calm | FIX | S3 (string over %) |
| offer-tag-bold-1item | lively, bold | FIX | B2, S3 |
| offer-deckle-elegant-3item | calm | PASS | |
| offer-deckle-elegant-3item | lively, bold, lively-4x5 | FIX | B2 |
| prices-deckle-bold-3item | calm, lively, bold | PASS* | S2, S4 |
| prices-scallop-elegant-3item | calm, lively, bold, lively-4x5 | PASS* | S2 |
| newin-scallopc-elegant-1item | calm, lively, bold | PASS* | S1 |
| newin-cameo-bold-3item | calm, lively, bold | FIX | B1 (both cuts), S1 |
| newin-cameo-bold-3item | lively-4x5 | PASS* | S1, S5 |
| restock-stamp-bold-1item | calm, lively, bold | PASS | |
| restock-circle-elegant-3item | calm, lively, bold | FIX | B1 (both cuts) |
| restock-circle-elegant-3item | lively-4x5 | PASS | |

PASS* = ship-quality motion, SHOULD improves it. After B1/B2, re-render the 2 multi-frame clips at all 3 levels + Offer Lively/Bold and re-run the blank-frame and edge checks; put one 3-frame clip in the owner review MP4 (v2 SHOULD 2).
