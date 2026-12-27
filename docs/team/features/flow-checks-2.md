# Flow checks, group 2: old checks brought to the save-at-once sheet

Branch `qa/flow-2`. Only the taps changed, except where "replaced" says otherwise. No `src/` change.
"Old" = the same red line comes from the same script on `origin/main`.

| script (`qa/`) | before | after | old red lines | new red lines |
|---|---|---|---|---|
| music-save | tapped the old sheet | 36/36 | none | none |
| music-exports | tapped the old sheet | 7/7 | none | none |
| music-lib | no save taps | 36/36 (needs `npm run build`) | none | none |
| reels-ui | tapped the old sheet | stops early | Reel tab, last tile, 3 tile-motion lines, then timeout at the Short/Long buttons | none seen |
| reels-shots | tapped the old sheet | stops early | two `.rl-tiles` found | none seen |
| trending | tapped the old sheet | 25/25 (QA build URL set only for the run) | none | none |
| seq-editor | tapped the old sheet | all passed | none | none |
| seq-saved | tapped the old sheet | 5 red | 4 `d-out-all-day` lines, the empty-spots note wording | none |
| seq-memory | tapped the old sheet | stops early with its default template | no "Photo dump" card; two file inputs | none |
| trans, tc-s2 | no save taps | exit 0 | none | none |
| tc-s4 | no save taps | 32/36 | 4 "SF3: 4:5 Music panel note" lines | none |
| enter-ui (`export` part) | tapped the old sheet | 12/12 | none | none |
| notify-plan, notify-copy | no save taps | green | none | none |
| notify-ui | no save taps | 152/156 | 4 "TAP" lines (main needs `npm run build` first) | none |
| save-now, new part `reel` | missing | 6/6 at W=360 | none | none |

## Replaced (same question, new sheet)
- music-save: the music line is read under the loader while the video is made (was: on the choice screen). "Made with music"
  results come from Share (nothing saved); "Saved with/without music" from a second run with Save to phone. The offline case
  presses Cancel first, then removes the track and the network, then makes from the sheet's button.
- reels-ui: "the export sheet says 17.6 for Long" is now "the video it makes is 17.6 s". NOT REACHED (old failure before it).
- reels-shots: waits for the result video, not the choice screen. NOT REACHED.
- trending: "nothing queued before the save button" uses Share (made, not saved), then the sheet's Share; the second save of
  the day is Save to phone.
- seq-editor: "3 images" on the choice screen is now 3 pictures in the result.
- seq-saved: "Make N files" count is now the number of files downloaded.
- seq-memory: downloads are caught from before the tap; video=1 taps "Make a video too". Checked with a temporary copy
  (template "Album pages", first file input): 5 slides and the video.

## Seen, not changed
While a Reel's song is still loading, the Save sheet's line under the loader says "without music" for a moment, then
"with music" (`src/ui/ExportSheet.tsx`, `musicLine`). The expression is the same on main (there on the choice screen), so it is
not new; hiding it would be a visible change.

## Not tested
The export parts of reels-ui and reels-shots; enter-ui `draw` and `creator`; width 412; the app (Android).
