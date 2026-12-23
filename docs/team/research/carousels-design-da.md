# Design DA: 12 photo carousels (feat/carousels-1 @ a6c431e)
Strips, swipe loops and the re-run script: branch `design/carousels-da`, `qa/carousels-da/`. Units below are design units (slide = 360 × 450).

**Verdict: the designs are good enough to ship. No template needs a redesign. Fix the MUSTs first: two shared ones (M1, M2) touch all 12.**

## How it was checked
- Every slide of all 12, default length, sample photos (m1–m5.jpg), and again with a phone mix: 9:16, 4:3, dark, busy, faces near edges.
- The people in the mix are DRAWN stand-ins on our own sample scenes, with a face box supplied as the face finder would. No real portraits, and the finder itself was not tested.
- 3 slides and 10 slides; 3 photos added and the rest empty (minblur.jpg, worst case); one long Hindi line in every field.
- Swipe: Long view, Torn paper, Photo on photo. Each saved-slide view was compared with the full strip in pixels, and swipe loops were made. I did not swipe on a phone.

## MUST, all templates
**M1. Faces are cut in half at the joins.** The crop knows where the face is but not where the join is. The phone mix was rotated through all slots (8 turns); a cut counts when the join is at least 12% inside the face box.

| Template | Joins that cut a face (default length) | Worst join, turns of 8 |
|---|---|---|
| Long view | 5 of 6 | 4 (6→7) |
| White room | 3 of 5 | 3 (1→2) |
| Torn paper | 6 of 6 | 4 (1→2) |
| Album pages | 6 of 6 | 3 (1→2, 6→7) |
| By hand | 4 of 5 | 3 (1→2) |
| Photo issue | 3 of 5 | 3 (1→2, 2→3) |
| Prints on photos | 5 of 5 | 3 (1→2, 5→6) |
| One tone | 5 of 5 | 4 (1→2) |
| Photo on photo | 5 of 5 | 4 (1→2) |
| Ribbon | 5 of 6 | 3 (1→2, 2→3, 6→7) |
| Contact sheet | 5 of 6 | 3 (1→2, 6→7) |
| White lines | 5 of 5 | 8 (3→4, two small photos on the join) |

The mix is hard on purpose, but 1→2 fails in every template and it is the first swipe. The crop choices are Auto / Top / Centre / Bottom, so a person cannot move a face sideways to fix it.
Change: tell the crop where the join falls in the photo's box (strip-a `pic`, strip-b photos, `cropFor`). Of the crops that keep the main face in frame, take the nearest one with the whole face at least 12 units clear of the join. If none, allow up to 1.25× zoom. If still none, put the face on the side with more of the photo. No face found: leave as today.
Accept when: same mix, no cut on any photo that has room to shift; list the rest.

**M2. Empty slots saved as blurred copies: not acceptable.** With 3 photos added, most of the post is grey-green smears in neat frames. It looks like photos that failed to load.
Smallest better answer, no new UI:
1. On save, leave out middle slides with no photo of the person's own.
2. In slides that stay (cover and end too), fill an empty slot by repeating the person's own photos in turn, using the one last shown furthest away. Never blur in w5-*.
3. Say it on the Save sheet: "Empty pages are left out. Empty spots repeat your photos." / "ख़ाली पेज हटा दिए जाएँगे। ख़ाली जगहों में आपकी ही फ़ोटो दोबारा आएँगी।"

## Per template
| Template | Verdict (beyond M1, M2) | First slide |
|---|---|---|
| Long view | fix first (M3) | strong |
| White room | fix first (M4, M6) | quiet, fits the idea |
| Torn paper | ready | strong |
| Album pages | fix first (M6, title only) | good |
| By hand | ready | strong |
| Photo issue | fix first (M6) | quiet |
| Prints on photos | fix first (M7, name only) | good |
| One tone | ready | good |
| Photo on photo | fix first (M5) | weak until M5 |
| Ribbon | ready | good |
| Contact sheet | fix first (M8, words only) | fair |
| White lines | fix first (M8, one caption) | strong |

