# Group "wrapped": 2026 in Twelve Frames (round 5)

**Why it beats the shipped "Year wrapped: 5 slides":** the shipped one borrows a music-app/CD metaphor and puts small photos on chrome; this one is the user's own year as a printed photobook. Every slide is 61–73% photo, a month index (01–12) makes the year readable at a glance, and there's no parody that will look dated by February.

Shared system ("Almanac Light"): gallery mat on bone paper. Each photo sits in a mat window with a fine bevel, and a folio numeral plus month (EN + Devanagari) sits beside it as a catalogue entry. Text never sits on a photo or on a seam.
Type: Cormorant Garamond (light lining numerals 128–232 px, italic captions 30–60 px), DM Mono (labels 19–24 px, caps, tracked), Tiro Devanagari Hindi (month names).
Palette: bone #F1ECE3 · ink #1C1916 · grey #8A8178 · sindoor #9E2B1C (index only) · bevel #FBF8F2.

---

## 1. wrapped-carousel: "2026 in Twelve Frames" (carousel)
- **Pitch:** your year as a photobook: twelve months, twelve big plates, one panorama for the month that mattered, and an index at the end.
- **Format:** 1080×1350 carousel, 8 slides, 13 photos (12 months + cover; the cover can reuse one month).
  1 Cover (one plate + huge "2026") · 2 Winter diptych 01–02 · 3–4 Panorama across the seam (the month that mattered, e.g. 05) · 5 Quarter grid 2×2 (03/04/06/07) · 6 Diptych 08–09 · 7 Single hero plate (10 or 11, Diwali) · 8 Index: all 12 as a 3×4 contact sheet + CTA.
  The mockup shows slides 1, 2, 3, 4 and 8.
