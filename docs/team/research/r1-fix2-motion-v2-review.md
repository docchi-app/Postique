# R1 fix-2 M0b motion v2: Design DA review

Branch `design/r1f2-motion`. Base d0aa908 (designer). Clips: `mockups/r1-fix2/motion/v2/`. Owner complaint being fixed (D-079): v1 was repetitive.
Method: I watched every clip at playback rhythm as 12 fps contact sheets: the opening (0–2.5 s), the signature move (0.85–3.35 s), every frame cut and the loop seam on the 3-frame clips, and Offer Calm/Lively/Bold side by side. I also measured the blank canvas per clip: frames whose content is under 35 % of the settle frame's (pixel std-dev, 30 fps). I re-rendered with the designer's renderer (business-templates @ 4f8ec81 + `_m/`); the untouched build reproduced the committed clip bit for bit before I changed anything.

## Verdict
**Send to the owner: yes, after the two fixes in this commit.** Both were the same fault as v1's B1 (empty canvas between states), which is what made every clip open with the same beat.

## BLOCKING (fixed here, all 18 clips and the review MP4 re-rendered)
| # | Issue | Fix (`_m/motion2.js`) |
|---|---|---|
| B1 | **Every clip had the same blank opening.** Settle 0.55 s → clear 0.3 s → then 0.15 s of nothing + the full stagger before the first element. Measured blank canvas (only the wordmark): 0.50–0.87 s on all 18 clips, starting at 0.73 s. That one beat was the strongest repeated pattern in the review MP4 (11 times in 55 s) and hid the difference between the signature moves. | Frame 0 enters on the clear end (ES = HOLD + CL), stagger ×0.6. Blank now 0.30–0.63 s (median ≈ 0.4 s). |
| B2 | **Frame cuts were not cuts.** On 3-frame clips the old frame faded out over 0.3 s, then the next frame waited 0.25 s + its stagger. Measured 0.5 s (Reel) to 0.85 s (New in arch) of empty background per cut, i.e. a slideshow again. Fails the 0.3 s cut rule. | Real cross-cut: the next frame starts entering at mid-fade of the old one (ES = −XC/2), stagger ×0.6. Near-empty now ≤ ~0.35 s (New in, where the wipe itself starts from an edge); Reel and Customer love ≈ 0.1–0.2 s. |
| — | Calm still screen-shook on the Offer slam (shake threshold am > 0.3; Calm = 0.55). | Shake only above am 0.6 (Lively, Bold). |

Rule check after the fixes: see `check-report-48.json` (re-run, 48 combos). The ugly-photo report (`check-report-ugly-16.json`) was not re-run; layouts are unchanged, only timing moved.

## The four questions
1. **Signature moves distinct and professional: yes.** Offer slam (with impact shake) reads as a stamp, not a bounce. Price list rows reveal one by one, left to right. New in wipe and Before/after sweep are clearly different reveals (edge wipe on the photo vs a handle that travels past middle and settles at 50 %). Restock stamp spins in after the cards land. Festival garland draws its string, then the ornaments drop in. Customer love types out (Devanagari types by grapheme and shapes correctly mid-word: मेहंदी, रंग). Reel beat cuts crop + change the label per beat. Nothing else moves loudly. With B1 fixed the moves now lead each clip instead of a shared fade.
2. **Calm / Lively / Bold: different and tasteful.** The difference is size of the stamp's impact (≈1.6× / 2.2× / 2.7×) and speed; at 12 fps they are clearly three energies. Bold's 2.7× stamp crosses the canvas edge for 2 frames: reads as energy, fine. Calm no longer shakes (fixed).
3. **Frames visibly varied: yes.** The review shows 8 frame kinds in 8 clips (scalloped circle, gift tag, circle, torn edge, polaroid, garland, card stack) plus postage stamp, arch, roundel, scallop, rounded in the other clips. Both looks, 1 and 3 items, 3 kits incl. Hindi.
4. **Rules.** Starts at settle pose: yes (frame 0 = full post, seam identical). 0.3 s cuts: fixed (B2). Loop seam: identical pixels. Safe zones and 26 px floor: in the check report. Legibility mid-motion: text rises/fades without blur; price-row reveal clips words for ~0.3 s, normal for a reveal. Devanagari: OK at rest and mid-type. Labels in the review MP4 (30 px on 720 wide, about 16 pt on a phone) are readable; the second line (20 px at 60 %) is small but it is only "Clip n of 8".

## SHOULD (lead, M1)
1. **The opening is still one shared pattern** (settle → clear → enter), now ~0.4 s shorter. For M1, open with only the signature element clearing and re-entering while the rest of the post stays (keeps the thumbnail and removes the last blank). Needs a design pass per template; not done here.
2. **The review MP4 shows no multi-frame clip** (all segments are 5 s, single frame). The owner never sees a cut, which was v1's complaint area. If the 60 s budget allows, add the 12 s `love-circle-bold-3item` (Hindi, 3 quotes) or swap it in for one Offer intensity segment.
3. Loop cut back to frame 0 cross-dissolves two quotes for ~0.15 s (text on text, `love-circle-bold-3item` at 11.8 s). Fade the last frame out in the first half, frame 0 in in the second half.
4. Customer love types into the final centred layout, so the first line grows from an off-centre point. Left-align the quote, or reveal by word.
5. Type caret is #000 in Bold even on dark backgrounds (Mehndi green): use the text colour.
6. Carried from v1 review: 1-item hero layout (S2), breathe on the hold (S4), 4:5 not re-rendered here.

## Per clip (all re-rendered; B1 applies to every clip)
| Clip | Signature | Notes |
|---|---|---|
| newin-scallopc-elegant-1item | wipe | OK |
| newin-arch-bold-3item | wipe | B2 (worst cut, 0.85 s → ~0.35 s) |
| offer-tag-bold-1item (calm/lively/bold) | slam | Calm shake removed |
| offer-deckle-elegant-3item | slam | OK |
| restock-circle-elegant-3item | spin | OK, Hindi |
| restock-stamp-bold-1item | spin | OK |
| prices-deckle-bold-3item, prices-scallop-elegant-3item | rows | OK |
| love-print-elegant-1item | type | S4 |
| love-circle-bold-3item | type | B2, S3, S5 |
| ba-deckle-bold-1item, ba-rounded-elegant-1item | sweep | OK (stand-in "before") |
| fest-garland-elegant-3item, fest-roundel-bold-1item | garland / ring | OK |
| reel-stack-bold-1item | beat | OK |
| reel-scallop-elegant-3item | beat | B2 |
