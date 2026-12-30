# First-time check B (27 Dec 2026)

Fresh storage, English, Chromium with real CDP touch, 412x915, then a spot check at 360x640. Not a real Android phone:
the keyboard was faked by shrinking the viewport and Android Back by browser back. Pictures: `qa/shots/first-time-b/`.

## Faults, worst first

**1. A tapped photo swallows the swipes (blocks; seen twice, the second time from a fresh start).** `01-swipe-moves-photo.jpg`
Steps: Start with your photos, 8 photos. Swipe to slide 3. Tap the photo. Swipe left or right, starting on the photo.
Expected: the slide turns. Happened: the slide stays on 3 for every swipe and the photo is moved inside its frame ("Put back" appears).
Nothing on the slide shows that the photo is selected. Tapping the photo again, tapping the top of the slide and tapping the dark
area above it did not release it. The slide numbers still work, and swiping works on other slides. The move is kept in the draft.
First seen after Swap on a 20-photo post. Probably the owner's "swipes stop after several actions".

**2. Creator: the preview is not what gets saved (annoying, close to blocking; count and notice seen twice, pictures compared once).** `02-preview-vs-saved.jpg`
Steps: Creator, Sold by noon, Add 4 photos, Preview. Then Save to phone, untick Swipe video, Make, Download.
Expected: the 6 slides just previewed. Happened: the preview has 6 slides, with grey "+" boxes on 5 and 6. Five files are saved:
one page is gone and the last page shows the first photo again, blurred. The save sheet says "1 empty page is left out. Other empty
spots repeat your photos", but the preview shows neither.

**3. A long title is cut with "…" and saved like that (annoying; cut seen twice on two designs, saved file checked once).** `03-title-cut.jpg`
Steps: any carousel with a one-line title (Just one photo; Sold by noon), type "Goa trip with the whole gang and more".
Expected: two lines, smaller type, or a clear "too long". Happened: "Goa trip with the whol…" in the preview and in the saved slide.
The only hint seen was "Line 1 of 1 · Shrinking", which does not say that words are being dropped.

## Works, but would confuse a new person
1. **Template words take the slide.** With 1 photo the first design is "more / of this / more" in huge letters round a small photo. `05-one-photo-big-words.jpg`
2. **Left-out photos are easy to miss.** 12 photos give "9 in, 3 not used", 20 give "16 in, 4 not used". The line under the slide then
   talked about moved photos, not left-out ones. The "+ Add 9/9" tile reads as an add button although it is full (with 1 photo: "Add 1/1").
3. **"Save to phone" does not save yet.** It opens a sheet with Swipe video already ticked and a button "Make 7 files", then needs Download. `06-save-sheet.jpg`
4. **Example words are saved as yours.** With nothing typed, Sold by noon saved "₹2,400 / message to order". In the Words tab the fields are labelled only "Words", one per slide heading.
5. **360x640:** tapping a word opens Size and Turn and the slide shrinks to about 100 px wide. `04-360x640.jpg`

## Brand kit: not there
No brand kit or "Your shop" can be found on Home, in Settings (only Drafts, Privacy, licences) or in the two Creator editors opened.
The code has it behind `creatorR1` (`src/ui/shellFlags.ts`), off by default. So fill in, use, change and old-draft checks were not done.

## Covered
1, 2, 3, 5, 8, 12, 20 photos (portrait, landscape, square, one 240x135): every start opened a design; no crash or page error.
Another design (all 4 for 1 photo; up to 10 per set for 2, 3, 5, 8). Swipes, words, leave and reopen on a 20-photo post: fine apart from fault 1; Swap was tapped but its result not checked.
Save of 6 slides: in order, last slide matched the preview, Cancel works while making (browser Back did nothing then, seen once). Creator: Sold by noon twice (the second time opened clean), Tips carousel opened.
Settings, Drafts, See all and a draft's menu open, and Back returns to where you were. The licences sheet opens.

## Not covered
For the offered designs only the first slide was looked at, so face cuts and repeats on later slides are unchecked (the app itself says
when a photo is used more than once). Replace (file picker), Remove, + / − slide, Look, Colour, Type; other Creator templates to a saved
post; the Privacy page's content; a real keyboard; a real phone.
