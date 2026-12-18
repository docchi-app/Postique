# fixed-b: round-3 Valentine fixes (photos made the hero)

Photo area measured by sampling every 8 px with elementsFromPoint (a photo pixel counts unless an opaque element, such as the letter band or the moon, sits on top of it). Script: scratchpad fb-measure.js.

## fixed-long-letter: The Long Letter, "Open Correspondence"
- Pitch: one love letter read across the swipe. Big prints laid edge to edge, with one ivory band of writing lying across all of them, unbroken through every seam.
- Format: seamless carousel, 4 slides of 1080×1350, 4 photo slots (P1 and P3 straddle seams 1→2 and 3→4).
- Frame language: large prints with a thin 14 px white border, turned under 0.5°, on flat linen. The band is one flat ivory sheet with a single ink hairline. Wax seal, fibre texture and desk shadows are gone (fixes "too much skeuomorphism").
- Type and palette: EB Garamond 41/1.38 for the body, Kalam for the salutation and signature only, DM Mono for the date and folios (i–iv), Tiro Devanagari Hindi for the Hindi line. Linen #E6DDCE, band #FAF6EF, ink #1F2A44, muted #6B6458.
- Motion: none (static carousel). An optional 2 s slow pan per slide would suit a Reel export.
- Lines: EN "You still pretend you don't steal my hoodie. I still pretend I mind." / "Thank you for the ordinary days. They turned out to be the whole thing." Hinglish "Tumhare saath, roz ka din bhi accha lagta hai." / "Last bite ab bhi tumhara hai. Mostly."
- Photo area: 70.8 | 68.2 | 71.9 | 67.1 % (round 3 was about 15–20 %).
- Round 2 changes: the band moved to the bottom edge (y 1104–1350), so the prints now end at the band and the sliver below it is gone. I dropped the i–iv folios instead of enlarging them; the date is now 28 px mono. The 3→4 print is mirrored, so the clasped hands sit inside slide 3, off the seam.
- Fit 3, build M: seamless strip, a band text box per slide, and print frames that cross seams.
- Risk: the band sits at the same height on every slide, so a 6+ slide version could feel repetitive (alternate band height, or add a band-free full-print slide). Long text can overflow the 246 px band, so it needs a character cap of about 110 per slide.
- Posting test: Riya maybe (Stories; too long for her). Arjun & Neha YES (IG carousel on 14 Feb, caption "5 years, one letter. Swipe slowly."). Kabir no (no reach hook). Sunita no. Meera maybe (anniversary, but carousels are not WhatsApp-native). Ishaan YES (carousel for his partner: "Wrote you a letter. It's 12,000 km long.").

## fixed-same-moon: Same Moon, "Split Horizon"
- Pitch: a long-distance diary set up like a held video call. Their city sits above and yours below, each slide is one hour apart, a ribbon of sky runs unbroken through every seam, and it ends on one moon that sits across both photos.
- Format: seamless carousel, 5 slides of 1080×1350, 10 photo slots (2 per slide: Pune on top, Toronto below).
- Frame language: screen-like photos (6 px radius) set in a 40 px sky margin. The sky ribbon between them carries the copy. City and time labels sit in the photo corners like call overlays. At the end a drawn moon overlaps both photos.
- Type and palette: Instrument Serif (the line, plus the italic title), Inter Tight spaced caps (cities), DM Mono (times). Sky runs #A2676F → #73557F → #3C3B6A → #1B2146 → #0D1228. Type is #F7F0E6. Moon is #FFFBF2 → #E3D7C2. Stars get denser as the swipe moves right.
- Times (IST = Toronto EST + 10:30): Pune 7:10 PM / Toronto 8:40 AM, 8:15 PM / 9:45 AM, 9:30 PM / 11:00 AM, 10:50 PM / 12:20 PM, 11:40 PM / 1:10 PM (daytime moon).
- Motion: none. A Reel variant could pan the strip with the moon rising at the end.
- Lines: EN "My chai, your coffee. Same call." / "You fall asleep mid-sentence. I stay on." Hinglish "Tumhari subah, meri raat. Same call." / "Tum so jaate ho, main call kaat-ta nahi."
- Photo area: 76.7 | 76.7 | 76.7 | 76.7 | 76.7 %.
- Round 2 changes: both photos are now 560 px tall and the sky ribbon is 150 px, so there is less purple field. The drawn moon disc is gone. The ending is now led by type: "Same moon." at 100 px in the ribbon, next to a small soft-glow moon (58 px) that lives only in the ribbon and sits beneath the photos. All labels and caps are now 28 px.
- Fit 3, build M: a fixed 2-slot slide pattern, a strip gradient, a time-zone helper (user picks two cities and times auto-fill), and a moon shape on the last slide.
- Risk: stand-in photos don't look like Pune or Toronto (Toronto at 1:10 PM is a cropped mountain sky), so real user photos are needed. Labels sit on white photos (Toronto 11:00 AM), so the scrim must stay.
- Posting test: Riya no. Arjun & Neha maybe (only if apart for a trip). Kabir maybe (LDR is a strong niche hook, "POV: 10.5 hours apart"). Sunita no. Meera no. Ishaan YES (IG carousel on 14 Feb, caption "Your 11:40 PM, my 1:10 PM. Same moon. ♡ Pune ↔ Toronto"). Why: it is the only template that shows both of their days at once, and the times are true. What could stop him: he needs 10 photos. Allow photos to repeat, or a 3-slide short version.

