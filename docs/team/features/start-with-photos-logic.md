# Start with your photos: the logic (D-109). Plan DA, 2026-12-24
For the builder. Where this and `photo-reader-handoff.md` differ, this file wins. "Measured" = the real engine code run in node with made-up photos (10 random draws a number, random face boxes, no pictures): good for order and counts, says nothing about looks.

**Faults found in what is live today**
1. **The picking order is not kept.** `arrange` puts photo k in slot k, but slots are numbered cover, END, then the middle slides. In all 9 neutral designs the last slide gets one of the first ten photos, in 5 of them photo 2. Measured: with 3 to 20 photos the strip followed the picking order in **0 of 70** draws. The editor already does it right (`slotMap().reading`, seq.ts).
2. `was` and `left` (the reasons) are dropped in the worker, so the screen cannot say anything true about a move.
3. 1 photo is refused (`few` = under 2), and a template without `seq` can never be ranked: single posts cannot open.
4. The ranking ignores repeats of small prints. Measured: 43 of 80 first designs showed a photo twice; in 28 of those a faultless design existed that showed as many photos, each once.
5. "Arrange again" does not exist in the engine. `arrange` gives one answer, always the same.

## 1. From the tap to the open post
Words used here. **Pick**: the usable photos, in the order the phone's picker gave them, numbered from 0. **View place**: a slot's number in `slotMap(tpl, seq).reading` (slide by slide). m = photos in the pick, n = slots of the design.
1. **Tap.** Call `prepare()`, open the picker. Further taps do nothing until the picker has closed.
2. **Nothing picked:** stay on Home, say nothing.
3. **Limit.** Keep the first 20 files. Remember how many were cut off (`over`).
4. Show "Arranging your photos" with **Stop**. `loadFiles(files, side, n, readAhead)`. A null is a file that did not open.
5. `chooseDesigns(photos)`. Reading waits at most 3 s a photo for faces (all photos at the same time). A photo that cannot be read goes to `lost`. m = 0: see section 6.
6. **Which designs.** Neutral ones only (`forAny`). A single post fits when its slots = m, so only for 1 and 2 photos. A carousel fits when, after taking out middle slides (the last first), all three hold: large spots ≤ m, **slots ≤ 2 × m** (new), slots × 2 ≥ m. At exactly m = 4: **slots ≤ 4** (D-119): 14 designs since 26 Dec (6 before), each photo once; Two days in Udaipur and Just one photo are not offered.
7. **Start order** of a design: the slot at view place v gets photo v mod m. Photos from n on wait in the tray.
8. **Judge** it (`count`). No fault: done, the order is the pick. With a fault: the search of `arrange` as built (at most 30 slides worked out in full), from the start order of step 7. A move must take away weight of faults and add no fault of any kind. Between equal moves: fewer moved, then nearer (distance in **view places**), then the first one tried.
9. **Order of designs to try** (`near`), smaller first:
   a. single posts before carousels (only when m ≤ 2)
   b. share of photos left out
   c. repeats: max(0, n − m) (new)
   d. how close the photos' colour is to the paper
   e. place in the `DESIGNS` list
10. **What opens** (`first`): the first design in that order with no fault. Before it is given, designs passed over for a fault that show more photos are arranged; if one becomes faultless it opens instead. As built.
11. **None is faultless:** the ten best are arranged (a later one when "Another design" reaches it, see L3) and sorted by: number of cut, hidden, joined or worded faces; then twice + blur + next + cover + large; then look-alikes; then 9a to 9e. The best opens, with its faults. With m ≤ 2, 9a goes right after the face faults.
12. **Open.** Slot s gets photo `order[s]`, each with `crop: 'auto'`; the same `Img` object for a repeat. `unused` goes to `spare`, in picking order. Nothing moves after this; late face answers are dropped (`refine = 'late'`, as built).
13. Keep in memory the pick and what was shown (section 3). One line appears (section 5).

**Same photos, same order, same answer?** Yes for the search: it counts steps, not time, and `first` comes from a fixed sequence, so a slow phone gets the same design. Three things break it:
- *Faces too late* (3 s): another design or order may come. It matters, so the line says it and offers "Check again".
- *An app update* with new designs. Fine: a stored draft never changes.
- *The early first design.* It is the same each time, but not always the one a full ranking puts first (they agreed in 63 of 80 draws). It does not matter: it is faultless and leaves out no more photos.

