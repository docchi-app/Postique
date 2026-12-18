# Group "travel": travelling-object reels (round 5)

Shared engine (all 3 use one engine): Canvas 2D. World = a panorama 6.4–13× screen width. The object follows a Catmull-Rom spline with an arc-length lookup table. Progress d(t) is a cubic Hermite through beat keyframes: arrive on the beat, hover 0.4 s, glide; tangent factor 0.15 makes it ease into every station. Camera = a critically damped spring (ω 10–12), precomputed at 240 Hz so it is deterministic, aimed at objX − W/2 − 300 plus 0.45 × velocity feed-forward. So the object leads at about 860 px on screen, the camera eases in behind, and each photo rests within ±20 px of centre for about half a beat. Photos pop 0.12 s before the arrival beat with a damped settle (scale from 0.84–0.90, overshoot about 3%) or an unroll and swing. Parallax: layer offset = camL·(1−p); typical layers p .18 (stars), .22–.3 (far kites, sun/moon), .5–.55 (far roofs/hills), 1 (world). The sky is drawn as about 200 narrow vertical gradients per frame, coloured by world x, so the light changes along the journey. The outro is a log-scale zoom to a whole-world overview (s 0.07–0.17), then the end text.
User edits: photos (5 / 4 / 12) with focal point, captions, the time/mono line, title words, object colour (kite halves, plane paper, train livery), and the palette ramp (preset per occasion). Engine params: bpm, beats per station.

---

## travel-kite: A · "Ek Dor" (one string)
- Pitch: on Makar Sankranti a kite flies from a dawn rooftop to dusk; its manja draws a line across the sky and your day's photos unroll from it, one every 2 beats.
- Format: Reel 9:16, 7.2 s cut (5 photos); a 10–15 s version takes 7–10 photos. Storyboard 4 frames plus an overview strip.
- Frame language: prints hung on a string by two threads with brass beads, a cream 24 px mat and a caption sill (a pegged washing line, kept refined).
- Type and palette: Tiro Devanagari Hindi (title, end line), Cormorant Garamond italic (captions), Inter Tight spaced caps, DM Mono (times). Sky ramp dawn #E6C2BD/#F8DCC4 → day #CADDE8 → dusk #D89C86 → night #2B2A54; roofs #4A2F44 → #1C1A31; manja #B3323F; kite #E9893F / #F6EEE2 / #B3323F.
- Motion: 120 bpm; the kite rests on the chhat for 0.3 s, lifts off, then glides, hovers and glides; a photo unrolls (0.46 s) and swings (±2.6°, decays in about 1 s) on beats 3, 5, 7, 9, 11; the camera spring is ω 12. From 5.55 s the camera pulls back to the whole string while the kite climbs into the night, and the end line fades in.
- Lines: EN "Chai first. Manja later." / "Four on the chhat. Zero kites cut." Hinglish "Kaate! Par humari nahi." / "Til-gul khao, meetha bolo." End: "पतंग, छत, और तुम" ("kite, rooftop, and you").
- Photo area per frame (measured): intro 0% (title), photo frames 55.8% and 55.8% (image 940×1230), outro overview 8%.
- Fit 3 · Build M (engine is shared; the roofs and kite are code-drawn).
- Risk: the hold is about 0.5 s per photo at 7 s, which is fast for slow viewers (fix: 4 beats per photo for 15 s). The overview end frame has small photos by design. The far kites can read as birds at phone size.
- Posting test: Riya YES (Story, "chhat pe since 6 am 🪁"); Arjun & Neha MAYBE (only if they flew kites together); Kabir YES (Reel, "the whole of Uttarayan on one string", seasonal reach); Sunita MAYBE (WhatsApp Status greeting with a festive-stock photo; stops her: no offer slot); Meera YES (WhatsApp Status, "तिळगूळ घ्या, गोड गोड बोला 🙏"); Ishaan NO (not his occasion).
- Files: src/travel-kite.html, src/travel-kite.video.html, src/travel-kite.philosophy.md, travel-kite.png, travel-kite.webm (8.0 s, 0.88 MB).

