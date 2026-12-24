# Leftovers 1: Review DA evidence (24 Dec)
Reviewed fix/left-join at 5106c45, then only the diff 5c69f53..1706091. Chromium, no real phone, no Safari.

## Drafts (`qa/drafts-attack.mjs`, URL=built site)
| Case | 5106c45 | main |
|---|---|---|
| Tab 2 deletes and closes within 5 s, tab 1 goes on | **draft and new words erased on the next visit** | kept |
| Finishing a removal fails, the draft is edited, next visit | **erased** | not run |
| Two tabs, newer saved words | newer kept | newer kept |
| Two tabs, both unsaved | last typed kept | last typed lost |
| Type, delete, reload | stays deleted | comes back |
| Undo a delete, reload; type and change back; pq.* keys blocked | right | right |
| Draft from before the change, reload at once | words kept | lost |
| Stored time 1 h ahead (clock set back), reload at once | last words lost | lost |
| 10 drafts, question open, reload | words lost | lost |
| Delete, app hidden and shown, Undo tapped | Undo still shown, does nothing | same |

## Typing: branch 5106c45 against main, A B x5, CPU 4x, one run each, ms: median (min to max)
| | branch | main |
|---|---|---|
| light, event p95 | 168 (152-192) | 184 (160-200) |
| light, frame p95 | 136 (127-151) | 140 (129-158) |
| heavy, event p95 | 168 (144-216) | 200 (168-240) |
| heavy, frame p95 | 138 (121-186) | 154 (128-205) |

Not slower: the ranges overlap. Both fail the 50 ms limit. Only the selector in `qa/drafts-perf.mjs` was changed; the limit was not.

## Suites
Pass on 5106c45: drafts, drafts-back (both alone), drafts-last 38/38, swp-open, same, word-creator, words-switch, sheet-title, song-preview, share-choice, cut-hint (320, 360, 390), tsc, test:trending.
Red, same failures on main: creator-share (B1 "no jump", 0.1 px; twice on each side), music-song (Dhol Bounce label, 2).

## The fix, 1706091
tsc and build pass. Both erased cases above now keep the draft and its new words; every other case as on 5106c45.
Its own drafts-last: 
The other suites were not run again on 1706091.
