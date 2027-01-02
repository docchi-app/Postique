# Six carousels: review in the app (2 Jan 2027)

Used `feat/six-carousels` (f49f0d7) as a production build, by script. Stopped at the 180K limit.
**Verdict: PASS for jobs 1 and 2, nothing that must be fixed. Job 3: PASS except All of it's Home card, not settled. Job 4: not settled.**
## Must fix
- None found.
## Small
- **Prints on photos: a print hides the first line of a three-line caption.** 390x844, 5 or 19 photos, caption of slide 2 changed to
  "Where it started / and / my people": the print lies over line 1, on screen and in the saved file. Seen in both runs; with 19 photos also
  on slide 6. One line is clear of it. No warning. **Not compared with main.**
- Long view: with a three-line title the tails of its last line touch the line below. Seen in both runs. **Not compared with main.**
- All of it, 18 and 22 photos from Home: in the two-women photo the join of slides 7 and 8 runs through one face. The app marks it "!".
  The handoff names this kind ("Face on a join"). I did not compare with a carousel on main.
## Was there before (main does the same)
- Photo on photo: the third line of a print's caption runs onto the print's bottom edge. Main's saved slide 3 looks the same.
- A 39-letter word is cut with "…" and no warning ("Thiruv…" on Out all day). Main's files for slides 1, 2, 3 and 6 have the same bytes.
  All six cut it in at least one place.
## Ran
1. **Job 1, 390x844, 18 of 18 runs finished, no page errors.** Each of the six with a third of the spots filled, exactly filled, and 4 more;
   24 photos, upright and sideways mixed. Third: words two lines longer, up to 10 slides, 2 removed. Exact: one very long word.
   More: longer words, 10 slides. All 12 that added slides reached 10. Left with Back; reopened from Home (exact and more after a full page reload).
   - Same slides, words and photo count after reopening; no slide differs beyond edge sharpness.
   - One run read "Saved ✓" in place of the photo count: the script's timing, not a fault.
2. **Job 2.** All files 2160x2700.
   - 10 runs with as many files as slides: compared by number, slide by slide. Same crop and words. What is left is the "!" badges, All of it's one
     empty spot (22 photos, 23 spots) and a few blocks on small words that I did not trace; they look the same by eye.
   - 8 runs with fewer files than slides (empty slides left out): looked at by eye only. Empty spots are the other reviewer's.
3. **Job 3, 360x800.** Template pages and editor of all six, Home cards of five: no cut words, page not wider than the screen.
   - **Not settled:** my picture of All of it's card was all black at 360 and at 390. It was the first card after the first load, 0.6 s after
     scrolling, so it may be the opening screen or a slow picture. Not repeated. The card did open when tapped.
4. **Job 4.** "Start with photos", 20 photos, 25 taps on "Another design" 120 ms apart.
   - **"Not saved" never showed, so what happens to a draft after it is still open.** No database errors.
   - This build, on-disk and in-memory profile: during the taps the database held the first design; about a second after the last tap it held
     the newest. After closing and reopening, the draft was on Home with the last design and all 20 photos.
   - Main, on-disk: the draft was there too, but the design never changed with these photos, so it is a weak comparison.
## Not run
- Closing the app within that second after the last tap. Job 4 with other photo counts or a slow phone.
- Main against Prints on photos and Long view. A real phone, Hindi.
