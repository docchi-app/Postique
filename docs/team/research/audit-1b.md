# Audit 1B: keep / fix / retire for every template (2026-12-15)
Branch `research/audit-1b` (from main 65ba948). For Templates v2 step 1 (`features/templates-v2.md`, "Audit AC").
Inputs: audit 1A (`research/audit-1a.md`), trend brief v1 (`research/trends-2026-12.md`, cited as F/A rows and §7 rows), the code on main, and the wave-0 drafts on `design/wave0` (approved; being hardened on feat/wave0).
Docs only: no code changed.

## Summary
- **43 templates audited**: 40 on main (25 on Home, 15 hidden) + the 3 approved wave-0 templates. **36 layout variants**: all listed in the variants table below, each with a verdict.
- **Verdicts: keep 3 · fix 17 · retire 23.** Retire means `hidden: true` (owner rule: hide, don't delete). It is 8 more on top of the 15 already hidden.
- **20 keepers** (3 keep + 17 fix): 12 Personal only, 4 Creator only, 4 shared (shown on both sides). Home goes from 25 cards to 20 once wave 0 lands and the 8 extra retires are hidden.
- **Intents**: 5 of 12 are well covered (Photo dump, Recap, Product drop, Tips, Profile grid). 6 are partly covered (Birthday, Trip, Friends, Couple/Self-love, Before/After, Announcement). 1 has no good template (BTS). These 7 become the wave 1/2 briefs, plus the **Scrapbook page** and a **Festive card** (neither is one of the 12 intents, but both have strong evidence or dated occasions).
- **Wrong card sublines**: 5 on Home (bento, shoreline, mosaic, scatter, strips) and 4 hidden. Listed below; code not edited.
- **New mismatches 1A missed**: the month-recap calendar is hard-coded (31 days, the 1st on a Wednesday; December 2026 starts on a Tuesday). The panorama title runs across the seam, so slide 1 alone reads "Goa, fi…". The flash-cut reel says "SUMMER" in December.
- **Design bar**: none of the 40 legacy templates passes everything. The common fails: the 8-pt grid (40 of 40), more than 2 typefaces (21 of 40), a type scale under 3 steps (20 of 40), no focal point (12 of 40), and a last carousel slide with no job (8 of 12 carousels). Porting keepers onto the wave-0 kit (`src/templates/wave0/kit.ts`: 8-unit grid, 2 faces, counters, balanced wrap) fixes most of these at once.

## How each column was measured
- **slots / pages**: from the code (`layoutOf`, `layoutSlots`, `pagesOf`) via the QA harness: the **default** layout first, the range in brackets.
- **design bar**: the 11 items from the Plan DA. Legend: **F** one focal point · **T** ≤2 typefaces · **S** ≥3-step type scale · **G** 8-pt grid · **C** slide 1 works alone as the cover · **L** the last slide has a job · **B** works with 3 bad photos · **K** contrast of editable text · **Z** safe zones · **H** Hindi · **X** default copy fits without shrinking. ✓ pass, ✗ fail, – not applicable. The score is passes over applicable items.
  - T: font stacks used in the template file (ANTON / SERIF / HAND / MONO / SANS / DISPLAY in `fonts.ts`). The mono label face counts as a face.
  - S: distinct text heights from `textBoxes()` at the still frame, sizes within ~15% merged.
  - G: no legacy template is laid out on a grid constant; positions are ad hoc. Only the wave-0 kit has an 8-unit grid. All legacy templates fail G.
  - C, L: carousels only (stories are one frame; for a puzzle each tile is a fragment by design).
  - B: every template drawn with 3 bad photos in every slot (dark + noisy, a busy market, a 4:1 panorama strip), then again with the busy photo first for the hero templates. These are the same three photos the wave-0 check uses. A fail means the layout stops reading as designed or editable text is lost.
  - K: editable text over the default and the bad photos, judged by eye.
  - Z: `qa/safezones.mjs` on this branch: **PASS** for every story (booth and dump only hit with very long text, already "known"). Carousels and puzzles are feed posts, so the story lint does not apply (–).
  - H: every font stack falls back to Anek Devanagari, and safezones' Hindi pass is clean. All pass. (Example copy has no Hindi version: owner decision.)
  - X: each field's default against a 2-letter value. A fail means the default draws over 10% smaller. Fit-to-width display headlines (puzzle "HELLO 2027" and similar) are by design and pass.
- **brief row**: F = format, A = aesthetic (§2/§3 of the brief), §7 # = format→template row. "gap" = the brief found no dated evidence.
- **var**: does the keeper need variable slide count (Plan DA step 2)? Only carousels of a sequence; never stories or puzzles.

## Keepers (20)
| # | id | name today → proposed | P/C slot | var slides |
|---|---|---|---|---|
| 1 | `w0-dump` | Photo dump: 4 slides | P · Photo dump | yes |
| 2 | `dumpgrid` | 2-slide photo dump → **Photo dump: 2 slides** | P · Photo dump | yes |
| 3 | `dump` | Photo dump story → **Photo dump story: 3–4 photos** | P · Photo dump | no |
| 4 | `flashcut` | Flash-cut reel → **Flash-cut Reel: 5 photos** | P · Photo dump (Reel) | no |
| 5 | `scrapbook` | 3-slide scrapbook → **Scrapbook: 3 slides** | P · Trip / Friends | yes |
| 6 | `shoreline` | Trip carousel, 3–5 slides (unchanged) | P · Trip | yes |
| 7 | `ticket` | Boarding pass → **Trip ticket: 2 photos** | P · Trip | no |
| 8 | `booth` | Photo booth strip → **Photo booth strip: 4 photos** | P · Friends | no |
| 9 | `bestie` | Bestie duo → **You & me: 2 photos** | P · Couple / bestie | no |
| 10 | `cover` | Magazine cover → **Solo cover: 1 photo** | P · Self-love | no |
| 11 | `birthday` | Birthday wish → **Birthday wish: 1 photo** | P · Birthday | no |
| 12 | `w0-wrapped` | Year wrapped: 5 slides | P + C · Recap | yes |
| 13 | `monthrecap` | 3-slide month recap → **Month recap: 3 slides** | P · Recap | yes |
| 14 | `split` | Then / Now → **Then / now: 2 photos** (label switch: Before / after) | P + C · Then-now, Before/After | no |
| 15 | `w0-tips` | Tips carousel: 5 slides | C · Tips | yes |
| 16 | `countdown` | Countdown reveal → **Announcement: countdown** | C · Announcement | no |
| 17 | `drop` | Product drop → **Product drop story: 2 photos** | C · Product drop | no |
| 18 | `catalogue` | 4-slide product carousel → **Product carousel: 4 slides** | C · Product drop (+BTS slide) | yes |
| 19 | `dayinlife` | Day in my life (unchanged; adds a creator copy set "a day at the studio") | C · BTS (and P) | no |
| 20 | `puzzle` | Profile puzzle → **Profile puzzle: 3, 6 or 9 posts** | P + C · Profile grid | no |

**Variable slide count needed (8):** w0-dump, dumpgrid, scrapbook, shoreline (today 3–5 via layouts; move to the slide model), w0-wrapped, monthrecap, w0-tips, catalogue. Until step 2 ships, the names above state the real count.

## Per template (all 43)
Default copy is shortened. Sample first names and @handles in the defaults are written ‹sample name› / sample @handle here (public KB). **Bold** in the mismatch column = new in 1B, or a card subline that is wrong.

| id | format | slots / pages | name | copy (default) | mismatch flags | duplicate cluster | design bar | score | brief row | verdict: reason | P/C slot | var |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `w0-dump` | carousel | 4 slides · 8 photos | Photo dump: 4 slides | cover note; photos numbered 1–8; end "which one's your fav? comment the number" | none (name = count) | Dump carousel | F✓ T✓ S✓ G✓ C✓ L✓ B✓ K✓ Z✓ H✓ X✓ | 11/11 | F1 · §7 #1 | **keep**: Approved wave 0; meets the bar (design/wave0 README). | P · Photo dump | yes |
| `w0-wrapped` | carousel | 5 slides · 4 photos | Year wrapped: 5 slides | CD cover, most played, tracklist, word of the year, "your 2026 in one word?" | none | Recap | F✓ T✓ S✓ G✓ C✓ L✓ B✓ K✓ Z✓ H✓ X✓ | 11/11 | F2 · §7 #5 | **keep**: Approved wave 0; replaces recap and editorial. | P+C · Recap | yes |
| `w0-tips` | carousel | 5 slides · 1 photo | Tips carousel: 5 slides | statement cover, 3 sticky-note tips, save + follow card; @handle empty → hidden | none | Tips (unique) | F✓ T✓ S✓ G✓ C✓ L✓ B✓ K✓ Z✓ H✓ X✓ | 11/11 | F5 · §7 #4 | **keep**: Approved wave 0; also the base for Announcement (F16 shares F5). | C · Tips | yes |
| `dumpgrid` | carousel | 2 slides · 7 photos | 2-slide photo dump | label "december dump ♡", note "swipe for more →" | Seasonal: "december" is stale on Jan 1. Slide 2 has no copy and no job. | Dump carousel | F✓ T✗ S✗ G✗ C✓ L✗ B✓ K✓ Z– H✓ X✓ | 6/10 | F1 · §7 #1 | fix: Owner keeps it; needs an end slide and 2 faces. | P · Photo dump | yes |
| `bento` | story | 5 photos (layouts 4/5/6) | Bento recap | title "little things", tag "dec · week 50" | **Card says "6 photos", default bento-5 uses 5.** "week 50" stale soon. | Grid collage (story) | F✗ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 6/9 | F1 (collage) · §7 #1 | retire: Equal tiles, no focal point; dump (story) and w0-dump cover it. | P · Photo dump | – |
| `shoreline` | carousel | 3 slides · 4 photos (3/4/5 slides use 4/5/6) | Trip carousel, 3–5 slides | title "Shoreline days", caption "salt in my hair", place, date | **Card says "3 slides · 6 photos", default uses 4.** Title "Shoreline days" is opaque. Last slide has no job. | Seamless trip carousel | F✓ T✗ S✓ G✗ C✓ L✗ B✓ K✗ Z– H✓ X✓ | 6/10 | F3 · §7 #3 | fix: Best trip carousel we have; needs a job on the last slide and honest copy. | P · Trip | yes |
| `booth` | story | 4 photos | Photo booth strip | line "us, again", date | none (long text reaches the top band: known) | Friends duo / booth | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F6, A7 · §7 #6 | fix: The only friends template; on-trend strip look. | P · Friends | no |
| `scrapbook` | carousel | 3 slides · 6 photos | 3-slide scrapbook | title "our little adventures", notes "core memory" / "we laughed so much" / "again soon?" | "we laughed so much" shrinks 14% at default. "PAGE 01/02" fixed text. | Scrapbook carousel (unique) | F✓ T✗ S✓ G✗ C✓ L✓ B✓ K✓ Z– H✓ X✗ | 7/10 | F4, A1 · §7 #2 | fix: Top-scored trend (36); keep, port to the Journal pack. | P · Trip / Friends | yes |
| `puzzle` | puzzle | 9 / 6 / 3 tiles · 1 photo | Profile puzzle | title "HELLO 2027", sub "new year, new feed" | "HELLO 2027" is right until ~Jan 15, then stale. | Profile puzzle | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z– H✓ X✓ | 6/8 | F17 (gap) · not in §7 | fix: The only profile grid; tiles are already 3:4 (270×360). | P+C · Profile grid | no |
| `dayinlife` | story | 5 photos | Day in my life | title, date, 5 times + 5 lines | none (date fixed in 1A). 5 photos = 5 times. | Day timeline (unique) | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F12 · not in §7 | fix: Re-slot as Creator BTS ("a day at the studio") until a BTS template exists. | C · BTS (and P) | no |
| `flashcut` | story (video) | 5 photos · 6 s | Flash-cut reel | words "THIS IS OUR BEST SUMMER", title "SUMMER ’26", sub "WATCH TILL THE END" | **Summer copy in December.** One word per photo is not said anywhere. | Beat-cut Reel (unique) | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F1 (as a Reel) · none for the cut itself | fix: The only Reel-first template; needs evergreen copy. | P · Photo dump (Reel) | no |
| `editorial` | carousel | 3 slides · 3 photos | 3-slide magazine | mag "SUNDAY", issue "THE SOFT LIFE ISSUE", cover "my year, in 3 pages", quote, credit with a sample name | Cover line is small italic on the photo: lost on a busy photo. | Magazine look; Recap (carousel) | F✓ T✗ S✓ G✗ C✓ L✓ B✗ K✗ Z– H✓ X✓ | 6/10 | A3, F2 · §7 #5 | retire: Recap → w0-wrapped; magazine look → cover. | P · Recap | – |
| `mosaic` | story | 5 photos (layouts 5/7) | Photo mosaic | title "LONG WEEKEND", tag "goa · 4 days · 2026" | **Card says "7 photos", default mosaic-5 uses 5.** | Grid collage (story) | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F1, F3 | retire: Grid-collage duplicate; trip story → ticket, dump story → dump. | P · Trip | – |
| `bestie` | story | 2 photos | Bestie duo | title "you & me", two sample first names, "since 2016" | Sample first names as default copy. | Friends duo / booth | F✓ T✓ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 8/9 | F6, F8 · §7 #8 | fix: Becomes the Couple / bestie duo until "Us (or me): 4 slides". | P · Couple / Self-love | no |
| `dump` | story | 4 photos (layouts 4/3) | Photo dump story | title "december dump", notes "the gang ♡" / "too much chai", date, sticker "10/10" | Seasonal title. Long notes reach the bottom band (known). | Polaroid prints (story) | F✗ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 6/9 | F1, A1 · §7 #1 | fix: The Status/Story version of the dump; restyle to match w0-dump. | P · Photo dump | no |
| `scatter` | story | 3 photos (layouts 3/4/5) | Polaroid scatter | title "our little archive", caption "best days, always" | **Card says "5 photos", default scatter-3 uses 3.** | Polaroid prints (story) | F✗ T✗ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 5/9 | F1, A1 | retire: Same prints-on-paper idea as dump (story). | P · Photo dump | – |
| `panorama` | carousel | 3 slides · 2 photos | 3-slide panorama | title "Goa, finally.", caption "best 3 days ever", place, date | **Title runs across the seam: slide 1 alone reads "Goa, fi…".** Last slide has no job. | Seamless trip carousel | F✓ T✗ S✓ G✗ C✗ L✗ B✓ K✗ Z– H✓ X✓ | 5/10 | F3 · §7 #3 | retire: Trip duplicate of shoreline; the one-photo-across-slides idea can come back as a shoreline backdrop option. | P · Trip | – |
| `nowplaying` | story | 1 photo | Now playing | song "Main Character", artist with a sample name, lyric | Mimics a music app's player (green heart, "listening now"). | Song card (unique) | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | none (A3 is physical CDs, not app UI) | retire: No intent, no evidence, and it imitates a real app's UI; w0-wrapped carries the music motif. | P · – | – |
| `strips` | story | 3 photos (layouts 3/4) | Photo bands | date "12 · 12 · 26", title "saturday roll" | **Card says "4 photos", default strip-3 uses 3.** | Photo bands (story) | F✗ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 6/9 | A7 (strip look) | retire: Equal bands, no focal point; booth covers the strip look. | P · Friends | – |
| `monthrecap` | carousel | 3 slides · 6 photos | 3-slide month recap | month "DECEMBER", year, line "my month in photos", outro "see you in january" | **Calendar is hard-coded: 31 days and the 1st on a Wednesday.** Dec 2026 starts on a Tuesday; typing another month keeps December's grid. | Recap (carousel) | F✓ T✗ S✓ G✗ C✓ L✓ B✓ K✓ Z– H✓ X✓ | 8/10 | F2 · §7 #5 | fix: Monthly recurring use w0-wrapped does not cover; fix the calendar. | P · Recap | yes |
| `cover` | story | 1 photo | Magazine cover | title "MOOD", line "‹sample name›, unbothered.", badge "NEW ERA", issue line | "MOOD" is a label. "NO. 03" and "THE ISSUE" fixed. Small labels on the photo vanish on busy photos. | Bold title on one photo; Magazine look | F✓ T✗ S✓ G✗ C– L– B✓ K✗ Z✓ H✓ X✓ | 6/9 | A3, F8 | fix: Becomes the solo / self-love cover; absorbs magrid, frame, editorial's look. | P · Couple / Self-love | no |
| `ticket` | story | 2 photos | Boarding pass | dest "GOA", BOM → GOI, "‹sample name› + 3", date, seat | Sample name. "BOARDING PASS" fixed (fine). | Trip announcement (unique) | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F3, A3 · §7 #3 (ticket cover) | fix: Strong A3 "hard copy" look; becomes the cover of wave-1 Trip. | P · Trip | no |
| `countdown` | story (video) | 1 photo · 6 s | Countdown reveal | title "WE’RE LIVE", sub "the wait is over" | 3-2-1 only in the video; the image is the reveal. Sub is small italic on the photo. | Bold title on one photo | F✓ T✓ S✗ G✗ C– L– B✓ K✗ Z✓ H✓ X✓ | 6/9 | F16 · §7 (Announcement → #4 structure) | fix: The only Announcement for Status/Story. | C · Announcement | no |
| `recap` | story | 3 photos | Year in numbers | year "2026", sub "in numbers", 3 stats | "in numbers" shrinks 13% at default. | Recap | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✗ | 6/9 | F2 · §7 #5 | retire: w0-wrapped does the year better (has stats slides). | P · Recap | – |
| `birthday` | story | 1 photo | Birthday wish | age "25", "Happy birthday, ‹sample name›", note "main character energy", date "14.12.2026" | Note is a label, not a wish. Date is already past. | Bold title on one photo | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F13 (gap) · §7 #11 | fix: Only birthday template; keep as the Status version. | P · Birthday | no |
| `split` | story | 2 photos | Then / Now | top "2016", bottom "2026", middle "same people. new chapter." | none | Then / now (story) | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F7, F14 · §7 #7, #12 | fix: Then/now for Personal; with a label switch it is the stop-gap Before/After. | P+C · Before/After | no |
| `drop` | story | 2 photos | Product drop | headline "NEW DROP", product, price "₹1,299", cta "DM “BOTTLE” to order", sample @handle | Sample @handle as default. | Shop | F✓ T✗ S✓ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | F9 · §7 #9 | fix: Status/Story product drop. | C · Product drop | no |
| `catalogue` | carousel | 4 slides · 3 photos | 4-slide product carousel | brand, product, price, 3 details, 3 order steps, sample @handle | Sample @handle. Slide 4 is text only (fine: "How to order"). | Shop | F✓ T✗ S✓ G✗ C✓ L✓ B✓ K✓ Z– H✓ X✓ | 8/10 | F9 · §7 #9 | fix: Product carousel; gets a BTS "how it's made" body slide. | C · Product drop (+BTS) | yes |
| `gridrun` | carousel | 3 slides · 5 photos (layouts 5/6/5) | Grid run | title "The long weekend", date, note "swipe →" | **Card says "6 photos", default uses 5.** Name opaque. Grey title on a darkened photo. | Dump carousel; Seamless | F✓ T✓ S✗ G✗ C✓ L✗ B✗ K✗ Z– H✓ X✓ | 5/10 | F1 | retire: Hidden; dumpgrid / w0-dump. | P · Photo dump | – |
| `classic` | story | 4 photos (layouts 4/6/9) | Classic grid | title "THE WEEKEND", sample @handle + date | **Card says "9 photos", default 2×2 uses 4.** | Grid collage (story) | F✗ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 6/9 | F1 | retire: Hidden; dump (story). | P · Photo dump | – |
| `frames` | carousel | 3 slides · 5 photos | Frames | title "Little frames", caption "moments I kept", date | Layouts are backdrops, not counts. Labels, not captions. | Seamless trip carousel | F✗ T✗ S✓ G✗ C✓ L✗ B✓ K✓ Z– H✓ X✓ | 6/10 | F3 | retire: Hidden; shoreline. | P · Trip | – |
| `sidebyside` | story | 2 photos (layouts 2/3/2) | Side by side | title "then & now", labels "then / now / next" | **Card says "3 photos", default shows 2; "next" dropped.** Light grey on beige. | Then / now (story) | F✗ T✓ S✗ G✗ C– L– B✗ K✗ Z✓ H✓ X✓ | 4/9 | F7 | retire: Hidden; split. | P · Then/now | – |
| `magrid` | story | 3 photos (layouts 3/4) | Magazine grid | headline "The Soft Life", kicker "THE DECEMBER ISSUE" | **Card says "4 photos", default uses 3.** Repeats the magazine. | Magazine look; Grid collage | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | A3 | retire: Hidden; cover. | P · Self-love | – |
| `cutouts` | carousel | 3 slides · 5 photos (2 slides / 4) | Cut-outs | title "main character era", date | Label, not a caption. A dark photo reads as an empty slot. | Portrait carousel | F✗ T✓ S✗ G✗ C✓ L✗ B✗ K✓ Z– H✓ X✓ | 5/10 | none | retire: Hidden; cover (solo). Cut-out look is a candidate for "Us (or me)". | P · Self-love | – |
| `polaroidwall` | story | 6 photos | Polaroid line | title "moments worth keeping", 3 captions | 6 photos, 3 captions. Title shrinks 33% at default. | Polaroid prints (story) | F✗ T✗ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✗ | 4/9 | A1 | retire: Hidden; dump (story). | P · Photo dump | – |
| `puzzlemix` | puzzle | 9 / 6 tiles · 5 / 2 photos | Puzzle mix | title "new year", sub "same me ✿" | none (one cell is a text tile) | Profile puzzle | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z– H✓ X✓ | 6/8 | F17 | retire: Hidden; puzzle. | P+C · Profile grid | – |
| `filmroll` | carousel | 5 slides · 5 photos | Film roll | roll "ROLL 01 — GOA", date | Bakes in a place. Slide 1 has no title; last slide no job. | Film look carousel | F✗ T✓ S✗ G✗ C✗ L✗ B✓ K✓ Z– H✓ X✓ | 5/10 | A6 (US/stale) | retire: Hidden; none (film edge could return as a frame option). | P · Trip | – |
| `glitch` | story | 1 photo | Glitch | title "NEW ERA", sub "SEASON 02 — OUT NOW" | Claims a release. Grey title vanishes on a busy photo. | Bold title on one photo | F✓ T✓ S✗ G✗ C– L– B✗ K✗ Z✓ H✓ X✓ | 5/9 | A2 | retire: Hidden; countdown. | C · Announcement | – |
| `moodboard` | story | 4 photos | Moodboard | title "mood: golden hour", 2 words | Palette comes from photo 1: a dark photo gives black swatches. | Collage / mood (story) | F✗ T✗ S✓ G✗ C– L– B✗ K✓ Z✓ H✓ X✓ | 5/9 | F11 (unverified) | retire: Hidden; none (vision-board fad, India unverified). | P · – | – |
| `journal` | carousel | 4 slides · 3 photos | Weekend journal | title, date, 3 captions | Slide 1 text only; last slide no job. | Trip story carousel | F✓ T✗ S✓ G✗ C✓ L✗ B✓ K✓ Z– H✓ X✓ | 7/10 | F4, F3 | retire: Hidden; scrapbook. | P · Trip | – |
| `filmstrip` | story | 4 photos | Film strip | title "the little things", sub "DECEMBER, MOSTLY" | Title repeats bento. Grey on grey. | Photo bands (story) | F✗ T✓ S✓ G✗ C– L– B✓ K✗ Z✓ H✓ X✓ | 6/9 | A6, A7 | retire: Hidden; booth. | P · Friends | – |
| `chrome` | story | 1 photo | Chrome Y2K | title "ERA", sub "MAIN CHARACTER • 2026" | Labels, not captions; name says a look, not a use. | Bold title on one photo | F✓ T✓ S✗ G✗ C– L– B✓ K✓ Z✓ H✓ X✓ | 7/9 | A2, S06 Cyber Grime | retire: Hidden; birthday. Chrome palette lives on in w0-wrapped. | P · Birthday | – |
| `frame` | story | 1 photo | Gallery frame | caption "somewhere quiet", place, coordinates | Grey on grey-beige. | Bold title on one photo | F✓ T✓ S✗ G✗ C– L– B✓ K✗ Z✓ H✓ X✓ | 6/9 | none | retire: Hidden; cover. | P · Trip | – |

## Layout variants (36)
A variant follows its template's verdict. "Cells" = photos that layout uses.

| template / layout | cells | slides / rows | verdict | note |
|---|---|---|---|---|
| shoreline / shore-3 · shore-4 · shore-5 | 4 · 5 · 6 | 3 · 4 · 5 slides | fix (keep all 3) | These are really a slide count. Fold them into variable slide count (Plan DA step 2); until then keep them. |
| puzzle / rows-3 · rows-2 · rows-1 | 1 · 1 · 1 | 9 · 6 · 3 posts | fix (keep all 3) | Tiles are 270 × 360 = 3:4, so they already match the 3:4 profile crop the brief asked to verify (§6). |
| dump / dump-4 · dump-3 | 4 · 3 | – | fix (keep both) | Auto by photo count. dump-4 is the default; the card subline (4) is right. |
| bento / bento-5 · bento-4 · bento-6 | 5 · 4 · 6 | – | retire | Card says 6. |
| mosaic / mosaic-5 · mosaic-7 | 5 · 7 | – | retire | Card says 7. |
| scatter / scatter-3 · scatter-4 · scatter-5 | 3 · 4 · 5 | – | retire | Card says 5. |
| strips / strip-3 · strip-4 | 3 · 4 | – | retire | Card says 4. |
| gridrun / gridrun-1-2 · gridrun-2x2 · gridrun-wide-1-2 | 5 · 6 · 5 | 3 slides each | retire (hidden) | Card says 6. |
| classic / grid-2x2 · grid-2x3 · grid-3x3 | 4 · 6 · 9 | – | retire (hidden) | Card says 9. |
| frames / frames-photo · frames-paper · frames-blur | 5 · 4 · 4 | 3 slides each | retire (hidden) | Backdrops, not counts. |
| sidebyside / cols-2 · cols-3 · rows-2 | 2 · 3 · 2 | – | retire (hidden) | Card says 3. |
| magrid / mag-3 · mag-4 | 3 · 4 | – | retire (hidden) | Card says 4. |
| cutouts / cutouts-3 · cutouts-2 | 5 · 4 | 3 · 2 slides | retire (hidden) | – |
| puzzlemix / mix-9 · mix-6 | 5 · 2 | 3 · 2 rows | retire (hidden) | – |

## Card sublines that are wrong (list only; code not edited)
The Home card subline (`src/ui/Home.tsx`, the `card-sub` span) prints `t.slots`, which is the **most** photos any layout uses. The default layout often uses fewer. Slide counts are right (they use the default layout).

| id | Home? | card says (EN / HI) | default layout uses | proposed |
|---|---|---|---|---|
| bento | yes (retire) | 6 photos · 4s / 6 फ़ोटो | 5 (bento-5) | "4–6 photos" |
| shoreline | yes | 3 slides · 6 photos | 4 (shore-3) | "3–5 slides · 4–6 photos" |
| mosaic | yes (retire) | 7 photos · 4s | 5 (mosaic-5) | "5 or 7 photos" |
| scatter | yes (retire) | 5 photos · 5s | 3 (scatter-3) | "3–5 photos" |
| strips | yes (retire) | 4 photos · 4s | 3 (strip-3) | "3–4 photos" |
| classic | hidden | 9 photos | 4 (grid-2x2) | "4–9 photos" |
| gridrun | hidden | 3 slides · 6 photos | 5 | "3 slides · 5–6 photos" |
| sidebyside | hidden | 3 photos | 2 (cols-2) | "2–3 photos" |
| magrid | hidden | 4 photos | 3 (mag-3) | "3–4 photos" |

Fix (one rule, for the builder of the Home split): print the min–max photos over the layouts (`Math.min/max(layoutSlots)`), and the min–max slides for carousels whose layouts change the page count. A single value when they are equal. Same rule in Hindi.
Two smaller subline points:
- Story cards end in the video length ("· 4s"). On Home that reads as a Reel length for templates people save as a still (Status, Story). Suggest dropping it, or showing it only for the video-first ones (flashcut, countdown).
- The `card-best` line ("Best friend posts", "Selling one product" …) must follow the new slots: bestie → "Couple or best friend"; dayinlife → "A day, hour by hour · or a day at work"; split → "Then and now · before and after"; countdown → "Announcements".

**Tooling nit (`qa/contact.mjs`)**: the caption under every card prints the template's `pages` and `slots`, not the layout's. So shore-4 and shore-5 read "carousel 3 · 6 photos", and every bento card reads "6 photos". Use `pagesOf(t, layout)` and `layoutSlots(layout)` per card.

## Fix lists for the 17 "fix" keepers
Every legacy keeper also gets the **common port**: lay it out on the wave-0 kit (8-unit grid, 24-unit margins, "01 / 0N" counter on carousels, balanced wrap, ≤2 faces from one type pack). Hinglish example copy comes from the brief's bank (§4, line numbers in brackets). Below is only what is specific to each template.

1. **dumpgrid** (Photo dump: 2 slides) · var: yes
   - Copy: "december dump ♡" → "camera roll, sorted ♡" / Hinglish "camera roll saaf kiya, yeh mila" [1]. Seasonal month words go stale on Jan 1.
   - Layout: give slide 2 a job: number the photos 1–7 and end with "which one's your fav? comment the number" (as w0-dump does).
   - Type: Caveat + Space Mono + Inter Tight → the Journal pack (hand + sans). Add a third size step for the end line.
2. **dump** (Photo dump story) · var: no
   - Copy: "december dump" → "random hai, par apna hai" [3] / EN "the week, mostly". Cap notes at about 18 characters (long notes reach the bottom band).
   - Layout: one card bigger as the hero (no focal point today: four equal cards); keep the 10/10 sticker.
   - Type: serif + hand + mono → match w0-dump (Caveat + Inter Tight) so the story and the carousel look like a set.
3. **flashcut** (Flash-cut Reel) · var: no
   - Copy: "THIS IS OUR BEST SUMMER" / "SUMMER ’26" → evergreen 5 words, one per photo: "THIS WEEKEND WAS A MOVIE" / "plan nahi tha isliye perfect" [13]; title "THE WEEKEND". Field help text: "one word per photo".
   - Type: add a middle size (the sub line sits at the label size, so only 2 steps).
   - Name says "Reel" so people know it saves as a video.
4. **scrapbook** (Scrapbook: 3 slides) · var: yes
   - Copy: "we laughed so much" shrinks at default: widen the note box or default to "we laughed a lot". Hinglish set: "dil ki diary ka ek page" [28], "chhoti chhoti cheezein, badi badi yaadein" [29].
   - Layout: make "PAGE 01 / 02" the kit counter.
   - Type: Instrument Serif + Caveat + Space Mono → the Journal pack (hand + clean sans).
   - The 1-slide "Scrapbook page" is a new wave-1 template (brief §7 #2); this 3-slide one stays as its variant.
5. **shoreline** (Trip carousel, 3–5 slides) · var: yes
   - Copy: title "Shoreline days" → "48 hours in the hills" / "long weekend tha, poora trip kar diya" [11].
   - Layout: put place and date on a pill or the paper panel (tiny mono on a busy photo is lost). The last slide needs a job: "where next? 👇" or a save prompt.
   - Type: serif + hand + mono → 2 faces (Editorial pack: serif + sans).
   - Fix the card subline (above).
6. **ticket** (Trip ticket: 2 photos) · var: no
   - Copy: "‹sample name› + 3" → "YOU + 3"; Hinglish set from [12]/[14].
   - Type: Anton + Space Mono + Inter Tight → Anton + Mono (the ticket's mono already carries the labels).
   - Role: its ticket becomes the cover slide of the wave-1 Trip carousel (brief §7 #3). Keep the story for Status.
7. **booth** (Photo booth strip) · var: no
   - Copy: add the Hinglish "group chat, but irl" [16]. Cap the line at 2 lines (very long text reaches the top band).
   - Type: only 2 sizes. Add a third (line / date / caption).
   - The wave-1 Friends carousel (strip + group slide) reuses this strip.
8. **bestie** (You & me: 2 photos) · var: no
   - Copy: the two sample first names → "you" / "me". "since 2016" stays. Add the Couple and self-love sets: "tum, main aur ek plate momos" [19], "saath ho toh sab sahi lagta hai" [20].
   - Name and card-best say couple or best friend (brief §1: couple doubles as bestie).
9. **cover** (Solo cover: 1 photo) · var: no
   - Copy: "MOOD" is a label → "SOLO ERA"; line "‹sample name›, unbothered." → "single hoon, apna favourite bhi hoon" [21] / EN "main character, no notes". Make "NO. 03" and "THE ISSUE" editable or drop them.
   - Layout: the small issue/volume labels on the photo need a scrim strip.
   - Type: Anton + Inter Tight + Instrument Serif + Space Mono (4) → Editorial pack (serif + sans).
10. **birthday** (Birthday wish: 1 photo) · var: no
    - Copy: note "main character energy" (a label) → "22 and thriving" / "birthday week chal raha hai, sab maaf hai" [24]. Default date is already past (14.12.2026): use a date field the person fills, default "dd.mm".
    - Type: serif + hand + mono → 2 faces.
    - The 4-slide Birthday carousel is a wave-1 brief; this story stays as the Status version.
11. **monthrecap** (Month recap: 3 slides) · var: yes
    - Copy: the calendar must follow the Month and Year fields. Today it always draws 31 days with the 1st on a Wednesday. Dec 2026 starts on a Tuesday, and typing FEBRUARY still shows 31 days. Either compute days and first weekday from the fields, or (if the month is not a recognised name) hide the numbers.
    - Layout: tie the marked days to the photos (week tiles), not a fixed list.
    - Type: Anton + Inter Tight + Instrument Serif + Space Mono (4) → Wrapped pack (Anton + mono), to sit next to w0-wrapped.
12. **split** (Then / now: 2 photos) · var: no
    - Copy: add a label switch, "THEN / NOW" ↔ "BEFORE / AFTER", with creator copy "before vs after. no filter." / "pehle vs baad: farak khud dekh lo" [41]. This is the stop-gap for Before/After until wave 1.
    - Type: Anton + Mono + Sans → Anton + Sans.
13. **countdown** (Announcement: countdown) · var: no
    - Copy: keep "WE’RE LIVE"; add "badi khabar aa rahi hai, stay tuned" [42]. The guide must say that 3-2-1 plays only in the video and the image is the reveal.
    - Layout: the italic sub on the photo needs a pill or scrim (lost on a busy photo).
    - Type: add a kicker line (date / "link in bio") for a third size step.
14. **drop** (Product drop story) · var: no
    - Copy: sample @handle → empty and hidden when blank (the w0-tips rule). Hinglish set [38]/[40].
    - Type: Anton + Caveat + Space Mono + Inter Tight (4) → 2 (Anton + Inter Tight).
15. **catalogue** (Product carousel: 4 slides) · var: yes
    - Copy: same handle rule.
    - Layout: details become the repeatable body. Add an optional "how it's made" body slide, which is how the brief places BTS (§2 merge note).
    - Type: Anton + Mono + Sans → Anton + Sans.
16. **dayinlife** (Day in my life) · var: no
    - Copy: add a creator set: "a day at the studio" with times like "07:30 chai + orders", "11:00 packing", "16:00 shoot". Card-best line mentions both uses.
    - Type: Anton + Inter Tight + Instrument Serif + Space Mono (4) → 2.
    - It holds the BTS slot only until the BTS carousel brief (wave 2).
17. **puzzle** (Profile puzzle) · var: no
    - Copy: "HELLO 2027" is right for the first weeks of January. Plan an evergreen default for mid-January ("new feed, who dis" is slang that ages, so pick "the feed, refreshed" / "naya saal, wahi hum, thoda better" [30]).
    - Type: add a third size step (kicker).
    - Bad photos: one dark photo makes all 9 posts dark. Show the soft-photo hint at 1 photo.

## Retires and their replacements (23)
| retired | replacement | where |
|---|---|---|
| bento | dump (story) / w0-dump | Home → hidden |
| mosaic | ticket (trip story), dump (story) | Home → hidden |
| scatter | dump (story) | Home → hidden |
| strips | booth | Home → hidden |
| panorama | shoreline (and wave-1 Trip) | Home → hidden |
| editorial | w0-wrapped (recap); cover (magazine look) | Home → hidden |
| recap | w0-wrapped | Home → hidden |
| nowplaying | none | Home → hidden |
| gridrun | dumpgrid / w0-dump | already hidden |
| classic | dump (story) | already hidden |
| frames | shoreline | already hidden |
| sidebyside | split | already hidden |
| magrid | cover | already hidden |
| cutouts | cover; its cut-out look is a candidate for "Us (or me)" | already hidden |
| polaroidwall | dump (story) | already hidden |
| puzzlemix | puzzle | already hidden |
| filmroll | none | already hidden |
| glitch | countdown | already hidden |
| moodboard | none (vision-board fad, India unverified: brief F11) | already hidden |
| journal | scrapbook | already hidden |
| filmstrip | booth | already hidden |
| chrome | birthday | already hidden |
| frame | cover | already hidden |

One retire needs an owner nod: **nowplaying** is a liked, unique look, but it fits no intent and copies a real music app's player UI (green heart, "listening now" bars). The 15 hidden ones from 1A all stay retired. moodboard and cutouts are the two worth restoring later if their intents come back.

## Intent coverage
| side | intent | keepers | status | gap → brief |
|---|---|---|---|---|
| P | Photo dump | w0-dump, dumpgrid, dump (story), flashcut (Reel) | **good** | – |
| P | Birthday | birthday (1-photo story) | partial: no carousel, no memories | W1 · Birthday: 4 slides |
| P | Trip | shoreline (carousel), ticket (story), scrapbook | partial: no ticket-cover sequence with an end slide | W1 · Trip: 5 slides |
| P | Friends | booth (story), scrapbook | partial: no group carousel | W1 · Besties: strip + group |
| P | Recap | w0-wrapped, monthrecap | **good** | – |
| P | Couple / Self-love | bestie (duo), cover (solo) | partial: no sequence, no "Us or me" switch | W2 · Us (or me): 4 slides |
| C | Product drop | drop (story), catalogue (carousel) | **good** | – |
| C | Tips carousel | w0-tips | **good** | – |
| C | Before / After | split with a label switch | partial: personal look, no creator labels or 3-pair version | W1 · Before / after: 2 photos |
| C | Behind the scenes | dayinlife (creator copy), catalogue body slide | **none good**: stand-ins only | W2 · Behind the scenes: 5 slides |
| C | Announcement | countdown (story); the w0-tips structure | partial: no carousel | W2 · Announcement: 4 slides |
| C | Profile grid | puzzle | **good** (3:4 tiles) | – |
| P | *Scrapbook page* (not an intent; brief top score 36) | scrapbook (3 slides) | partial: no 1-slide page | W1 · Scrapbook page: 1 slide |
| P+C | *Festive card* (not an intent; brief F18) | none | **none** | W1 · Festive card: 1–3 slides |

## Wave 1 / 2 design briefs
Same columns as the brief's §7. Rows from §7 are kept as written; the Wave and Builds-on columns are added. Copy marked *new* is mine (not in the §4 bank) and needs the owner's review.

| # | Wave | Template (honest name) | Purpose | Who / when | Slides | Photos | Example copy EN | Example copy Hinglish | Type pack | Palette | Evidence | Builds on / replaces |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | W1 | **Scrapbook page: 1 slide** (3-slide variant) | One memory as a journal page with tape and stickers | P · trips, dates, concerts | 1 (or 3) | 3–6 | "lore of my life, vol. 1" | "dil ki diary ka ek page" | Journal | Moss + cream / Aqua + sand | [S17][S18][S08][S06] · F4 = 36 | scrapbook (becomes its 3-slide variant) |
| 2 | W1 | **Trip: 5 slides** | Where, when, best bits, one "ticket" cover | P · long weekends, holidays (Republic Day 26 Jan) | ticket cover + 3+ + map/end | 4–8 | "48 hours in the hills" | "long weekend tha, poora trip kar diya" | Editorial | Aqua + sand | [S22][S03][S06] · F3 = 27 | ticket cover + shoreline body; then shoreline can retire |
| 3 | W1 | **Besties: photobooth strip** (4 frames) + group slide | Friends night, sleepover, match night | P · weekends, Valentine's, IPL | strip + 1–3 | 4–8 | "the group chat, irl" | "yeh log hi meri family hai" | Pixel or Journal | Berry + violet | [S21][S06][S32] · F6 = 27 | booth strip |
| 4 | W1 | **Birthday: 4 slides** | Birthday person cover, memories, wish | P · birthdays | cover + 2+ + wish | 3–8 | "22 and thriving" | "birthday week chal raha hai, sab maaf hai" | Pixel or Desi pop | Pixiedusted foil + berry | **gap**: owner intent, no 2026 evidence | birthday (stays as the story) |
| 5 | W1 | **Before / after: 2 photos** (3-pair variant) | Transformation: room, skin, product, edit | C · services, makeovers | 1–3 pairs | 2–6 | "before vs after. no filter." | "pehle vs baad: farak khud dekh lo" | Wrapped (bold labels) | Chrome + black | **gap**: owner intent [S42 weak] | split's label switch is the stop-gap |
| 6 | W1 (recommended) | **Festive card: 1–3 slides** (Lohri, Sankranti, Republic Day, Holi, Eid…) | Greeting with 1–3 photos | P + C · calendar §5 | 1–3 | 1–3 | "happy lohri from us" *new* | "lohri di lakh lakh vadhaiyan" | Desi pop | Haldi + rani + green / occasion palette | [S35][S36][S37] · occasions Jan 13–26 are 4 weeks away | none (no festive template exists) |
| 7 | W2 | **Us (or me): 4 slides** | Couple, or self-love / bestie with the same layout | P · Valentine week (Feb 7–14), anniversaries | cover + 2 + end | 3–5 | "you, me and a plate of momos" | "single hoon, apna favourite bhi hoon" | Desi pop | Berry + violet | [S32][S33] · F8 | bestie, cover (stay as stories); cutouts' look is a candidate |
| 8 | W2 | **Announcement: 4 slides** | Big news, the details, then one CTA | C · launches, collabs, sale dates, results | statement cover + 2 + CTA | 0–3 | "big news. swipe →" *new* | "badi khabar aa rahi hai, stay tuned" | Wrapped (bold + mono) | brand colour / Chrome + black | [S12] · F16 (shares the F5 structure; weak) | the w0-tips kit; countdown stays as the story |
| 9 | W2 | **Behind the scenes: 5 slides** | How it's made, step by step, then where to buy | C · makers, small shops, creators | cover + 3+ steps + CTA | 3–6 | "how we make it, step by step" *new* | "kaise banta hai, khud dekh lo" *new* | Editorial | brand colour + cream | [S11] · F15 (score 2; weak). Option: ship it only as catalogue's body slide | dayinlife (creator copy), catalogue body slide |

Wave sizes: wave 1 = 6 templates (5 from NOW + Festive), with the Home Personal | Creator split. Wave 2 = 3. With these 9 shipped, Home would be about 25–27 cards unless shoreline, booth and birthday step down to "story versions" of the new carousels. The owner set ~20, so after wave 2 the next audit should decide whether a story version and its carousel count as one card.

## Contact sheets (not committed)
- `node qa/contact.mjs OUT.png` (dev server up) on this branch: **62 cards** (40 templates × their layouts, hidden ones dimmed with a dashed red outline), 2000 × 3710 px, **7.9 MB**. Not committed: it is over 1 MB, and the sample photos show real people (public KB). Regenerate with the same command.
- What it shows: the 25 Home cards read as 6 looks repeated: paper + taped prints (bento, dump, scatter, scrapbook), dark full-bleed hero + serif (shoreline, panorama, cover, countdown), Anton poster (puzzle, flashcut, recap, monthrecap), pink handwritten (booth, bestie), electric-blue shop (drop, catalogue) and a single lilac birthday. The strongest cards on Home are ticket, catalogue, monthrecap, scrapbook and shoreline. The weakest are the equal-tile grids (bento, mosaic, strips) and the near-empty last slides of the seamless carousels.
- A second sheet, made with a scratch script (not committed): every template with the 3 bad photos in every slot (dark, busy, 4:1 strip), plus a busy-first pass for the 18 hero templates. Most layouts hold. The fails are in the B and K columns: small editable text on photos (editorial, shoreline and panorama place/date, countdown sub, cover labels) and four hidden templates (gridrun, cutouts, moodboard, sidebyside).

## Open for the lead
1. Owner nod on retiring **nowplaying** (and on Festive card joining wave 1).
2. Sample names and @handles in default copy (bestie, cover, birthday, ticket, drop, catalogue, editorial, classic): the copy rule says example copy reads like a real caption. Suggest "you / me" and an empty handle, hidden when blank.
3. Card subline rule (min–max) and the `card-best` changes belong to the Home split builder.
4. The monthrecap calendar is a real bug (wrong today): a T0 fix, not wave work.
