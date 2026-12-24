# Review: the glide into the editor (3674bc97 against feat/brand c75d563)

**GO.** No MUST. Two SHOULD, five LATER. No words, draft or history entry was lost in any run, and no cover was left behind.
Built both commits and ran them side by side in headless Chromium (touch, 1x to 6x slower CPU). "Same on feat/brand" was run there unless marked "by reading".

## SHOULD
1. **Back leaves the editor instead of closing what the person just opened, while the cover fades out.** Once the editor is there the cover lets taps through
   (`.arv.landed`), but `arriving()` stays true until it is gone, about 0.35 s at 1x. A tap on Preview in that time opens Preview; Back then goes to Home.
   - Cause: `closeTopOverlay()` in `back.ts` and `covered` in `onPop` ask `arriving()`, which does not tell "still covered" from "landed, tools usable".
   - Reproduce: open a card, tap Preview the moment the editor mounts, Back 60 ms later. 3 of 3 (phone Back, browser Back, phone Back with reduced motion; 4x).
   - feat/brand: 0 of 2, Preview closes and the editor stays. Nothing is lost: edits are saved on the way out.
   - Whoever fixes it must keep `leave.cjs back@mount,native@mount` green: Back on the mount frame has to leave.
2. **The rehearsal can run during the opening.** `quiet()` in `rehearseRoom` does not ask whether the opening still plays.
   - Creator Home in a new tab, 1x: rehearsal at 1483 ms, opening gone at 1876 ms (1 of 1). At 6x it ran after the opening (3869 against 2653 ms; 1 run).
   - No long task (50 ms or more) at 1x, so no visible hitch was measured. At 6x a 99 ms task sat on it.
   - Only with Creator on (`postique.dev.creator`), which is off by default: people do not get this today. feat/brand has no rehearsal.

## LATER
1. **First opening of a shape: the tool panel's top edge is in the wrong place, then changes in the fade.** Not Creator (it measures first).
   First opening 8 of 10 (all but the two carousels at 390x844), second opening 0 of 10. Shell / editor top edge in px:
   ticket 527/607 (390x844), 380/433 (360x640), 308/361 (320x568); puzzle 527/566 and 380/388; carousels at 360x640 380/362; `d-just-one-photo` at 320x568 308/334.
   The tool icons and labels under it do not move. feat/brand has no shell, so nothing to compare.
2. **Creator at 320 wide: header and tools shift by 6 to 20 px when the editor takes over** (2 of 2). Creator's Home is laid out 331 px wide on a 320 px screen, the editor 320.
   The too-wide Home is the same on feat/brand; the glide only makes it visible.
3. **A saved Creator draft opens with "Preview" in the header and no tools, then "Share" and three tools.** By reading, not run: `restore` calls `bringForward` without the draft, so `OpeningShell` has no `d`.
4. **The remembered place can be a stale one.** By reading, not run: `places` is keyed by screen and shape only. A draft left with its tools closed or full stores that place, and the next template of the shape glides there first, then corrects.
5. **`qa/back.mjs` stops after 10 checks** (looks for the card "Photo dump grid", no longer on Home) and `qa/drafts-back.mjs` fails 2 of 26 (add + remove a slide). Both the same on feat/brand, so not the glide, but the hand-off's "green" does not hold for this commit.

## Asked, and what came out
1. **Joins.** Name, arrow, button and tools match the editor within 1.5 px, same words, same count: 6 designs at 390x844 and 360x640, two openings each (24 of 24).
   Music and Hindi do not show: the shell uses the editor's own lists (`ownTools`, `creatorToolIds`), and no text or count differed. Only the panel edge above (LATER 1).
2. **Back.** `leave.cjs` 12 of 12 at 4x. Phone Back twice (at once, 120 ms apart): Home, then the app goes to the background; browser Back twice (at once, 80 ms apart): Home, then off the site.
   Both the same on feat/brand (1 run of each per build). A second card tapped under the cover does nothing; another card right after Back opens normally.
3. **Rehearsal.** No `localStorage` or draft database write (1x and 4x; storage equal before and after). A tap restarts its wait (by reading).
4. **Drafts.** Words typed within a moment of the editor mounting, then Back 30 ms later, 4x: stored 9 of 9. `leave.cjs resume,drafts` green. Page frozen 2 s in mid-glide: the editor opens, no cover left (1 run).
5. **Errors.** One run each at 4x: sample photos blocked, reduced motion, phone turned in mid-glide and at landing: the editor opens, no cover left.
   Without Web Animations the app goes blank on opening a card, **the same on feat/brand** (`animate is not a function`); the cover is removed there.
6. **Landing.** The cover's last box equals the editor's picture (within 0.5 px) in all 24 openings, and at 320x568. From boxes per frame, not from looking at pictures.

Tap to settled, ms, medians of 3 openings. 4601 = feat/brand, 4602 = the glide. "settled" is when no cover or screen transition is left; the glide's tools already take taps at "landed".

    4601 cpu 1 d-just-one-photo editor 232 | settled 819 | settled all 828,819,772  
    4601 cpu 1 ticket editor 369 | settled 954 | settled all 989,954,931  
    4602 cpu 1 d-just-one-photo cover 11 | editor 309 | landed 309 | off 344 | settled 655 | settled all 723,653,655  
    4602 cpu 1 ticket cover 11 | editor 308 | landed 308 | off 340 | settled 664 | settled all 746,654,664  
    4601 cpu 4 d-just-one-photo editor 873 | settled 1588 | settled all 1588,1488,1777  
    4601 cpu 4 ticket editor 1650 | settled 2325 | settled all 1851,2325,2866  
    4602 cpu 4 d-just-one-photo cover 39 | editor 774 | landed 774 | settled 1260 | settled all 1500,1260,1017  
    4602 cpu 4 ticket cover 54 | editor 1125 | landed 1125 | settled 1711 | settled all 1690,1738,1711  

At 1x the glide is settled sooner on both designs. Part of the 4x runs shared the machine with other tests, so do not lean on those.

## Not checked
- A real phone, the Android app, its keyboard, safe areas, WebView; TalkBack and focus under the cover.
- Frames by eye (colour, blur, flash inside the picture): only positions, sizes, opacity and texts were measured. `frames.cjs`, `film.cjs`, `first.cjs` not run.
- `home-tabs.mjs`, `opening-ends.mjs`, `creator-*.mjs`; `qa/creator-back` does not exist here. `back.mjs` past its 10th check.
- Hitches in moving cards or scrolling from the rehearsal (only long tasks measured), a tap while it runs, a tap in the first second.
- A template that throws while it draws, a very slow draft read, notification taps and Share into Postique during a glide.
- Hindi switched on, Reels, Templates for this song, the wide (900 px) layout, Creator at 6x, `launch.ts` in the app where it meets the glide.
