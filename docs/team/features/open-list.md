# Open small things (moved out of NOW.md on 25 Dec 2026)

## Photo carousels batch 1 (D-100), on main 23 Dec
12 designs, ids w5-*, merged from feat/carousels-1 @ 6dd02c7 with the owner's OK.
Owed after: Hindi native read, real phone, swipe video check.
Home speed: at rest 50 ms a frame (67 before); scrolling hard 50 ms against 33, more stalls, page 46% longer. Album builds 5 papers at launch (~150 ms on a computer): follow-up.
Known limits: Photo on photo cuts a face at the far right of a wide photo just before the closing slide; some prints cover part of a face behind them; very long Hindi captions end in "…" in Photo on photo, Photo issue, White room; notification names differ from card names for 3 (homeSplit.ts NOTIF_NAME).
Birthday carousels PARKED by the owner: feat/birthday-carousels @ 48359b1e.

## Basic editing, still open
By eye: a cover title's 2nd line runs over the sample head; dumpgrid note's 2nd line rises onto the sample face. Reel thumbnail with a moved photo not checked. After slice 4: Aa, then 6. Fresh session per slice, Review DA before main.

## Next release list
- qa/enter-ui.mjs section 7 can fail on chrome: it measures the moving shine, not the letters (tapped by hand 24 Dec: both lines select the title). Same screen: the dashed word outline looked smaller than the two lines just after the sheet closed; check whether it settles.
- A soft photo's amber "!" dot showed after a draft was reopened but not in the first session (tester, not checked on main).
- Round-5 LATER items: research/r1-round5-review.md on da/r1-round5-review (Festival empty bands 203 to 242 px, up to 371 px in round frames without names).
- cr-fest round frame with 2 photos a page and ba-reel916 on paper: not reproduced with default settings, try those settings.
- Two photos in round Festival frames; Before/after Reel on paper leaves the bottom empty; extreme price over the page number in Two columns; Festival days after 2027.
- Better chat header detection; the cut hint is below the fold at half sheet; the full sheet covers the page chips.
- Teach rows 8-12, 15-17, 19, 22, 23, 25, 27, 28; da/r1-ux-review items 7, 8, 10-14; r1-final-recheck N4-N6; r1-last-batch 2 LATER.
- "Remember products" is dropped (D-098).

## From the photo-moving check (27 Dec)
- Print shadows of the older templates (`src/engine/draw.ts` ~453, blur 16 and offset 6 in device pixels) do not scale: the small preview shows them heavier than the saved picture. Fix the PREVIEW only (scale by preview width / saved width); saved files must stay as they are. Many templates do the same (`grep shadowBlur src/templates`).
- `qa/photo-pan.mjs perf` fails when run beside another suite: run it alone. Part `pixels` was not run.

## From the first-time check and its fixes (27 Dec)
Same on main before the fixes unless it says otherwise. "Read" = seen in the code only, not reproduced.
- The "Too long" line for a cut title under 40 letters shows only while typing; with the keyboard away nothing says it (new line, limit accepted).
- Another design after a word change, then Undo: the open post and its copy in Drafts are the same post twice. Read.
- Swap waiting on another slide: Back ends Swap, the photo stays picked, a second Back lets it go. Read.
- Preview byte-compare is not stable for Album (main against main: 0 of 3 equal) and once for Six yards at 412: do not read a difference there as a fault.
- Exported file names still use the template's own name, not the card's name.
- Preview against saved file with a filter, motion or music on: not checked. Preview speed and memory: not checked.

## From round 2 (28 Dec), can wait
- 130% text and a draft that can't open: Home still moves 12 px (DraftRow.tsx ~105). A drafts list slower than 2 s moves Home twice (~102).
- Sideways at 130% text a carousel's tool panel has no body height (old).
- After the first draft is made, Back to Home on a fast phone shows the tapped card 142 px lower (old). `qa/scroll-lock.mjs` ~208 passes or fails by speed for that reason; it should ask "is the tapped card where it was?".
- A WAV song on the Flash-cut Reel can say "isn't on this phone any more" (Reels are hidden).
- A reopened Creator Items post with a photo can be shorter and scroll (Creator is off).
- `qa/keyboard.mjs` creator b2 "a tap on a photo / an empty spot lets go" fails on the live version too.

## From save and first (28 Dec), can wait
- At 360x640 Share is partly below the fold in the Save sheet when both notes show (soft photos and empty spots).
- A lone word such as "down" (In the car) reads oddly in the example-words reminder. The reminder has no ✕.
- `qa/nativesave.mjs` has no case for "stopped after 2, then a video" in the app; its 4 "discard prompt" lines are old and need new words.

## From the template page (30 Dec), can wait
- At 360 px with 130 % text the "3–10 slides" pill runs under "New" on small cards (Home has the same, older).
- A "new designs" notification tapped while the editor is open lands on Home at the old scroll place (older; seen on the dev server only).
- Product carousel, slide 4: an empty white pill when Handle is empty (older; the design is frozen, so it needs a new id).
- `qa/drafts-back.mjs`: "untouched" fails because opening a draft rewrites its `updated` time (older).

## From the Save sheet fixes (30 Dec), can wait
- A second tap on the dark area round the example-words reminder still closes it.
- ✕ and Cancel still differ in four places (sheet-small-handoff.md, "Where ✕ and Cancel still differ"): needs a decision.
- A thumbnail tap ignores a strip of the photo narrower than a quarter of the photo or slide.

## From small faults round 3 (30 Dec), can wait
- After Another design, Undo and the app closed with the editor up, the post is in Drafts twice. The repair (4f421a88 on fix/small-faults-3) was left out: it could store a post without its photos. What a new try needs: small-faults-3-review.md.
- A tap where Undo was after coming back from the background, when the line has gone, opens the card under it.

