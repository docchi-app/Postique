# Second review: long words (branch `join/long-words`, commit dc38f834)

**Verdict: PASS.** No must-fix findings. The two faults of the first review are gone. A few gaps are listed under "Did not run".

## Must fix
None.

## Small
1. Just one photo, title of 40 letters ("Thiruvananthapuram and Kanyakumari trips"): the words can be moved up and down but not to the right.
   A drag of 25 px right leaves the ring at 49..310; on main it goes from 49..302 to 60..312. The two larger lines already reach the same
   right limit, so there is no room left. Follows from the larger letters; I would leave it.

## Was there before (main does the same)
2. Trip ticket, Label style, Place: words between about 271 and 288 wide stay on one line, and the plate behind them leaves the ticket by up to 8
   (ink to 339.7, ticket ends at 332; "WWW MMM wide words"). With two spaces typed after "Mummy Papa aur poori" it reaches 347. The letters
   themselves stay on the ticket. Same pixels as main.
3. "Another design" can land on a design that cuts the long title with "…": All mine ("Thiruvananthapura…"), Left to right
   ("Thiruvananthapuram and…"). These are not among the three templates. All mine was compared with main; Left to right was not.
4. "Another design" shows Both sides without the typed title, because that design has no title. The next press brings the words back. Main too.

## What ran
- **Job 1.** Read the diff. Words just under and just over the free limit in Place, Passenger, Date and Seat, 7 phrases (English, Hindi, wide
  letters, letters with tails), some with two spaces after: 144 pictures in Original and Label. All 72 under the limit have main's pixels; all 72
  over it are whole, change to the new look and stay inside the ticket and clear of the next column (item 2 aside).
  Hindi letter by letter: 7 phrases x 4 fields x 5 styles = 140 runs, at most one step to two lines, never back, no size jump up, no "…".
  Deleting: the drawing depends only on the words, so those same steps cover it; I also deleted in the app (English).
- **Job 2.** 390x844 (Place, Passenger, Seat) and 360x800 (Place, Date, From), window 290 shorter with the box in focus. "Line 2 of 2 · Made
  smaller to fit" comes in the same step as the second line and not before; no flicker; the ring sits on the words. Deleting gives the same
  states back, within 1 unit. Hint and ring follow about 0.3 s after the last key, and the card replays after typing; the replay is on main too.
  At 390 on all three templates: Undo, Redo, close and reopen keep the words and the ring. Moves with long words: Just one photo and Sold by noon
  move, and keep their place when reopened. Trip ticket's words are fixed by design.
- **Job 3.** Two sets of photos (4 at 390, 7 at 360), 6 presses each, long English and Hindi words in the first three fields. No error, never
  stuck. The title is kept in every design that has one; Just one photo came up and shows it whole on two lines. Which fields kept their words was
  the same on main for the first set.
- **Job 4.** With own photos and 40 letter words: Trip ticket picture, Just one photo and Sold by noon (6 slides each). First slides and the ticket
  compared with the screen by eye: same lines, same breaks, nothing cut. Trip ticket video (1080x1920, 7 s): at 0.7 s Place and From are whole,
  at 1.5 s and at the end all fields are whole and look like the saved picture.
- **Job 5.** Drafts made in main's build and opened in this one from the same browser storage, all three templates. "Goa trip" and "Rishikesh and
  Haridwar": 0 pixels different from main in all six. The 40 letter draft differs, as intended, and is whole.

## Did not run
- Job 1: the limits in Poster, Handwritten and Rounded. The first set of phrases never reached the limit there; Hindi typing did run in them.
- Job 2: Undo, move and reopen at 360x800; Hindi typed in the app itself (done on drawn frames).
- Job 4: slides 2 to 6 were saved but not looked at one by one; the video was checked by eye, not by pixels.
- A real phone.
