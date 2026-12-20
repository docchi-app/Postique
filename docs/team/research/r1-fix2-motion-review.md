# R1 fix-2 M0 motion: Design DA review

Branch `design/r1f2-motion`. Base 1114122 (designer). Clips: `mockups/r1-fix2/motion/`.
Method: I watched every clip as frames, not only the stills. That means 32 review clips and 24 check clips (1 item, ugly photo). For each clip:
- The enter at 12 fps (0 to 1.5 s, 18 tiles).
- The last 0.5 s at 12 fps (the loop seam).
- The frame cuts at 3.5 to 5.0 s at 12 fps, for the multi-frame clips.
- The settle frame at full size, for text and Devanagari.
I also probed every file with ffprobe and diffed the seam pixels. Then I re-rendered with the designer's renderer (business-templates @ 4f8ec81 + `_m/`) and re-ran the rule check: 129/129 pass (128 combos + the 2.4 s pace clip). The seam is identical on all of them.

## Verdict
**Pass after the fixes in this commit.** The motion language is right: short, calm and not filler.
- Easing: ease-out-cubic for entries, ease-in-out for exits.
- Entries are staggered at 0.085 s (Bold) and 0.10 s (Elegant). Everything settles by 1.2 to 1.33 s.
- One loud moment per frame. Elegant pops with about 3 % overshoot. Bold does a stamp punch: scale 1.1–1.2 → 0.95 → 1 while turning −10° → its resting angle. It looks confident, not cartoonish.
- Ken Burns stays ≤ 5.5 % and returns to 1.0.
- Text stays sharp while it moves (fade + 16–30 px rise, no blur).
- Devanagari shapes correctly: matras, nukta in सिर्फ़, and the rotated stamp.
- Safe zones hold while things move: Status 270–1650, Reel card ≤ 1460 and x ≤ 906, 4:5 content inside x 66–1014.

The length curve matches M1.2:
- 1 frame = 5 s.
- 3 frames = 3 × 4 s = 12 s.
- 10 items = 10 × 2.4 = 24 s, at the 24 s cap.

Sizes are well under the limit. The largest file is 2.4 MB (12 s, 1080×1920, CRF 27, no audio). The worst case is 24 s at about 4.8 MB, far below 15 MB.

## BLOCKING (all fixed here, re-rendered)
| # | Issue | Fix |
|---|---|---|
| B1 | **Multi-frame clips looked like a slideshow.** At every frame change the whole frame faded to an empty background, then replayed the full 1.2 s enter. That included the parts that are the same on every frame (kicker, WhatsApp line, quote header), so they blinked. About 0.5 s of near-empty background per cut; at 2.4 s per frame only about 0.7 s was readable. It also went against spec M1.2, which says "0.3 s cross-cut". Affected: New in, Customer love, Before/after and Product Reel at 9:16, and Reel at 4:5. | `xc` (now the default): frames cut in 0.3 s. The old item fades in 0.18 s while the next rises. Frames after the first enter faster (×0.8 duration, ×0.6 stagger, pop at 0.5 s). Layers marked `keep` hold still. Only the final loop end fades back to pose(0). Checked: 12 fps cut sheets, no text-on-text, seam identical. |
| B2 | Festival order card: the last row sat on the card's bottom edge (0 px padding) in 9:16. It would clip with Devanagari or 2-line names. | Card height = 70 + rows × line height + 26 px. |
| B3 | Price and unit ran together: "₹380box of 4", "₹5,100से", "₹990onwards" (New in, Restock, Before/after, Reel). | Unit gets a .22 em gap. |

## SHOULD (for the lead, M1 or S2)
1. **First frame = empty background + wordmark** on every clip, because pose(0) is the loop seam. The phone gallery thumbnail, the WhatsApp Status ring, the default IG Reel cover and a data-saver still all show a blank brand-coloured card. Rec for M1, pick one:
   - (a) Rotate the loop to start at the settle pose (t0 = enter end). The seam still holds, the first frame is the full post, and the enter plays at the loop point.
   - (b) Keep photos visible at t = 0 and animate only text and stamps.
   Rec: (a). It is one line in the exporter and needs no design change. Not rendered here; it needs an owner look.
