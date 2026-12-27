# First-time check A (27 Dec 2026)

Main at bb5ad07, vite dev server, Chromium with CDP touch, empty storage, English, 412x915 then 360x640.
Keyboard = shorter viewport; Back = history.back(). Not a real phone. Pictures: `qa/shots/first-time-a/`.
Nothing blocks. No pop-up or permission is asked before making something.

## Faults, worst first

**1. Adding photos to a full post overwrites yours, silently** (annoying, every time: 412 and a fresh 360 run)
Steps: Scrapbook page > Add 3 photos > Add (badge "3/3") > pick 1 or 2 more.
Expected: a "post is full" note, or a question about which to replace. Happened: photos 1 (and 2) are replaced; no message.
Undo brings them back, if you notice. Pictures 01a, 01b.

**2. Undo is lost after editing words and then pressing "Another design"** (annoying, every time: 3 runs, one fresh)
Steps: Start with your photos > 5 photos > Words > change the title > Photos > Another design. Wait 7 s.
Expected: Undo returns the previous design. Happened: Undo and Redo are both disabled, so a design you liked is gone.
Without a word edit, Undo works. My typed title was still there on the next design. Picture 02.

**3. Title stops at 40 characters with no warning** (annoying, every time: repeated fresh)
Steps: Scrapbook page > Words > Title > type a long sentence.
Expected: a counter or "limit reached". Happened: the rest of the typing is dropped. Even the 40 kept do not fit:
the card ends in "…". The only hint is "Line 2 of 2 · Shrinking", which I did not understand. Picture 03.

**4. Saving a one-picture post talks about carousels and makes a video too** (annoying, every time: repeated fresh)
Steps: Scrapbook page with 3 photos > Preview > Save to phone.
Expected: the picture is saved. Happened: a second sheet, "Slides · 1 image · post as a carousel" and "Swipe video",
both ticked, "Make 2 files", then a "Ready" sheet, then Download. Four taps after "Save to phone" to get there. Picture 04.

**5. "Solo cover" opens a screen called "Magazine cover"** (cosmetic, every time: repeated fresh)
Steps: Home > Stories near the bottom > "Solo cover". Expected: the same name. Picture 05.

**6. Words take much of a small screen** (cosmetic to annoying, seen in one 360x640 run; layout similar at 412)
Words panel: the "Example words / English / Hinglish" row and headings leave one field visible. With the keyboard up
(360x360) the card is a thumbnail about 110 px tall and the language row still sits above the field. Pictures 06a, 06b.

**7. "Download" gives no sign it worked** (cosmetic, seen once, web build)
Both files downloaded; the "Ready" sheet did not change. Picture 07.

## Works, but would confuse a new person
1. "Saved ✓" under the title appears as soon as you add a photo. I read it as "in my gallery"; it means the draft.
2. Home is about 8,400 px: carousels first, stories from about 5,000 px, no heading or jump to them.
3. The first Back after opening a design only folds the bottom panel; the second leaves.
4. Tapping a word on the card only selects its text box. No move, turn or resize, and nothing says so.
5. A one-slide post still shows "⇆ 1 slide", a "↔" button, a page "1", and Type offers "Animation".

## Fine
Portrait, landscape and tiny photos (the small-photo warning is clear); change, remove, undo remove; clearing a
title; emoji; fonts, effect, text colour; saved JPG matched the preview; delete draft and Undo; reload in the middle
of typing kept the word (lands on Home with the draft); 9 swipes on a carousel, none stuck (it stops at the last slide).
Drafts offer Delete only: I found no rename or copy.

## Not covered
Real Android keyboard and Back gesture; Share (no share sheet here); the Replace button; Crop; add/remove slide; saving a carousel or a
story; words and photos inside a story or a template carousel beyond opening it and swiping; Creator, brand kit,
settings; the rest of "Start with your photos" (only "Another design", which exists nowhere else); Hindi; prices.
