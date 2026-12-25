# feat/hide-join-b: results (stopped on the lead's word). Merged by the lead at 0ae2b5f
Built from feat/hide-join + origin/main + origin/feat/hide-reels (7097e62). Main = 020ed81. One browser script at a time; main was run only when the branch was red.
Runs were on 9d55a98; the one app change after it is 0ae2b5f (below).

## App change
`share.css`: the share sheet's grab handle gets `flex: none`. It was squashed when the sheet overflows, so Video / Photo moved the sheet 0.06 px (creator-share B1, on main too).
After the fix the B1 part passes; the full creator-share was not run again. D2 thumbnail passes on both sides.

## Red on the branch only: none found
| Script | Branch | Main |
|---|---|---|
| scroll-lock | 41/43: CREDITS close, EDITOR Back to Home position | same 2 |
| drafts-export | AC7 stops: no words field after "Words" on card 0; AC6 not reached | same stop |
| creator-share | 95/96 (B1, fixed after) | 93/96: B1, and D5 twice (the test follows the hidden Reels) |
| datecopy | 5 FAIL: "2026" words on w5-album, w5-torn, w3-wrapped12 | same words |
| creator-b0 | crash, reading 'id' of undefined | same crash |
| r1-ux-fix | 2 FAIL: chat crop start, names hint | same 2 |
| creator-editor-layout | hit my 600 s limit after 202 ok; no verdict | limit after 173 ok; no verdict |

## Pass on the branch
seq-editor, drafts-last 62/62, share-choice 21/21, first-user-c2, safezones, exports (5 templates), r1f2-codec, r1f2-fix2, r1f3-layouts, retired 22/22, creator-a, creator-reopen 35/35,
r1-review-fix 33/33, r1f2-words-overlap, teach-home, teach-editor, first-user-a 54/54, first-user-c1, cut-hint, words-switch, word-creator.

## Scripts that block a release
- android.yml: notify-plan, notify-copy, notify-ids, bitrate, video: all pass here. Its emulator jobs (audio-sync among them) cannot run here: not run.
- pages.yml: creator-check: 3456/3456 and docs 1263/1263 pass.

## Not run (queue stopped)
- With "Hide join 5": drafts (stopped midway, no result), drafts-music, drafts-reel, drafts-shots, notify-ui.
- Share-in: swp-open, swp-gone, swp-late, swp-review-swap.
- Reels: reel-phone, reel-look, reel-fixes, reels-ui, reels-exports, reels-shots, wave3-reel, wave3-reel-ui.
- Music: every music-*, song-preview, hits-mine, licence, beat-marks, beat-zones, audio-sync.
- Words and editor: word-edges, word-fixes, word-slides, word-size, word-carousels, word-drag, sheet-title, sheet-band, sheet-touch, sheet-sweep, overlay-touch, pinch-rim, back,
  editor-audit, editor-taps, editor-v2, enter-ui, undo, polish-check, polish-shots, text-shots, home-tabs, late-faces, trending, nativesave.
- Export and carousels: rungb, vrung, slowcancel, transitions, tc-s4, tc-s3-equal, ekdor, ekdor-ui, join-crop, wave0*, wave1* (the editor ones are 3a's), wave3, wave3-ui, seq-cycles, seq-saved, seq-sheets, r5-hide.
- Never queued: audit-ui, contact, shots, editor-shots, editor-perf, drafts-net, drafts-perf, feed, same, photo-pan, iso-*, creator-lab, creator-proof, place-lab, enter-lab, polish-a-shots, r1f2-*-shots, reel-phone-mp4,
  and the creator sheet makers (creator-diff*, f4-sheet, fest-fit, r5-festival, reel-shots, tc-s3-clips, pair-views, headline).
