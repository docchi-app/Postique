# Music tool at the half detent — fix/creator-music-half

`before-*` = main 8bd440a, `after-*` = the fix. `<size>-<lang>-half|full`; Flash-cut draft with Desi Swag (the template that also has the Short | Long split, the tallest case).
At half the song row, "Starts at" and the waveform come first (CSS `order`), the Short | Long split, notes, sync and volume follow below and scroll. Full is pixel-identical in the sheet.
Measured by `qa/music-half.mjs` (waveform bottom vs the bottom of the sheet's scroll area): before cut 61 / 37 / 24 px at 360x640 / 360x800 / 390x844; after clear by 7 / 31 / 44 px.
