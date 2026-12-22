# fix-ui2 handoff (builder, branch feat/fix-ui2, base e09714d4 = feat/creator-r1-fix3)

Gates: tsc -b clean, vite build ok, creator-check 1262/1262, factory-f5 82/82, creator-share 91/91, tc-s4 (see report below). No png on this branch; 360x640 shots of all 8 jobs are on design/factory-next4 under f7/ui/.

## Done
- S9 empty band: a Creator Reel (cr-reel) was treated as a Personal Reel by `reelOpen` (Editor.tsx, `d.tpl.beat && sub === 'reel'`; a Creator never leaves sub 'reel'), so its Look half was the scrolling `vt` body with 20 px bottom pad: 16 px of dead scroll under the two rows. Now `!cr` in that test: Look is the same two strips as every other Creator job (sheet 175, body 116, nothing scrolls, 360x640 en+hi). One-word change; Personal Reels untouched.
- S9 peek: Look tab chips (`.hrow.subs`) fade over their last 28 px while more is to the right (Editor.tsx sets `data-more-x`, editor-v2.css masks it). In English the 4th chip (Colours) ended 4 px short of the edge with no peek of Motion; Hindi already peeked. The fade shows on both and does not depend on chip widths. Applies to every half-sheet sub-tab row (Personal Reel/Layout too).
- Keyboard-up bug found + fixed: with the text field focused (Words, keyboard up) the "show this line" switch (`.ci-sw`) lay over the field text on jobs that have it (Product reel). The 60 px right padding was `:not(.solo)` only; now it holds in solo too.

## Checked (360x640, en + hi)
- Prices (cr-prices) Items at half: strip + count/Reorder row whole, Per frame / Remove under the fold (scroll, by design), no clip. Words with keyboard up (viewport 340): field fully visible above the keyboard line, sheet 205..340, header gone. All 8 jobs x en/hi: sheet fits the 340 px, focused field in view.
- Look tab, all 8 jobs en+hi: every sub tab fits the half exactly (no band, no cut control).
- Cut by design (scroll in half, unchanged): Words text-size S/M/L and Music song list on cr-reel.

## Not done / notes
- Keyboard pass was emulated by shrinking the viewport (visualViewport resize); not a real IME. 390x844 not swept this round.
- Throwaway drivers lived in the scratchpad, not committed.