- **M3 MUST, Long view, slides 5→6.** `d` is `run(0, 220, 280, true)`: its middle is x 360, exactly on the join, so even a centred portrait is split (breaks the file's own rule). Change to `run(0, 220, 135, true)`: it ends at 355 with the white line before the join, as in `b`. `e` then starts at 0; check that its first photo (now 285 wide) and any other order still look right.
- **M4 MUST, White room, all captions and "Room one".** 9-unit grey typewriter text is unreadable on a phone. Captions 9 → 12 (min 11), `sub` 9 → 11, colour at least 4.5:1 on the wall. Same for its Hindi.
- **M5 MUST, Photo on photo, slide 1.** The upper print (about x 147–309, y 40–244) lies on the faces of the big photo: it hides heads in our own sample and the whole face of a centred portrait. Make it about 110 wide at the top right (x 232, y 22) and keep the big photo's face left of x 215. Slide 5 has the same fault (print about x 87–293): move it to one side, clear of the middle third.
- **M6 MUST, Hindi and Hinglish titles.** "अच्छे दिन / Acche din" is a well-known political slogan, and "नोट्स" beside it can read as banknotes. Nobody should post that by accident.
  - Photo issue: "अच्छे दिनों के नोट्स" → "उन दिनों की बातें" / "Un dinon ki baatein".
  - White room: "अच्छे दिन, सहेजे" (also broken grammar) → "यादों की दीवार" / "Yaadon ki deewar"; "कमरा एक" (reads like a hotel room) → "कुछ चुनी हुई तस्वीरें" / "Kuch chuni hui tasveerein".
  - Album pages, same slogan but milder: "कुछ अच्छे दिन" → "कुछ प्यारे दिन" / "Kuch pyaare din".
- **M7 MUST, two templates share one Hindi name.** Prints on photos and Photo on photo are both "फ़ोटो पर फ़ोटो". Prints on photos → "फ़ोटो पर प्रिंट".
- **M8 MUST, wrong or unfinished Hindi.**
  - Contact sheet: "पहली रील", "अगली रील में" read as Instagram Reels → "पहला रोल", "बाक़ी अगले रोल में" (Hinglish "pehla roll", "baaki agle roll mein").
  - Shared captions: "अब भी सबसे पसंद" → "अब भी सबसे पसंदीदा"; "यह वाली संभाल कर" → "यह वाली सँभालकर रखना" / "Yeh wali sambhal ke rakhna".
  - White lines: "आख़िरी कुछ" → "आख़िरी कुछ तस्वीरें" / "aakhri kuch photos".

## LATER
- **All, small text:** raise the 9-unit minimum to 11 for Hindi, and 9-unit typewriter lines to 11 (One tone, Photo issue, Ribbon, Contact sheet).
- **All, long Hindi:** a 65-letter line ends in "…" on many one-line fields (Torn paper slides 3 and 4, Album pages 3 and 5, Contact sheet end, Photo issue cover, White room cover). Allow 2 lines where there is room. Default-length posts had no word crossing a join.
- **All, captions:** "after the rain", "the first warm day", "the light at four", "tea, again" claim things about a stranger's photo. Prefer the neutral list in strip-a.
- **Home:** one sample cover photo (woman from behind, red wall) opens Torn paper, Contact sheet and Photo issue; the friends at sunset opens Long view, One tone and Photo on photo. Give each its own cover so the row does not look repeated.
- **Alike:** closest pair is Prints on photos / Photo on photo. Dark black-and-white against full colour keeps them apart; do not put them side by side on Home. The rest are distinct.
- **By hand:** end slide has one small print on empty paper: about 25% bigger. **Contact sheet:** slide 5 is empty below the caption: make the wide photo taller. **White room:** the large print on slide 4 nearly touches the top: down 8.
- **Long view, slides 4→5:** the widest box (575 × 450) crops a phone portrait hard. Prefer a landscape photo there when there is one.
- **Hindi, smaller:** Photo issue "अंक एक" → "पहला अंक", name "फ़ोटो अंक" → "फ़ोटो मैगज़ीन"; One tone "ऐसा भी एक हफ़्ता" → "ऐसा भी था एक हफ़्ता".

## What holds
- Photos, paper, ribbon and tears line up at the joins. Saved-slide view against the strip, largest difference at a join (of 255): Long view 1, Torn paper 10, Photo on photo 23. The strips show no visible step.
- 3 and 10 slides hold together. Past 6–7 slides the layouts repeat, which is fine.
- Samples: people, places and things, no animals.
