# fix-ui handoff (builder, branch feat/fix-ui, base 1f2834f)

Done (code): BLOCKING 5, 6; SHOULD 8, 9 (partly). Gates green: tsc -b, vite build, creator-check 1262/1262, factory-f5 82/82, tc-s4 36, creator-share 91/91.
Measured with a throwaway Playwright audit at 360x640 (en+hi, 7 jobs x every tab; flags any control cut by the sheet's bottom edge).

- B5: the Items "+60 px" half cap (`.editor.v2.cr-it`) was overridden on short phones by `.a-sheet { --a-half-x-t: 18px }`. Now set on `.a-sheet`. At 360x640 the half is the full cap, so the Items half packs compact: no gaps between the first rows, strip first (Reorder/count row and Per frame follow under the fold), 20 px Hindi caption line, 24 px bottom pad. No caption or thumb is cut at rest, en + hi, all 7 jobs.
- B6: "Hide name line" is a labelled 44 px row with the switch, first row of Items (love). Hint text moved to the end of the panel.
- S8: tools.tsx order is Items · Words · Look · Music for every job (Music only when hasVideo, unchanged rule).
- S9 partial: Look tab chips use 14 px side padding. Scroll end gap is 17 px at 360/390. In the Product Reel's own Look tabs the chip rule did not take effect (rests unchanged: 4th chip ends ~7 px from the edge, no peek of Motion), and the half-detent empty band under a short row is NOT fixed: the half height is one measured value per template (Editor.tsx, forbidden). Needs the lead's call: allow a small Editor.tsx change, or accept.
- Not done: shots to f7/ui/ (no png on code branch; not taken), the 8th job (Prices) not audited (needs a price list), keyboard-up pass, 390x844 full sweep (only reel Look checked).
- Remaining cut-ins that scroll by design: Words, Music at half.
