# Fixes from the first-time-user check (27 Dec)

Reports: first-time-check-a.md, first-time-check-b.md. Faults only; nothing here changes a design, and every saved draft must look as it did.

## F1. A picked photo keeps every swipe (branch fix/first-photo)
Tapping a photo picks it; a drag on it then moves it in its frame. Nothing on the slide shows it, and nothing but the slide numbers lets it go.
Owner's rule for words (26 Dec): "if I tap outside of the text, the selected should be gone". The same for photos:
- AC1 A picked photo has a visible outline on the slide (the look the selected words already have; never in the preview or a saved file).
- AC2 A tap outside it (paper, area round the slide), a second tap on it, or Back lets it go. The next swipe turns the slide.
- AC3 Turning the slide lets it go. A swipe that starts on a photo that is NOT picked turns the slide, as now.
- AC4 Dragging and pinching a picked photo work as now; what was moved stays moved after letting go.
- AC5 Holds after Swap, Another design, Undo, leaving and coming back, and on a photo that runs over two slides.

## F2. Adding to a full post replaces your photos in silence (fix/first-photo)
- AC6 Add on a full post never replaces a photo by itself. Where the post keeps spare photos, the new ones become spare; elsewhere nothing changes and one plain line says the post is full and that a tap on a photo, then Replace, changes it.
- AC7 Picking more than fit fills the free places, and the line says how many were left out. The full "+ Add 9/9" tile does not look like an add button.

## F3. Undo is dead after a word edit, then "Another design" (fix/first-photo)
- AC8 Undo brings back the design before, with the typed words; Redo goes forward again. Without a word edit it works today: find why the edit changes that. Memory stays bounded.

## F4. Creator: the preview is not what is saved (branch fix/first-save)
4 photos in Sold by noon: the preview shows 6 slides with "+" boxes, 5 files are saved, the last with photo 1 blurred.
- AC9 The preview shows the slides that will be saved: same number, same order, same pictures. The saved files do not change. The editor keeps its "+" boxes.
- AC10 The same for every carousel with empty places, not only the Creator's.

## F5. A long title is cut and nobody is told (fix/first-save)
Drafts are frozen: the drawing does not change.
- AC11 When words are dropped ("…"), the hint under the field says so in plain words, in place of "Shrinking"; it says "smaller" in plain words when they only shrink. No hint when they fit.
- AC12 At the 40 (or 90) character limit a line says the limit is reached.

## F6. "Solo cover" opens as "Magazine cover" (fix/first-save)
- AC13 One name on Home and in the editor, for every card, checked by a script over all cards. Old drafts keep the name they have.

## Approved 27 Dec (D-132), built in features/save-and-first.md
- "Save to phone" straight to the pictures, the video only when asked for (a one-picture post offers "Slides, post as a carousel" and a video, both ticked; four taps).
- A calmer first design for one photo ("more of this more" stands round a small picture).
- A reminder when example words or an example price are still there at saving.
## Left alone
Words panel tight at 360x640 with the keyboard; stories far down Home; "Saved" read as "in the gallery"; "1 slide" signs on a one-slide post; Download on the website gives no sign.