## travel-plane: B · "Airmail"
- Pitch: a paper plane carries your letter from Pune at 11:40 pm to Toronto at 1:10 pm. The sky goes from your night to their afternoon, and the photos land like postcards along a dashed red route, with one loop-the-loop.
- Format: Reel 9:16, 7.6 s (4 photos plus two city cards). Storyboard 4 frames plus an overview strip.
- Frame language: an airmail gallery mat (cream, blue hairline rule), a red circular postmark "PNQ → YYZ 2026" with cancel waves, and a mono dual-clock line.
- Type and palette: Instrument Serif (cities, captions in italic), DM Mono (clocks). Ink #1E2433, paper #F4EFE6, airmail red #C8423B, airmail blue #2F5D8C; sky #10172D → #3D4675 → #9A7C93 → #B7D3EA; Pune lit windows #FFC878.
- Motion: 120 bpm; photos land on beats 3, 5, 8, 10 (the loop takes 3 beats), from 84% scale with a damped overshoot, settling to a resting tilt of about 1°. The trail is a dashed line with a crawling dash offset. Camera spring ω 11; it eases backwards during the loop. Toronto arrives on beat 12, then the camera pulls back to the whole route and "See you in March." fades in.
- Lines: EN "Your sunset is my sunrise." / "Video call. 4% battery. Stayed." Hinglish "Door ho, par roz yahin ho." / "Tumhari chai, meri aadhi raat."
- Photo area per frame (measured): Pune 0% (city card), loop frame 45.7% (mid-pan), photo-3 frame 51.2% (image 940×1135 = 51.4% when at rest), Toronto 0% (city card).
- Fit 3 · Build M (the city names and coordinates are a preset; the user picks the two cities from a list).
- Risk: city skylines need a small preset library (generic plus one landmark silhouette each). The needle tower reads as Toronto-specific, which is fine as a landmark but not a logo. The text in the top band of the mat is small at 540 px.
- Posting test: Riya MAYBE (only for a friend abroad); Arjun & Neha MAYBE (as a trip recap, if the cities can be swapped: "Bengaluru → Goa"); Kabir MAYBE (travel creator, if it supports any city pair); Sunita NO; Meera YES (WhatsApp Status for her brother in Toronto: "Bhai, rakhi pahunch gayi?"); Ishaan YES (Reel and Story, "12,000 km, one fold at a time. See you in March.").
- Files: src/travel-plane.html, src/travel-plane.video.html, src/travel-plane.philosophy.md, travel-plane.png, travel-plane.webm (8.2 s, 0.92 MB).

## travel-train: C · "Year Line"
- Pitch: a little train runs through 12 month-stations of 2026; at each one an arch window opens on the beat with that month's photo, and the sky changes season with every station.
- Format: Reel 9:16, 14.4 s full (12 photos, one every 2 beats). Storyboard 4 frames plus an overview strip. The video page plays the full 14.4 s; no webm was made, because the brief caps videos at 6–8 s and A and B already cover that.
- Frame language: an arch window (940×1260 photo, cream hairline arch inset 18 px, bottom scrim), a platform slab and a lamp post.
- Type and palette: Fraunces Light and italic (2026, month names, end), DM Mono (03 / 12, initials). 12 season pairs, e.g. Jan #C9D3DC/#EFEAE1, Mar #E6BFCB/#F9E2D5, Jul #6E898B/#C9D5CC, Oct #D49464/#F6D2A3, Dec #1E2446/#5B4F78; train #23293A with stripe #B5473A; end paper #F3EEE4.
- Motion: 120 bpm; the train glides, pauses 0.42 s and glides on (wheel spokes turn with distance, steam puffs come from distance travelled). Each arch opens with scale 0.90 → 1 (damped) and the photo zooms from 1.14 → 1. The month text rises 24 px, 0.1 s later. Rain falls between June and August and stars appear in December. The outro fades to a cream card with the year strip, the month initials and "Next stop, 2027."
- Lines: EN "Next stop, 2027." / "thank you for riding along". Hinglish "Saal bhar ki sawaari." / "Umbrella optional, yaari compulsory."
- Photo area per frame (measured, arch-corrected): intro 0% (title), March 52.2%, July 52.2%, end card 4.6%.
- Fit 3 · Build M/L (12 slots and the season palette preset; reuses the engine).
- Risk: 12 photos is a big ask (the template should allow 6–12 with a "skip month" option). At 15 s it is the longest cut. The end card's photos are tiny (it is a summary, by design).
- Posting test: Riya YES (Reel, "2026, station by station 🚂"); Arjun & Neha YES (Reel, "our year, one stop at a time"); Kabir YES (Reel, year-end recap trend, 12 photos means high retention); Sunita MAYBE (a "12 months of new stock" recap; needs a logo-free shop name slot); Meera YES (WhatsApp Status, a family year); Ishaan MAYBE (if the months can carry two cities).
- Files: src/travel-train.html, src/travel-train.video.html, src/travel-train.philosophy.md, travel-train.png.