## fixed-days-of-us: Days of Us, "Quiet Arithmetic, Full Frame"
- Pitch: a ~8 s Reel. The count of days climbs over a full-bleed photo, then tiny true facts follow one per beat (412 chais, 3 cities), and it lands on "1 bad haircut" becoming "1 of you." in blush.
- Format: Reel 1080×1920, 4 beats, 6 photo slots (beat 3 is a 3-slice triptych, one city each). Storyboard: 4 frames side by side (4380×1920). Video page: 540×960, 8.0 s webm (1.15 MB).
- Frame language: full-bleed photos, an inset 1.5 px ivory keyline (gallery mat drawn as a hair), and a warm dark veil from the bottom. The triptych has 6 px dark gutters and a tiny city label on each slice.
- Type and palette: Fraunces 300 opsz 144 with tabular figures at 330 px for the numbers, Instrument Serif italic 104 px for the counted word, DM Mono spaced caps for the facts and meta. Ivory #F6EEE3, veil #100B0C, blush #E9B8AE (used once, on the last beat).
- Motion: 1,214 counts up from 0 (ease-out, 1.7 s). Hard cuts on the beat at 2.3, 3.8 and 5.3 s. Slow Ken Burns zoom on each photo (1.09 → 1.0). Type rises 40 px and fades in. At 6.4 s "bad haircut." lifts away, then "of you." fades in and the 1 turns blush.
- Lines: EN "1,214 days of us. And not one of them boring." / "1 bad haircut. 1 of you." Hinglish "412 chai. Kulhad, cutting, aur ek bekaar station wali." / "1 bad haircut, maaf. 1 tum."
- Round 2 changes: the chai line now reads "kulhad, cutting, and one awful station chai". The chai photo is re-cropped so the whole glass is centred, with the type moved to the top over a top scrim. The city labels sit on dark chips (DELHI is readable now). There is a 35 % dark scrim behind the bottom 640 px. All mono text is now 30 px, and long facts wrap to two lines above the 1670 safe line. The webm is re-recorded at 8.0 s, 1.15 MB.
- Photo area: 100 | 100 | 99.3 | 100 % (full-bleed by design, as asked for this Reel; above the general 60–80 % band).
- Fit 3, build S–M: counter animation, number fields with a computed day count, a triptych slot layout, and one text swap.
- Risk: the facts need the user to type numbers (offer presets: chais / trips / movies / cities). Huge numerals can collide with busy subjects (the chai frame's type was moved right to fix this), so the type should auto-flip left/right per photo.
- Posting test: Riya maybe (would post for friends with "days of friendship"). Arjun & Neha YES (Reel on 14 Feb, caption "1,214 days, 412 chais, still counting."). Kabir YES (couple-creator Reel format with a counter hook, caption "the stats nobody asked for"). Sunita no. Meera maybe (anniversary status at 540 wide works). Ishaan YES (Reel, caption "426 days long-distance, 1 of you.").

## Files
- docs/team/mockups/scout-2026-12-r5/fixed-long-letter.png, src/fixed-long-letter.html, src/fixed-long-letter.philosophy.md
- docs/team/mockups/scout-2026-12-r5/fixed-same-moon.png, src/fixed-same-moon.html, src/fixed-same-moon.philosophy.md
- docs/team/mockups/scout-2026-12-r5/fixed-days-of-us.png, fixed-days-of-us.webm, src/fixed-days-of-us.html (storyboard), src/fixed-days-of-us.video.html (540×960), src/fixed-days-of-us.frames.js (shared), src/fixed-days-of-us.philosophy.md

## Round 3 changes
- Long Letter: the 3→4 straddling print is now sunset-silhouette, so the seam falls on open sea. The hands photo (mehendi) moved to the slide-4 tall print, which does not cross a seam. The slide-4 text is cut to "Thank you for the ordinary days." so it no longer crowds the signature. Photo area: 70.8 | 68.2 | 71.9 | 67.1 %.
- Same Moon: the end of the strip gradient is now deeper (#070B1C), with 34 extra stars in the last ribbon. A night fade runs into the top of the daytime Toronto photo, so "Same moon." sits in Pune's 11:40 PM night. Photo area: 76.7 % on every slide.
- Days of Us: the frame-4 photo is re-cropped (150 % height, anchored at the top), so it now runs full bleed with no dead black band. The webm is re-recorded at 8.0 s.
