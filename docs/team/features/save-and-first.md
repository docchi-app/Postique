# Saving straight away, a calm first design, a reminder about example words
Owner, 27 Dec: "Do all 3 abc" (D-132). Comes from the first-time-user check (first-time-fixes.md). No live design changes; saved files and old drafts stay as they are.

## A. "Save to phone" saves the pictures at once (branch `feat/save-now`)
Now: the button opens a sheet with "Slides" and "Swipe video" both ticked, then make, then save: four taps, and a video nobody asked for.
- A1. In the preview, **Save to phone** opens the Save sheet, which starts at once: makes the pictures, saves them, says "Saved to your gallery" (web: "Downloaded"). No choice first. Progress and Cancel are there from the start, also for pictures; Cancel saves nothing more and says nothing alarming. If some pictures were already written, say how many.
- A2. After saving, the same sheet offers: **Share** (these pictures), **Make a video too** (only then is a video made; carousel: swipe video, single: the moving video where there is one), and Done. A video is never made, and never ticked, unless asked for.
- A3. **Share** in the preview: makes the pictures, then opens the phone's share list. It does not save to the gallery first. Where the browser refuses because the tap is too long ago, the sheet stays ready with one Share button.
- A4. One picture is called a picture: no "Slides", no "post as a carousel" for a post of one slide. Text counts are right for 1.
- A5. "Made with Postique" can be switched off BEFORE saving: a small switch in the preview above the buttons, on the same value as today (`d.watermark`), and the preview shows the change at once. It leaves the Save sheet.
- A6. Today's notes stay, but never stop the save: small photos ("may look soft", with its link) and empty spots are said on the result. No photos at all: today's "add photos first", nothing is made.
- A7. A failed save: today's words, with Try again. Saved twice by mistake: the button is dead while it works.
- A8. Unchanged: file names, sizes and bytes of the pictures; the gallery folder; markExported; puzzle posts save their tiles; Creator drafts and old Reel drafts keep a path that works (a Reel draft still makes its video).
Checks: new `qa/save-now.mjs` (one slide, carousel, puzzle, Status; save, cancel, share, video after, switch off, no photos, soft photo, failure and retry; 360 and 412), and the old save checks changed only where the taps changed, each change named in the handoff.

## B. A calm first design for one photo (branch `feat/calm-first`)
Now: one photo mostly opens "Round again" (huge words round a small picture).
- B1. With exactly ONE photo the order is: Right here (one big photo, one word), Look again, Round again, Oh and. A face fault (cut or covered face) still counts for more than this order; so does a blurred or dark photo fault, as today.
- B2. All four stay under "Another design". With 2 or more photos nothing changes, not one place in the order.
- B3. It must not be slower, and the design shown first is the one that stays (no switch after opening).
Checks: a unit test for 1 photo (order, face fault wins, 2+ unchanged for the ten test sets), one browser run at 360 and 412, pictures for the owner.

## C. A reminder when our example words are still there (branch `feat/example-words`)
- C1. On Save to phone or Share, if the post still shows our example words, one small sheet first: "Still our example words", up to three of them as written (then "and 4 more"), **Change them** (main) and **Save anyway** (Share: "Share anyway"). It never blocks.
- C2. Counts: a visible field that still equals the template's own example (English or Hinglish set, right look and slide count), when it says something only the person can know: a price, number to call, handle, date, place, name, title, message. Prices (₹ or Rs) and contacts are listed first.
- C3. Does not count: words of posts made with "Start with your photos" that are true of any photo (the plain words, `isPlain`; designs about "any"), empty or hidden fields, slides that are not saved, "Swipe" and page numbers and other small furniture. The builder prints the list for every template into the handoff; the lead reads it.
- C4. **Change them** goes back to the editor with the first such word selected on its slide, keyboard not up. Back or a tap outside closes the reminder and saves nothing.
- C5. Asked once: after "Save anyway" the same words are not asked about again while the post is open. New example words (Another design) ask again.
- C6. Hook: between the preview's buttons and `onExport`, not inside ExportSheet (A owns that file). Creator drafts: not asked.
Checks: unit test of the finder over all templates; `qa/example-words.mjs` at 360 and 412.

## Together
Order: small faults round 2 is released first; then A, B and C are joined, reviewed (Review DA) and released. The owner gets pictures of the new save sheet, the reminder and the first design. Plain English only (Hindi paused), touch targets 44 px, Back works on every sheet, `qa.md` "UI polish".