Note: the storyboard PNGs are 4560×~2780 and 12–15 MB each because of the grain overlay; downscale before committing if size matters.

## Round 2 changes
- **Text:** no in-frame text is under 28 px at 1080 scale. Times and mono lines went up to 28 px, the postmark lost its text (rings and cancel waves only), and the storyboard labels are 28 px.
- **Dolly-in:** a new engine feature. As a photo lands the camera pushes in (×1.06 kite, ×1.05 plane, ×1.04 train) around the photo's centre, holds through the rest, and eases out as the object leaves.
- **Bigger prints:** kite image 960×1240, plane 980×1250, train arch 1000×1380.
- **Measured photo area at rest:** kite 64.5% (both photo frames), plane 64.7%, 65.1% and 61.2% on the city cards, train 66.1% (both frames).
- **Plane loop frame:** 46%. It is mid-pan between two photos, so no photo is at rest.
- **Rest:** kite and plane give each photo 2 beats of rest (one station every 3 beats). The kite dropped to 4 photos (golden-field removed) and its intro is 1 s. The plane has no separate intro or outro. Both webms are exactly 8.0 s, with the load pre-roll trimmed: kite 0.97 MB, plane 0.97 MB.
- **Plane:** the city cards are now photo prints. Pune uses night-city-neon and Toronto uses coffee-view, each with a 230 px city name on the photo. The end swaps "Toronto" for "See you / in March." on the Toronto card, which replaces the zoom-out.
- **Train:** storyboard only, one station every 2 beats with 0.55 s rest.
- **Storyboards:** rendered at 0.75× (3420 px wide) with lighter grain; files are 6.6–7.8 MB.

## Round 3 changes
- **Plane:** clock times now run in order. Pune card 23:40 IST, then chai 00:00 IST / 13:30 EST, Goa 01:10, video call 02:15, and the Toronto card 16:45 EST (= 03:15 IST). Storyboard frame 3 is now a photo fully at rest, so no card text is cut.
- **Kite, intro:** the first photo unrolls as the kite rises into frame. Its sill carries the title "उत्तरायण · पहली चाय" with "14 JAN · 6:40 AM".
- **Kite, outro:** a tighter pull-back (×0.25). The four prints are about 250 px wide and span the frame, with a dusk wash at the top holding the line.
- **Kite, photo and drawing:** the imarti photo is now captioned "Imarti, still warm". The kites are flat and fine: translucent paper, 1.3 px spars, no outline or shadow.
- **Train, drawing:** the train is now a one-colour ink-line drawing on a pale editorial ground.
- **Train, intro:** a cover arch with the sunrise-road photo and "2026".
- **Train, end card:** a 4×3 grid of month arches (228×300) under "Next stop, 2027." Grid photo area is about 34%.
- **Photo area at rest:** kite 64.5%, plane 61–65%, train 66%.
- **Image paths:** relative (../../../../../public/samples/full/).
- **Videos:** both webms re-recorded at 8.0 s.