2. **1-item layouts leave 40–45 % of the canvas empty** (layout, not motion; S2 ports):
   - Restock 9:16 and 4:5: one card at the top, the bottom half empty.
   - Price list 9:16 and 4:5: one row, then a gap.
   - Festival 4:5: a small card in an empty right column.
   One item is the common Restock case. The engine needs a 1-item hero (card or photo grows to fill).
3. Offer: the hero "20% OFF" comes in last (pop at 0.72 s), so the top is a hole for about 0.7 s while smaller text is already in. Start the Offer headline pop at about 0.35 s.
4. The single-frame hold (about 3.5 s) is frozen apart from Ken Burns. On small photos (Restock thumbnails, Price list rows) it reads as a still. Add the spec's `breathe` loop (1 → 1.03 → 1) on the loud element over the hold.
5. Pace at 7–10 items (2.4 s per frame, `checks/pace24-*`): with the cross-cut there is about 1.2 s of readable hold per item. That is OK but tight. M1: cap enter at ≤ 40 % of T(n).
6. Docs: `research/r1-fix2-da.md` AC9 ("≤ 6 s, ≤ 8 s at 10 items") contradicts spec M1.2 (n × T(n), ≤ 24 s). Strike AC9's numbers.
7. Reel 4:5 is one stitched 12 s video. That is right because it is a feed video, not a carousel. The lead should confirm, since D-078 only names "9:16" for stitched videos.

Fixed in passing:
- New in 4:5 broke the phone number across lines ("98765 / 43210"). Every number now uses a no-break space.
- Before/after: the "After" pill showed on bare background before the wipe reached it. Pill delayed (o 2.5 → 5).

## Gaps (not covered by M0; say so on the owner page)
- 4:5 carousels (New in, Customer love, Before/after) show slide 1 only. Slides 2..n were not rendered (same code path, single-frame length).
- Stand-in photos. Before/after uses the same photo with a grey filter as "before", so the owner should not judge the pairing.
- No 10-item clip with real distinct items (the kits have 3). Pace is shown by `pace24-*`, with 3 items at T = 2.4 s.
- No audio, no on-device playback, no WhatsApp/IG re-encode test.

## Per clip
OK = ship as is. Fixed = needed a fix, done here. No clip is dropped.

| Template | 9:16 Elegant | 9:16 Bold | 4:5 Elegant | 4:5 Bold | Notes |
|---|---|---|---|---|---|
| New in | fixed B1 B3 | fixed B1 B3 | fixed B3, phone wrap | fixed B3, phone wrap | |
| Offer | OK | OK | OK | OK | S3 |
| Restock | fixed B3 | fixed B3 | fixed B3 | fixed B3 | S2 1-item, S4 |
| Price list | OK | OK | OK | OK | S2 1-item, S4 |
| Customer love | fixed B1 | fixed B1 | OK | OK | |
| Before/after | fixed B1 B3, pill | fixed B1 B3, pill | fixed B3, pill | fixed B3, pill | stand-in "before" |
| Festival + order | fixed B2 | fixed B2 | fixed B2 | fixed B2 | S2 1-item 4:5 |
| Product Reel | fixed B1 B3 | fixed B1 B3 | fixed B1 B3 | fixed B1 B3 | S7 |

## Owner review page
Use `mockups/r1-fix2/motion/index.html` as it is now: all 32 clips, regenerated with the fixes.
Add 3 check clips so the owner sees the honest cases:
- `checks/chk-1item-restock-9x16-bold.mp4` (shows S2)
- `checks/chk-ugly-newin-9x16-bold.mp4`
- `checks/pace24-xc-newin-9x16-bold.mp4` (the 7–10 item pace)
Put one line on the page about the slide-1-only and stand-in-photo gaps, and ask the owner S1 (a vs b).