## 2. By number of photos
The number of designs is what remains with the new limit (measured with `seqFor` changed). +k: k spots repeat a photo. −k: k photos wait. The design named first in a group is not fixed: colour against the paper decides, and a face fault can pass a design over.
**Counts since 26 Dec (D-130), carousels:** 2 photos: 4 · 3: 13 · 4: 14 · 5: 16 · 6 to 8: 17 · 9, 10: 15 · 11, 12: 11 · 13 to 16: 7 · 17, 18: 4 · 19, 20: 3. The table and T3 below keep the counts and first designs of 24 Dec.

| Photos | Opens first | "Another design" then gives | Not used / shown again |
|---|---|---|---|
| 0 | nothing, Home stays | – | – |
| 1 | a single post | other single posts for 1 photo; no carousel | none |
| 2 | a single post for 2 | other singles for 2, then 3 carousels: her-hands, one-long-sentence, then hold-my-hand (+1). No single for 1 photo: it would drop a photo | none / 0 to 1 |
| 3 | one-long-sentence (each once) | her-hands, hold-my-hand (+1), sea-line (+2): 4 in all | none / 0 to 2 |
| 4 | her-hands, window-seat or one-long-sentence | 6 in all, none shows a photo twice (D-119) | 0 to 1 / none |
| 5 | two-cities, window-seat, one-long-sentence or hold-my-hand | 8 | none / 0 to 5 |
| 6 | her-hands, two-cities or window-seat | 9 | 0 to 1 / 0 to 5 |
| 7 | two-cities or window-seat | 9 | 0 to 2 / 0 to 6 |
| 8 | two-days, two-cities or window-seat | 9 | 0 to 3 / 0 to 8 |
| 9 | sea-line | 9 | 0 to 4 / 0 to 8 |
| 10 | two-days (+4) | 9 | 0 to 5 / 0 to 9 |
| 11, 12 | two-days (+3, +2) | 7 | 0 to 6 / 0 to 8 |
| 13, 14 | two-days (+1, 0) | 6 | 0 to 6 / 0 to 6 |
| 15, 16 | just-one-photo (+1, 0) | 6 | 0 to 8 / 0 to 4 |
| 17, 18 | december (+2, +1) | 4 | 0 to 9 / 0 to 2 |
| 19 | december (each once) | 3 | 0 to 5 / 0 |
| 20 | december (1 waits) | 3 | 1 to 6 / 0 |
| over 20 | as 20, with the first 20 | as 20 | the rest is never opened; the line says so |

**A limit on repeats is needed: slots ≤ 2 × m.** Without it december shows 2 photos in 15 spots and 3 in 17. With it 2 to 5 photos lose december, and just-one-photo stays out at 3. From 4 to 16 photos at least 6 designs remain, above that 3 or 4 as today. A tighter limit (1.5) would leave fewer for 4 to 9 photos for no fault we can name; key 9c already puts repeats last.
**Single against carousel:** 1 photo: singles only. 2: singles first, unless the best single has a face fault and another design has none. 3 and more: no singles.

## 3. "Arrange again" (new; `arrange` cannot do it today)
Same design, same slides. Only for posts begun with "Start with your photos"; other posts do not get the two buttons in this build.
**Held slot:** the person dragged or zoomed its photo, swapped it (both slots), replaced it, or put a spare there. Saved in the draft.
Choosing Top, Centre or Bottom for its photo holds the slot too (their own crop: "Arrange again" keeps it, "Another design" treats it as a drag). Auto adds no hold and releases none.
1. F = free slots by view place. P = photos of the pick (as it is now: added ones at the end, removed ones gone) that are in no held slot, in picking order. P empty: grey button, "You placed them all".
2. Attempt k (k = 1 … |P| − 1; the first press starts at 1, each press goes on where the last stopped): start order = held slots as they are; the free slot number v gets P[(v + k) mod |P|]; the photos of P not reached wait in the tray. So the row now begins with a later photo, and photos from the tray come in.
3. Run the search of step 8 from that start; held slots never change and are never swapped with.
4. **Accept** when both are true, else go to k + 1:
   - it is not the same `order` as one shown since the design opened;
   - its faults, in the three rows of step 11, are not worse than those of the **first** arrangement of this design with these holds (first row first).
