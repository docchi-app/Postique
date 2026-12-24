# first-user-c2 (B#5, B3#4, B#4, B2#5, B2#6, B#8, B#9)
Branch fix/first-user-c2 (from main 454b6cb). All six reproduced on main and fixed, one commit each.
- Back: `closeSheetOnPage` (platform/back.ts); Settings registers as a page. App.tsx: the import and two lines in onPop's `sviewRef.current` branch only.
- Number: hint "Enter a 10-digit number. Not saved yet."; typed digits kept in localStorage `postique.creator.numDraft`.
- Starts at: `setReel` moves the start back when the longer video would pass the song's end (the earlier start is not restored on going back to Short).
  A draft already saved in the bad state is corrected only when length or start is changed.
- Still posts: Music tool kept (D-090); "Music plays in Status"; no timer lines on motion posts.
- Colour row names the colour (nearest of the ten). Setup card: nothing ticked until picked or guessed; "Creator" pill removed.

QA: qa/first-user-c2.mjs fails on main, passes (en 390x844, hi 360x640). tsc, web and native builds, creator-check, music-home, drafts-back 26/26 pass.
music-editor: 2 fails ("released start snaps to a downbeat", 360x800 en/hi), the same 2 on main.
Not checked: real phone, Android back button, a library song for "Starts at" (own 20 s song only). Pictures looked at: en 390, hi 360 (not all four combinations).