- **Frame language:** gallery mat with a bevelled window. The panorama breaks the mat across the seam; the index works as a contact sheet with frame-number chips.
- **Motion:** none (static carousel); optional 0.3 s settle per slide in the app preview.
- **Lines:** EN "The year, in twelve frames." / "Five hundred kilometres north, and nobody checked their phone." · Hinglish "Saal bhar ka hisaab, bas 12 photos mein." / "Yeh wala mahina toh kuch alag hi tha."
- **Photo area (measured):** S1 66.5% (960×1010) · S2 65.7% (2×465×1030) · S3 72.8% · S4 72.8% (1020×1040 each half) · S8 72.6% (12×317×278, 4 px gutters). Slides 5–7 are planned at 68–76%.
- **Fit:** 3 · **Build:** M (seamless strips are a listed engine feature; the index grid is plain slot layout; 13 slots to wire up; not checked against engine code).
- **Risk:** 13 photo slots is a lot to fill. Mitigations: the cover reuses a month, and we could add a 6-slide "short year" variant with 6 frames. Long captions need fit/shrink (one line, max ~32 chars).
- **Posting test:**
  1 Riya: **yes**, IG carousel, "2026, filed. 📁 which month was yours?" (she has the photos and the index slide invites comments)
  2 Arjun & Neha: **yes**, IG carousel, "Twelve months, twelve frames, one us." (the panorama slide is their trip)
  3 Kabir: **maybe**, a carousel gets saves, but he'd rather post the Reel; would use the index as a recap post.
  4 Sunita: **maybe**, "2026 at the boutique, month by month" with new-stock photos; 12 good shop photos is the hurdle.
  5 Meera: **no** for a carousel (WhatsApp Status can't do one); she'd use the Reel.
  6 Ishaan: **yes**, IG carousel, "Pune ↔ Toronto, 12 months, still us." (diptych slides = two cities)

## 2. wrapped-reel: "Twelve Frames, One Year" (Reel / Story)
- **Pitch:** the year ticks past on the beat: the folio odometer rolls 2025 → 2026 → 01…12 while each month's plate settles into the mat, and then the whole stack deals out into the index.
- **Format:** 9:16 Reel, 7.9 s, 120 bpm, 13 photos (cover + 12).
  Timeline: 0–1.0 s cover plate, "2025" with the last digit rolling to "6" on beat 2 · 1.0–7.0 s one month per beat (0.5 s × 12) · 7.0–7.6 s the stack deals out into a 3×4 index, "2026, filed." · hold.
- **Frame language:** gallery-mat window (984×1330) with a bevel; the index shows small plates on bone.
- **Motion:** each plate wipes up from the bottom (clip, expo-out 0.3 s) and settles from 1.08 to 1.0 scale with a 40 px rise. The odometer rolls only the digits that change (cubic 0.26 s). The month name rises in (0.25 s). The 12-segment sindoor year bar fills one segment per beat. A beat-marker dot pulses on every beat beside the running head. In the finale, plates fly to their grid cells staggered 20 ms, December last.
- **Lines:** EN "Started slow, stayed warm." / "And us, at the end of it." · Hinglish "Is saal ka best mahina? Comment karo." / "2026, tu yaad rahega."
- **Photo area (measured):** intro and month frames 60.3% (1000×1250 / 1080×1920) · finale index 59.2% (12×331×310, 4 px gutters). The month row (240 px numeral, 80 px name, 48 px caption) runs from 1478 to about 1710 px, so it reaches into the bottom safe band as the critic asked; the 28 px running head sits in the top band.
- **Fit:** 3 · **Build:** M (beat cuts are a listed engine feature; the odometer digit-roll, the clip wipe and the deal-out-to-grid are probably small new helpers; not checked against engine code).
- **Risk:** 12 cuts in 6 s is fast for viewers who want to linger. Mitigation: a 60 bpm "slow" variant (one month per beat pair, ~14 s). Portrait plates crop landscape photos, so it relies on the photo focus point.
- **Posting test:**
  1 Riya: **yes**, IG Reel + Story, "my 2026 in 12 frames ✨ which month is yours?"
  2 Arjun & Neha: **yes**, IG Reel, "Our year, one beat at a time." (posted on 31 Dec)
  3 Kabir: **yes**, IG Reel, "12 months, 12 frames. Comment your month 👇" (the fast cuts help retention, and the index end frame works as the cover)
  4 Sunita: **maybe**, WhatsApp Status/IG, "Thank you for 2026 💛 new stock in January"; it works if she has a photo for each month.
  5 Meera: **yes**, WhatsApp Status, "Saal bhar ki yaadein 🙏 Happy New Year" (the Devanagari month names win her)
  6 Ishaan: **yes**, IG Story to his partner, "12 months, 2 time zones, 1 year." 

## Round 2 changes
- **All text is now ≥28 px.** Mono labels went 19/24 → 28 px. Hindi went 26/27 → 30 px. Index frame numbers went 16 px → 36 px Cormorant.
- **Carousel:** cut "Swipe to begin" and the "01–12 · see you in 2027" line. "The month that mattered" is now a 36 px italic. Index gutters 15 → 4 px, so the thumbnails grew about 14% (photo area 63.8 → 72.6%).
- **Reel layout:** the photo is now 1000×1250 (top at 190 px, kept to hold 60% photo area). The month row starts at about 1480 px with bigger type, so the bottom is filled with type instead of empty cream.
- **Reel wipe:** shortened to 0.2 s and snaps closed once less than 15% is left, so the previous photo never shows as a sliver.
- **Reel digit roll:** now a masked drum, 0.34 s ease-in-out. Both digits are visible mid-roll and fade at the slot edges. The month label waits until the year has rolled away.
- **Storyboard:** shows only settled frames.

## Round 3 changes
- **Carousel panorama:** I shifted the crop (photo zoomed to 2700 px wide, offset −650 px) so the road's vanishing point sits on slide 3. The seam now crosses open sky and water, and only the road's right shoulder crosses it at the very bottom. Relative image paths are kept.

## Files
- docs/team/mockups/scout-2026-12-r5/src/wrapped-carousel.html · wrapped-carousel.philosophy.md · docs/team/mockups/scout-2026-12-r5/wrapped-carousel.png (5 slides, 5480×1350)
- docs/team/mockups/scout-2026-12-r5/src/wrapped-reel.html (540×960 autoplay; `?t=<s>&s=1` freezes a 1080×1920 frame) · wrapped-reel.storyboard.html · wrapped-reel.philosophy.md · docs/team/mockups/scout-2026-12-r5/wrapped-reel.png (4 settled frames at t = 0.9 / 2.45 / 5.45 / 8.0) · docs/team/mockups/scout-2026-12-r5/wrapped-reel.webm (7.9 s, 1.5 MB)
