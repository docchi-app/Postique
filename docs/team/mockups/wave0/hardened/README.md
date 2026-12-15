# Wave 0 hardened build: what differs from the approved mockups
Everything else in `../` (the approved renders) is reproduced byte for byte apart from film grain (qa/wave0.mjs now seeds its random numbers: two runs give the same bytes; against the approved JPEGs no pixel differs by more than 24 levels).

| File | What changed and why |
|---|---|
| `tips-1.jpg … tips-5.jpg`, `tips-sheet-*.jpg` | **Handle starts empty** (owner: no placeholder handles in output). Cover: avatar only; last slide: the follow line alone, one step bolder, centred on the avatar. `tips-sheet-handle.jpg` has "@yourname" typed in: identical to the approved render. Also: the 11 px header labels are slightly firmer where the soft grey missed 4.5:1 on the default aqua (a few text pixels). |
| `wrapped-accents-*.jpg`, `dump-accents-*.jpg`, `tips-accents-*.jpg` | Each template on 8 test accents (navy, black, white, mid grey, dark red, yellow, moss, cream): type in the accent is nudged where it would vanish, text on an accent fill takes the better ink, the Dump chips go dark when the accent is pale, and the watermark is white on Dump's moss last slide. The designed colours are unchanged. |
| `wrapped-cd-face-and-empty.jpg` | The CD: a photo with a found face is slid so the face sits above the hub (left); an empty spot shows its "+" with no hub on top of it (middle, right). Photos with no face found (the samples, groups from behind) keep the approved placement. |