5. Show the first accepted one, as one Undo step. Toast: "Photos moved around · Undo".
6. **None left:** the next press shows the first arrangement again, toast "Back to the first", and k starts at 1 again.
7. No attempt was ever accepted: nothing changes, the button turns grey: "No other order fits as well".
8. A hold, a photo added, removed or replaced, or a slide added or removed: forget what was shown, k = 1, and the arrangement on screen is the new "first".

**Why not worse than the first, and not faultless:** if the first has a cut face, that is because no order found removes it. Asking for zero would then grey the button for ever.
**It runs out soon with few photos.** Measured, accepted attempts (average, least): 2 photos 0.7, 0 of 1 · 3: 1.6, 1 · 4: 2.9, 2 · 5: 3.5, 2 · 7: 4.9, 3 of 6 · 10 to 20: 6 to 7 of 7 tried. One attempt took at most 0.22 s on a computer, so roughly 1 s on a phone (estimate): it runs in the worker, and the button shows it is busy.
**1 photo:** no "Arrange again" button, only "Another design".

## 4. "Another design"
1. Order: `next()` as built: the design that opened, then the list of step 11. Each starts from the picking order (step 7), not from the last "Arrange again".
2. The list is made for one pick. If photos were added or removed since, call `chooseDesigns` again with the photos now in the draft (spares too), leave out the design on screen, and go on from the top.
3. **After the last one** the next press opens the first again: "Back to the first: <name>". One design only: grey, "No other design fits". While the list is still being made the button shows it is busy; it never does nothing.
4. **Nothing held, no word typed:** same draft, one Undo step. Filter and its strength stay. Colour, type style and words are the new design's own.
5. **A photo held, or a word typed, moved or resized:** a new draft opens. The first stays as it was and is saved before the new one opens. Words that are typed go along only where the new design has a field with the same key; the first draft keeps them all. Holds do not go along. Toast: "<name>, as a new draft. Your first one is saved." No Undo here: Back and the first draft take that part.
6. Undo and Redo in the same draft bring back template, slides, photos, crops, spares, holds, line and k together.

