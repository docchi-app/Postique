# M1 motion: clips from the REAL app engine (feat/r1f2-m1 @ 71c7ca1)
Rendered by the app's own `exportMotion` (WebCodecs H.264, real Creator docs/frames/fonts), in headless Chromium, with the mockup photo kits (K1 Gulmohar Bakes, K2 Neel Threads, K3 Hindi). Not the mockup renderer.
- `review-m1.mp4` (36 s, 1080x1060): 8 pairs, v2 sample LEFT, real clip RIGHT, labelled template · frame · look · level · items (first 4.5 s of each).
- `clips/` (28, 1080x1920 or 1080x1350): name = template-frame-look-Nitem-level[-4x5]. Per template: 1 item and 3 items at Calm/Lively/Bold (Price list: two 3-row lists, no 1-item), both looks as v2 used them, plus one 4:5 clip each (Lively, first clip only). 3-item 9:16 = the 3-frame multi-frame clip (12 s); 1-item 5 s; 4:5 5 s.
- Committed copies are re-encoded (x264 crf 27) to keep the repo small; the engine's raw MP4s were 96 MB in total (up to 11 MB for a 12 s noisy-free clip: the export bitrate is high). Picture and timing are unchanged.
- Clip names follow v2 where the frame exists in the app: Offer tag/deckle, Prices deckle/scallop, New in scallopc, Restock stamp/circle. v2 "arch" (New in, 3 items) is not an app frame: used `cameo`.

## Where the app differs from v2 (engine/templates, not motion bugs unless stated)
- The app's Offer, New in and Restock layouts are not the mockup layouts: Offer has a big "20% OFF" with the frame below (no stamped "15% OFF" box); Restock is one hero photo per frame (stamp/circle) with a headline, not the mockup's "Back in stock" card list; copy and photos differ. So the stamp slam / row / wipe moves are on different elements than v2's samples.
- Restock 3 items = 3 hero frames (n x T), v2 showed a list on one frame.
- Possible engine issues to look at: (1) Offer at 1 item: the ticket's string/knot overlaps the "%" of the big number; (2) 4:5 New in with 3 items produced 4 clips (the feed layout pages the items), only the first is committed; (3) raw export size is high (see above) though under the 15 MB gate.
- No source code changed. Render script was a throw-away page + driver (not committed).
