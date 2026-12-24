# Engines: where they stand (Carousel, Reels, Music)
As told to the owner on 24 Dec 2026. Owner (D-117): "Save the above details, we will come back to it later." **D-120, same day: item 1 (better beats, then automatic cuts) starts with the new lead (#16).** Everything else here stays on hold until the owner says so.

## Where each engine is

| | Carousel | Reels | Music |
|---|---|---|---|
| **State** | Live, most mature | Half built | Player live, engine not built |
| **Works today** | Designs are stored as data. It picks one for your photos, drops extra pages, places faces, and runs on the phone for free. | Cuts on the beat, 8 transitions, fast-beat photo changes, Short and Long, save with sound. | 8 own songs with exact beats, your own songs, beat marks, save with sound. |
| **Weak or missing** | Weak with only 3 photos. Not proven on a real phone. | It doesn't know a song's best part, drop or sections. Each Reel is still coded by hand. | Only 8 songs, with no vocals. Beats were poor on 17 of 24 real songs. |
| **Plan** | More designs, then video in a post and background removal. Both are on hold, as you asked. | Better beat finding, then automatic cuts, holds and drop. After that, Reels made from data like carousels. | New songs every month, plus a few bought tracks with vocals and real dhol. Trending songs come later because of licences. |

The poor beats on real songs matter most. They hurt both Reels and My songs.

## How they join into one system
1. **Music** says where the beats, drop and best part are.
2. **Reels** turns that into cut times.
3. **Carousel** supplies the layouts.
4. The editor and save we already have draw all of it, in both Personal and Creator.

To keep it safe, each part is built separately and compared with the live app. When it's unsure about a song, it uses today's behaviour. It goes live only after you approve it.

## Order I suggest after the fixes go live
1. Better beats and automatic cuts on real songs
2. Reels made from data, so the engine can make them too
3. Video and photos in one post
4. A bigger song library

Your earlier order put video in posts before music. I'd do beats first because Reels and My songs both depend on them. It adds a one-time download of about 6 MB, which you already agreed to. I'd also need 15–20 of your own songs for testing.

## Pick-up notes for the lead
- Carousel: src/engine/design/*, designs in src/templates/designs/*.json; how it runs: design-engine.md, start-with-photos-logic.md. Live: 14 carousels + 6 single posts. Fix the judge's lookalike rule (it compares only photo boxes) before batch 2.
- Reels, live: src/engine/beat/*, src/engine/trans/*. Not built: B-056, plan in research/reels-engine-plan.md on da/reels-engine: test set of real songs → song map v2 (beats, sections, drop) → Beat This! small model (MIT, ~4.5 MB, ~6 MB download, runs on the phone; ~8 to 12 s per 30 s is an estimate) → edit plan (cuts, holds, drop, loop). Rule: right or calm, never wrong. About 2 large + 3 medium slices. Download agreed (D-067).
- Music: 24 real songs measured, agreement 0.46 today against 0.87 with Beat This!; 17 of 24 poor. Study: research/study-music-engine.md on study/music-engine. B-057: monthly songs for synth styles, bought tracks for vocals and real dhol, music kept as data.
- Needed from the owner to start: a yes, and 15 to 20 of their own songs for testing.