## 5. The line on the finished post
One line under the strip. `moved` and the rest come from `Choice` (section 7, M3). The **first true row** is shown, never two, in this order: **1, 2, 3, 10, 11, 4 to 9, 12**. Rows 10 and 11 come before the moves: a move ranked above them hid that photos were left out ("1 photo moved" while 8 were not in the post), or shown twice. The row numbers are names; they do not give the order. Rows 3 and 10 both true: one line says both, "N did not fit, M not checked for faces." + **Check again** (Hindi: row 10's sentence + **फिर देखें**).

`moved` = photos used whose first view place differs from that in the start order. `gone` = kinds in `was` and not in `left`, by family: face (cut, hid), join, word, poor (cover, large), same (twice, blur, next), alike (twins).
| # | True when (value in the code) | English (1 / more) | Hindi (as the app: Devanagari) |
|---|---|---|---|
| 1 | `lost.length + nulls` = N > 0 | 1 photo could not be opened. / N photos could not be opened. | 1 फ़ोटो नहीं खुली। / N फ़ोटो नहीं खुलीं। |
| 2 | `over` > 0 | Only the first 20 photos are used. When M of those 20 did not fit: First 20 taken, M did not fit. | सिर्फ़ पहली 20 फ़ोटो ली गई हैं। (the same with or without M) |
| 3 | `took.late` = N > 0 | Faces in 1 photo were not checked. / Faces in N photos were not checked. + button **Check again** | 1 फ़ोटो में चेहरे नहीं देखे गए। / N फ़ोटो में चेहरे नहीं देखे गए। + **फिर देखें** |
| 4 | `moved` = N > 0, `gone` is exactly {face}, no cut or hid in `left`, `doubt[0]` = 0 | 1 photo moved to keep faces in the picture. / N photos moved … | चेहरे न कटें, इसलिए 1 फ़ोटो की जगह बदली। / … N फ़ोटो की जगह बदली। |
| 5 | same, {join}, none in `left`, `doubt[1]` = 0 | 1 photo moved to keep faces off the edge between slides. / N photos … | चेहरा दो स्लाइड में न बँटे, इसलिए N फ़ोटो की जगह बदली। |
| 6 | same, {word}, none in `left`, `doubt[2]` = 0 | 1 photo moved to keep words off faces. / N photos … | शब्द चेहरे पर न आएँ, इसलिए N फ़ोटो की जगह बदली। |
| 7 | same, {poor}, none in `left`, `clearer` (the photo now in the big spot really is the better one) | 1 photo moved so a clearer one is shown big. / N photos … | साफ़ फ़ोटो बड़ी दिखे, इसलिए N फ़ोटो की जगह बदली। |
| 8 | same, {same} or {alike} or both, none in `left` | 1 photo moved to keep similar photos apart. / N photos … | एक जैसी फ़ोटो पास न आएँ, इसलिए N फ़ोटो की जगह बदली। |
| 9 | `moved` = N > 0, anything else | 1 photo moved for a better fit. The rest are in your order. / N photos … | N फ़ोटो की जगह बदली, बाकी आपके क्रम में हैं। |
| 10 | `unused.length` = N > 0 | 1 photo did not fit. It is under Photos. / N photos did not fit. They are under Photos. | N फ़ोटो नहीं आईं। वे Photos में हैं। |
| 11 | N photos stand in 2 or more slots | 1 photo is used more than once. / N photos are used more than once. | N फ़ोटो एक से ज़्यादा बार हैं। |
| 12 | m > 1, `moved` = 0, none of the above | Your photos are in the order you picked. | फ़ोटो आपके चुने क्रम में हैं। |
| – | m = 1 and none of the above | no line | – |

- **"No face is cut" is never said.** The finder misses faces: in the group test set it sees 0 cut faces after arranging, by eye there are 51 (all 14 designs added up). Rows 4 to 6 say what the move was for, not that all is well.
- **Two reasons at once are common** (2 to 7 of 10 draws from 5 photos on). Then row 9, because "4 moved for faces" would be untrue for some of them.
- "Used more than once", not "twice": just-one-photo can show one three times.
- After "Arrange again": rows 1 and 2 stay (row 2 with M counted anew), the unchecked count stays (row 3, or the joint line with the new left-out count), then 10 and 11; rows 4 to 9 and 12 never, as the order is no longer the person's. If none is true: no line. The toast says what happened. "Back to the first" shows that arrangement's own line again, row 12 included: it is true again (lead, 24 Dec). A photo placed by hand takes the line away, so the arrangement made that way has none of its own: "Arrange again", on the way and back at it, counts rows 10 and 11 from what is on screen. The unchecked count is only carried from a line that is on screen, never counted anew.
- After "Another design": worked out afresh for that design. Rows 1 and 2 stay, row 2 with M counted anew.
- "You placed them all" is the text on the grey button, never this line.
- **It goes away** when a photo is dragged, zoomed, swapped, added, removed or replaced, when a slide is added or removed, or on leaving the editor. It has no timer and is not saved. Typing words or changing the look leaves it. Undo brings back the line that belonged to that step.
- **Check again:** `chooseDesigns(photos, [design on screen])`. The same design is arranged again with faces, as one Undo step. It never changes the design. Still no answer: the line stays. While a slot is held the button is not shown and nothing is arranged: the held photo would stay, and the one meant for its slot would be nowhere.

## 6. When something fails
| Case | What happens |
|---|---|
| No photo picked, picker closed | Home, no message |
| All unreadable | Home. "These photos could not be opened. Try others." + Pick |
| 1 usable of several | a single post, with row 1 |
| No design at all (no neutral single exists yet, 1 photo) | Home. "Pick 2 or more photos." + Pick. Goes away once a single is live |
| Engine breaks down twice (`first` refused) | stay on the arranging screen: "That did not work. Your photos are fine." + **Try again** (same photos, no new picking) and Stop |
| "Another design" or "Arrange again" breaks down | nothing changes. Toast "That did not work. Try again." |
| App in the background while arranging | the work goes on or stands still; the worker's 10 s count only running time (as built). The post opens when the app is back. Killed by the phone: Home, no draft, nothing was promised |
| Back button or Stop while arranging | `cancel()`, Home, toast "Stopped. Your photos are not changed." + Try again (same files). An answer after that is ignored |
| Second tap on any of the three buttons while busy | ignored; busy until the answer is on screen |
| Person edits while "Another design" works | the answer is thrown away if the draft is no longer the one it was asked for |

## 7. Changes to the present code
**must**
| # | File, function | Change | Fault | Test |
|---|---|---|---|---|
| M1 | arrange.ts `arrange` | `own[slot]` = view place mod m, not slot number; `far` in view places | 1 | T1, T2 |
| M2 | arrange.ts `arrange` | options `{ stay, begin, held }`: `begin` = start order, `held` = slots that never change (instead of only `img.pan`). `was` stays the faults of the start | 5 | T7 to T9 |
| M3 | arrange.ts, rank.ts, choose.ts, choose.worker.ts | `Arranged` also gives `doubt` and `moved`; `Choice` and `Plain` carry `was`, `left`, `doubt`, `moved`. If the design was arranged, `was` is from the pick's order | 2 | T5, T6 |
| M4 | rank.ts `seqFor`, `hopes`, `rankOne`, `inOrder` | slots ≤ 2m in the same loop as the large spots; key c after photos left out | 4 | T3, T4 |
| M5 | rank.ts, choose.ts | `few` = 0 usable photos; singles: fit when slots = m, ranked first for m ≤ 2. Needs one mark on a single post (say `design.single`) and `spotsOf` working for it: agree it with feat/photo-singles before S1 starts | 3 | T4 |
| M6 | new `again.ts` + worker message | section 3 as a pure function `again(tpl, seq, shots, held, now, shown, k)` → `{ order, unused, k } \| 'first' \| 'none'` | 5 | T7 to T9 |
| M7 | new `line.ts` | section 5 as a pure function: values in, row number and N out | 2 | T6 |
| M8 | Editor.tsx `Draft`, codec.ts, history.ts, draftEdits.ts | `held: number[]`, `pick` (order of the photos), saved. `sameEdits` must see a change of design and of holds, or Undo has no step. Old drafts: no `held`, no buttons | – | T10 |

**later**
- L1 Buttons on designs opened from Home. The `group` rule of two-cities (her, them) must then hold in section 3 as well.
- L2 In neutral words the groups of two-cities mean nothing and only block moves: ignore them there.
- L3 done 26 Dec (`useAgain.other`): a design past the tenth gets its photos arranged when it is reached. Arranging all of them in the list was measured and dropped: the first "Another design" waits for the whole list, and would have waited about 60 % longer.
- L4 Work out the next "Arrange again" ahead, if a real phone needs more than 1 s.

## 8. Tests (T1 to T9 with node, as `arrange.test.mjs`; T10 and T11 in a browser)
| # | Photos in | Expected |
|---|---|---|
| T1 | faultless photos, each m from 2 to 20, each neutral design that fits | reading slide by slide gives 0, 1, 2 … mod m; `moved` = 0 |
| T2 | as T1, photo 0 soft, one design with m ≥ n | photo 0 off the cover, `moved` ≤ 2, `gone` = {poor} |
| T3 | m = 1 … 20 | the numbers of designs in section 2 (carousels: 0, 3, 4, 7, 8, 9, 9, 9, 9, 9, 7, 7, 6, 6, 6, 6, 4, 4, 3, 3); never slots > 2m |
| T4 | 1 and 2 photos with a stand-in single; 7 faultless | single first; for 7 two-cities or window-seat |
| T5 | the same photos three times, once through the worker's code | same design, `order`, `was`, `left`, `moved` |
| T6 | made-up values, one set for each row 1 to 12 and pairs of rows | the right row, N, singular for 1; cut left over or `doubt[0]` > 0 → row 9, not 4 |
| T7 | 7 photos, press until the end | all different, none worse than the first, then "first"; the second round is equal to the first |
| T8 | 7 photos, slots 0 and 3 held | both the same after every press, their photos in no other free slot |
| T9 | all held; 2 photos where the swap cuts a face | grey "You placed them all"; "none" |
| T10 | open, Another design, Arrange again, Undo × 2, Redo × 2; save and reopen with a hold | each step exactly as it was; hold still there |
| T11 | `choose-faults.mjs` plus: 1 photo, Stop, second tap, 25 files, finder silent then Check again | as section 6; the design stays the same after Check again |

Change on purpose: "rule 1" in `arrange.test.mjs` expects slot order today; it becomes T1. The fault table in the handoff must be made again after M1 (`arrange-sets.mjs`): no set may have more faults left than before it was arranged.

## 9. Slices
| # | What | Owns | When |
|---|---|---|---|
| S1 | M1 to M5, T1 to T5, fault table again | arrange.ts, rank.ts, choose.ts, choose.worker.ts, arrange.test.mjs | first |
| S2 | M7, T6, all words of sections 3 to 6 in both languages | new line.ts, line.test.mjs, words file | with S1 (the values are fixed in section 5) |
| S3 | M8, T10 without the buttons | Draft type and hold marks in Editor.tsx, codec.ts, history.ts, draftEdits.ts | with S1 |
| S4 | M6, T7 to T9 | new again.ts, again.test.mjs; adds one message to choose.ts and choose.worker.ts | after S1 |
| S5 | Home button, picker, arranging screen, open, the line, section 6 | Home.tsx, App.tsx, new StartPhotos.tsx | after S1, S2, S3 |
| S6 | The two buttons, new draft, Check again, T11 | Photos panel in Editor.tsx | after S4, S5 |

## 10. Attack: a person with an ordinary phone in India
1. **"I picked them in story order and the app mixed them."** Today true every time from 3 photos on. Fixed by M1. What still moves is told in the line, and Undo or a drag puts it back. With faces, soft photos and many spots a move is common (measured with hard, made-up faces: 8 of 10 draws at 10 photos, 10 of 10 at 20), so the line matters.
2. **"Why is the same photo there twice? It looks like a mistake."** Limit 2 × m, designs without repeats first, and row 11 says it. 10 to 13 photos still get repeats, because the only other choice is to leave photos out.
3. **"It says faces are fine but Nani's head is cut."** So the app never says that. Family groups with small faces are the weak spot; the way out is one drag, which then stays.
4. **"I pressed Arrange again and it only turned the row round."** True: it starts with another photo and keeps the rest in story order. A free shuffle would look more different but break the story each time. The cover changes on nearly every press, which is what people look at first.
5. **"It takes long on my phone, I think it hangs."** 2.6 to 7.5 s are estimates; no phone was timed. The screen shows the photos at once and has Stop. Check on a real low-price phone before S6 is called done; above 8 s, lower the 3 s wait for faces and let row 3 say so.

**For the owner:** nothing. All open points are decided above.

## 11. Pages chosen to suit the photos (D-110, slice S1b; replaces "the last first" in section 1 step 6)
Owner: a template made for many photos is still a match for 3 or 4; its pages are taken out to fit. Dynamic, not static.
1. **Which sets of pages.** A design has at most 6 middle slides, so at most 64 sets, order of the design kept. A set is allowed when large spots ≤ m, slots ≤ 2m (≤ m at m = 4, D-119), slots × 2 ≥ m, the cover and the end stay, and rule 3 holds. One new pure function in a new file `pages.ts`: `pageSets(tpl, m): SeqSlide[][]`.
2. **Which set wins.** First, a set that leaves out more than 2 photos more than the fullest allowed set is taken out, whatever its faults: no fault is worth a much shorter post (a design for 18 photos never gives a 4-slide post for 17). Each set still in is judged with the photos in picking order (`stay`), then in this order: face faults; other faults; photos left out; repeats; more pages; the set today's rule gives. The best few are arranged in full only if the winner still has a fault. Same photos, same order, same answer. The limits decide what is allowed, the photos decide among those.
3. **Meaning.** Pages that belong together go together or stay together: a sentence over several pages, letters of one word, a pair that answers each other, a print or word lying over a join. The remaining words must still read right in the neutral words, in English and Hindi. Where the design does not say so today, mark it in the design (a small field, not a list of ids in code). The default look of live designs may not change by a pixel (`check.mjs`, `old.mjs`).
4. **More designs for 3 and 4 photos.** First measure, for each neutral design, what keeps it out at 3, 4 and 5 (cover and end alone hold too much, the keep-together rule, the 2m limit). Then the smallest change that lets it in without spoiling it. A design that would look bare or broken stays out: a bad match is worse than none. List those with the reason.
5. **Time.** The first design may take at most 20 % longer than before in `best.mjs`; prune before judging.
   From how many: a design may say `from: N` (a whole number, 1 to 20) in its JSON. With fewer than N photos it has no allowed set, so "start with photos" and "Another design" do not offer it. Opening it from Home takes no notice. No live design says it yet.
6. **Later steps.** The chosen pages are fixed once the post is open: "Arrange again" moves photos, never pages. "Another design" chooses pages afresh for its design. The person can still add and remove pages.
7. **Tests.** P1: every set given meets the limits, m = 3 to 20. P2: a photo whose face is cut on one page only: that page goes, not the last. P3: kept-together pages are never split. P4: same input three times and through the worker, same pages. P5: for each m at least as many designs as in section 2, more at 3 and 4. P6: enough photos for the whole design: no page goes.
8. **Pictures** for the lead, on a design/* branch only: each design that fits 3 and 4 photos, old choice beside new.
