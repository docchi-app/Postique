# Basic editing: Review DA 2 (tip 5d8f7f98), from the running app
Part 1 is `basic-editing-review.md`; its five findings are not repeated. Everything below was seen in a browser script (touch, Chromium) unless marked "guess".
Pictures: branch `design/edit-review-2`, folder `design/edit-review-2/`.

**Verdict: go after fixes.** No STOP. Finding 1 is the one that matters most: the new photo drag fails on the most obvious first try in Birthday wish.

## STOP
None seen.

## FIX
1. **Dragging a picked photo grabs the words over it instead.**
   - How: Birthday wish at 360x640, one photo, Photos tab, tap the photo's thumbnail (it is picked), put a finger on the face and drag. At 35, 45 and 55 % of the picture's height the "25" moves; only at 65 % does the photo. Solo cover does it at 35 % (the title). Ribbon, You & me and Trip did not at the four heights tried.
   - Sees: the number jumps in front of the face, the tab changes from Photos to Words, the photo has not moved. On this template most of the "25" box lies hidden behind the photo, so nothing shows why.
   - A two-finger pinch at the same spot does go to the picked photo, so the two gestures disagree.
   - Fix: while a photo is picked in the Photos tab, a one-finger drag that starts on that photo belongs to the photo, as the pinch does.
2. **Undo and redo of a move play the whole post again; the words are gone for about 2 seconds.**
   - How: move any words, tap Undo. About half a second later the picture restarts from the beginning and needs about 3 s to come to rest. Same for Redo and for undoing Remove.
   - Sees: an empty green box with handles and a tiny photo growing, so it is not clear what Undo did. Moving the words does not replay, only undoing it does.
   - Fix: an undo or redo while the Words sheet is open shows the settled picture at once.
3. **"Put back" on removed words does not bring the words back.**
   - How: move words, Remove them, then tap the green "Put back" above the now empty box (it is still there, next to "Words removed").
   - Sees: "Put back" vanishes, the box stays empty, the words stay gone. Only their old place was reset. After the 6 s Undo offer is gone, "Put back" is the button a person would try (guess).
   - Fix: hide "Put back" while the field is empty, or let it bring the words back too.
4. **Each photo swap stays in memory for undo.**
   - How: Birthday wish, Replace the photo again and again with 12 MP photos (3000x4000), then undo 50 times.
   - Measured (browser process, desktop Chromium, one run each): this build 529 MB with one photo, 846 at 10 swaps, 1111 at 30, 1443 at 50, 1599 at 60; still 1521 after 50 undos. Main stays between 800 and 950 MB over 50 swaps. That is roughly 18 MB per swap, and it had not levelled off at 60 although undo keeps 50 steps.
   - Sees: nothing here, no crash. On a cheap phone the browser or app may be closed by the system (guess, needs a real phone).
   - Fix: keep decoded photos for the last few steps only and decode older ones again from the file. Also check why it still grows after step 50.

## LATER
5. **A cancelled photo drag is kept.** When the system takes the finger away mid-drag (pointer cancel), a photo stays where the finger was and counts as an undo step. Words go back to their start, so the two differ. One Undo puts it right.
6. **At 360x640 the word tools are out of sight.** With words selected the sheet shows one text box; size, line up and Remove are below the edge with no hint. The handles on the picture cover size and wrap, but Remove and line up are found only by scrolling. Fix: a peek of the tool row, or the row above the box.
7. **"Put back" is a small target:** 53x17 px, 28 px high with its touch area. The bar elsewhere is 44.
8. **At 412 px a longer title is cut** ("Countdown re...") because of the two new arrows. Main shows it whole.

Second finger during a photo drag gave two undo steps: that is finding 4 of part 1, now seen on screen.

## Checked and fine
- **A. Walk**, 360x640 English and 412x915 Hindi, Birthday wish: two lines with Enter, move, resize, wrap, line up, remove, undo, redo all did what they say. Hindi letters stayed joined when wrapped. While typing steadily the words stay visible (on main the post keeps playing).
- **B. Fingers:** second finger during a word drag (the first finger goes on), cancel during a word move or resize (back to start), drag off the top and the bottom right (words stop inside the picture), flick then tap, pinch on words both ways, pinch on a picked photo (photo only), keyboard open at 360 px high (words stay in view and can be dragged, the box keeps the focus), typing three lines there, system back during a word drag and a photo drag (no error, draft saved, opens again). The editor page itself does not scroll at 360x640, so a drag from the empty picture moves nothing.
- **C. Saved = preview** after moving and resizing (one field also wrapped): image and Home card on Birthday wish; video frame at 3.2 s and Home card on Solo cover and You & me. Same places and same breaks by eye; differences are thin edge lines from the different sizes (at most 0.5 % of pixels off by more than 40 of 255 in the files, 1.4 % in the small cards).
- **Creator, unmoved:** saved image of "Announcement" (Countdown reveal) and of "Twelve frames, one year" is byte for byte the same file as on main.
- **D. Old drafts** made on main (efd6df1), opened here in the same browser profile: Birthday wish with changed English words and Solo cover with Hindi words save a 4K image with no pixel different. You & me and Ribbon look the same in the editor, pixel for pixel. Moving words in the three story drafts then showed "Saved".
- **E. Unmoved templates:** `place-lab same`, run alone: 594 frames against main, 0 differ.

## Not checked
- A real phone, the Android app, native share, Safari. The Share button itself was not pressed; only saved files were compared.
- Finding 1 was tried on 13 templates, at four heights along the middle of the picture and only for the first photo: 2 fail. Words moved onto a photo by the person were not tried.
- Change photo inside the walk at 412 in Hindi. Replace was used only in the memory run.
- Carousels and Creator beyond the points above. A whole video was not compared, only one frame of each.
- Memory: one run per build; the browser frees memory when it likes, so read the trend, not single numbers.