## From photos left out (30 Dec, features/left-out-review.md), can wait
- The shape check takes a `from` the design can never hold; "Check again" fails on a `from` design with fewer photos (no normal way there).

## From small faults round 4 (30 Dec), can wait
- 10 unfinished drafts, the "Delete an unfinished draft?" question up, then a reload: the words typed just before it are lost. Keeping them is small, but the post would come back at a later start: needs a decision.
- The same loss one more way: 10 drafts, the only saved one has newer words of its own, and a new post waits for room when the page goes away. The draft and its words stay, the waiting post is lost without a word (`src/drafts/db.ts`, finishLast).
- `check` in `src/ui/useAgain.ts`: a photo placed by hand within one redraw of the answer could still be lost (read, not seen). Closing it: leave the post alone in the update when it has a held slot.
- The same question up: the words box keeps the focus, so typing still goes into the post behind it.
- Two tabs: a Saved draft can go for a post that is then declined in the other tab.
- The page dies right after a Saved draft was removed for room: the next start says nothing about it.
- Over 20 picked: the line never says that faces were not checked, and there is no Check again.
- Another design on a post with a photo behind it: "not checked" can show without the Check again button (read, not run).
- The cross of a spare tile reaches about 5 px over the next tile; a tap on that edge drops the spare (Undo brings it back).
- `qa/first-save.mjs` part words is out of date (`d-just-one-photo`, `d-window-seat-b` are not on Home's Personal side).
- `qa/drafts-back.mjs` "add + remove a slide, Back: Home, no dialog" fails, same on main before this.
- Tips with its portrait filled and a spare tapped: could not be made to add an empty slide; `seqEdit.ts` already guards it.

## From the two photo fixes (30 and 31 Dec), can wait
Fixed: photo-undo.md, photo-gone.md. Left, all rare:
- One picked File in drafts A and B, B deleted, the file gone from the gallery, A saved again: A's own stored photo is dropped (`nameFor` in src/drafts/codec.ts gives the File a new id). Not reached through the screens. Also: B saved again while A is still copying (A's record can name B's ids).
- Replacing a stored photo with one that can't be read removes the old one (the person is told).
- `createPersonalDraft` (src/creator/share/intake.ts) reports success when a photo could not be stored, and refuses a new draft when ANOTHER draft fails first. The shared photo is in memory by then, so not seen in real use.
- A "can't be read" message that is no longer needed still takes its 4.2 s turn (src/App.tsx, `onGone`); it also polls every 300 ms while the page is hidden.

## From the second first-time check (30 Dec), can wait
Two testers used the live app as new people. What was fixed: first-time-2-ui.md and first-time-2-photos.md.
- Long words, left (long-words-review-2.md): a 40 letter title on Just one photo can't be moved right; Poster/Handwritten/Rounded keep some longish words very small (as before); Label style's plate can leave Trip ticket by up to 8; "Another design" can land on All mine or Left to right, which still cut a long title.
- The closing card can cover the main thing in the photo (a cake).
- A slide added to a design repeats its middle slide's words (`rows` in compile.ts). The fix is an `added` list in frozen designs, so it needs the owner's yes.
- "Made with Postique" can't be read on Both kept with 2 photos.
- A tap on one spare photo adds a slide and can take two spares. Looked at, left as it is: why in small-faults-5.md.
- Back with a panel open only folds the panel.
- With 3 photos some covers show a very small photo. A photo 120 px wide is not called poor.
- Scrapbook: words can't be moved. "Add slide" from slide 3 lands at 6. "Just looking" reads like a mode.
- A date with only a month is still listed as an example word: meant so (first-time-2-ui.md).
- On phones 915 px high the first Words box of a single post still starts partly under the edge (the short layout stops at 899 px in editor-v2.css).

## From the smooth Home (31 Dec), can wait
- On a very slow phone just after Back a second card can set off while another waits for a slide picture. Two-line fix on fix/smooth-glide 867995d8, NOT merged and not reviewed.
- After a tap on `d-her-hands-b` and Back its row moves less for the first 6 s, then as before. Cause not looked at.
- Opening or closing a template page still hitches about 250 ms; swipes to the end of `d-sea-line-b` are no smoother than before.
- With the template page off (not a live setting) the editor's picture was once not drawn 0.7 s after it opened; one run.
- A changed or new template needs its card picture made again: scripts/posters.mjs, check qa/posters.mjs.
- drafts AC1b2 screenshot missed once in 4 runs on the branch, 0 in 4 on main; the canvas was the same; seen before this work. Not explained.

## From small faults 5 (31 Dec), can wait (more in small-faults-5-review.md)
- Browser only: a post opened from the Drafts list, then two Backs in the same moment (or a long press on Back): the list stands over Home and the next Back leaves the site. Likely fix, not tried: in `onPop` (App.tsx), with no post, clear `fromList.current` when `e.state?.settings` is missing.
- Browser only: that post, Back, then Forward closes the list; the next Back seems to do nothing.
- Read in the code, never seen: Another design, Back while it works, and the save on leaving fails: the change still lands after the press said it did not work.

## From the six carousels (2 Jan 2027)
- All of it and One then many say "Good for 10 to 20 photos" but "Start with your photos" offers them only from 18; All of it with 12 photos from Home saves a large blurred repeat on slide 6, and nothing says so before saving. "Good for 18 to 20" matches today.
- Prints on photos and Long view: a very long caption runs into what is under it (the old versions did too).
- All of it: a face can lie on the join of slides 7 and 8; the app marks it with "!".
- Keeping a face off a join moves the whole photo box (src/engine/design/clear.ts); an edge-to-edge design can then show bare ground. Not seen in the six; seen in the Valentine design Hold on, slide 3.
