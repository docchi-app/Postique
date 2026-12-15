# Audit 1A: mechanical audit of every template and variant (2026-12-15)
Branch `feat/templates-slice`. Mechanical only: the name and the default copy against the real slots, slides and layouts; duplicate clusters; the "trending" tag. No trend evidence is used. Design-quality keep/fix/retire (audit 1B) comes later.

- 40 templates, 36 layout variants (62 cards when every layout is drawn). 32 of 40 templates are tagged "trending".
- **Hidden: 15. On Home: 25.** Hidden = `hidden: true` in the template file. Files, ids and an opened editor still work; QA scripts still draw them. Home lists `HOME_TEMPLATES` (`src/templates/index.ts`).
- Home chip "Trending" removed (the other chips are untouched). The "trending" tag stays in the template files but nothing reads it any more; the Personal/Creator split will replace the categories.
- Contact sheet of every card (hidden ones are dimmed with a dashed red outline and marked): see the path in the builder report; the PNG is not in git (over 1 MB). Regenerate with `node qa/contact.mjs OUT.png` (dev server up).
- Seasonal and date strings are checked against today (2026-12-15).
- Default text strings changed (everything else is names): `editorial` cover line, `recap` subtitle, `dayinlife` date. Pixel diff vs main (`qa/same.mjs`) differs only in those three templates, as expected. Names are not drawn on the canvas, so no pixel changes come from renames.

## Kept on Home (25)

| id | format | name before → after | cluster |
|---|---|---|---|
| dumpgrid | carousel, 2 slides | Seamless dump → **2-slide photo dump** | Dump carousel |
| bento | story, 4 s | Bento → **Bento recap** | Grid collage (story) |
| shoreline | carousel, 3 slides | Shoreline → **Trip carousel, 3–5 slides** | Seamless trip carousel |
| booth | story, 6 s | Photo booth → **Photo booth strip** | Friends duo / booth |
| scrapbook | carousel, 3 slides | Scrapbook → **3-slide scrapbook** | Scrapbook carousel (unique) |
| puzzle | puzzle, 3 cols | Profile puzzle (unchanged) | Profile puzzle |
| dayinlife | story, 7 s | Day in my life (unchanged) | Day timeline (unique) |
| flashcut | story, 6 s | Flash cut → **Flash-cut reel** | Beat-cut Reel (unique) |
| editorial | carousel, 3 slides | Magazine → **3-slide magazine** | Magazine look; Recap (carousel) |
| mosaic | story, 4 s | Mosaic → **Photo mosaic** | Grid collage (story) |
| bestie | story, 6 s | Bestie → **Bestie duo** | Friends duo / booth |
| dump | story, 7 s | Photo dump → **Photo dump story** | Polaroid prints (story) |
| scatter | story, 5 s | Polaroid scatter (unchanged) | Polaroid prints (story) |
| panorama | carousel, 3 slides | Panorama → **3-slide panorama** | Seamless trip carousel |
| nowplaying | story, 7 s | Now playing (unchanged) | Song card (unique) |
| strips | story, 4 s | Tall strip → **Photo bands** | Photo bands (story) |
| monthrecap | carousel, 3 slides | Month in photos → **3-slide month recap** | Recap (carousel) |
| cover | story, 7 s | Cover story → **Magazine cover** | Bold title on one photo (story); Magazine look |
| ticket | story, 7 s | Boarding pass (unchanged) | Trip announcement (unique) |
| countdown | story, 6 s | Countdown → **Countdown reveal** | Bold title on one photo (story) |
| recap | story, 8 s | Year recap → **Year in numbers** | Recap |
| birthday | story, 7 s | Birthday → **Birthday wish** | Bold title on one photo (story) |
| split | story, 6 s | Then / Now (unchanged) | Then / now (story) |
| drop | story, 7 s | New drop → **Product drop** | Shop |
| catalogue | carousel, 4 slides | Shop carousel → **4-slide product carousel** | Shop |

## Hidden (15) and why

| id | name | cluster | reason | the kept alternative |
|---|---|---|---|---|
| classic | Classic grid | Grid collage (story) | Plain 2x2 / 2x3 / 3x3 grid, the weakest of the grid collages. Bento Recap (4-6 photos) and Photo mosaic (5 or 7, hero tile) cover it with better design. | bento, mosaic |
| magrid | Magazine grid | Magazine look; Grid collage | Same magazine look as the 3-slide magazine and the magazine cover, and its copy ("The Soft Life") repeats the magazine. | editorial (3-slide magazine), cover |
| sidebyside | Side by side | Then / now (story) | Then/now cluster: Then / Now (split) has the bolder look. Also its default copy "then / now / next" promises a third label the default 2-column layout cannot show. | split |
| polaroidwall | Polaroid line | Polaroid prints (story) | Prints cluster: Polaroid scatter has 3/4/5 layouts and stronger depth. This one captions only 3 of its 6 photos. | scatter |
| filmstrip | Film strip | Photo bands (story) | Bands cluster: Photo bands has 3/4 layouts and a real date line. Copy "the little things" repeats Bento recap. | strips |
| moodboard | Moodboard | Collage / mood (story) | Collage cluster: nice palette-from-photo touch, but collage stories are already covered by Bento recap and Photo dump story. Recoverable if a "mood" intent comes back. | bento, dump |
| glitch | Glitch | Bold title on one photo (story) | Bold-title cluster: Countdown reveal covers announcements. "NEW ERA / SEASON 02 - OUT NOW" claims a release and repeats the cover badge. | countdown |
| chrome | Chrome Y2K | Bold title on one photo (story) | Bold-title cluster: title is the label "ERA". Y2K look is distinct but Birthday wish covers the party use. | birthday |
| frame | Gallery frame | Bold title on one photo (story) | One-photo cluster: Magazine cover and the 3-slide panorama already give a single hero photo. | cover, panorama |
| journal | Weekend journal | Trip story carousel | Trip story carousel: Trip carousel (3-5 slides) covers trips; the text-only first slide adds little. | shoreline |
| frames | Frames | Seamless trip carousel | Gallery carousel: same prints-on-photo look as Trip carousel; copy "Little frames / moments I kept" are labels; layout names are backdrops, not counts. | shoreline |
| gridrun | Grid run | Dump carousel; Seamless carousel | Dump carousel: 2-slide photo dump covers it; name "Grid run" says nothing. | dumpgrid |
| cutouts | Cut-outs | Portrait carousel | Portrait carousel with the same dark-sunset look as Trip carousel; "main character era" is a label. Distinct cut-out idea: first candidate to restore for the Personal wave. | editorial, scrapbook |
| filmroll | Film roll | Film look carousel | Film-look carousel: copy names a place ("ROLL 01 - GOA"); Photo bands and the scrapbook cover the nostalgic look. 5 slides is long for one photo each. | strips, scrapbook |
| puzzlemix | Puzzle mix | Profile puzzle | Puzzle family: Profile puzzle works with a single photo and has 3 / 6 / 9 post layouts. Mix is the same idea with a sticker tile. | puzzle |

## Per template (all 40)

Default copy shows `key="value"`; a changed value reads `old → new`. "Photos" is the most any layout uses (what the card says). "Trending" is the tag before this change.

| id | format | photos / slides | name (EN / HI) | default copy | mismatch flags | cluster | trending | status |
|---|---|---|---|---|---|---|---|---|
| dumpgrid | carousel | 7 photos, 2 slides | Seamless dump → **2-slide photo dump** / सीमलेस डंप → **2 स्लाइड का फ़ोटो डंप** | label="december dump ♡"<br>note="swipe for more →" | Name does not say it is 2 slides. 7 photos over 2 slides (guide is right). [fixed name] | Dump carousel | yes | on Home |
| bento | story | 6 photos | Bento → **Bento recap** / बेंटो → **बेंटो रीकैप** | title="little things"<br>tag="dec · week 50" | Name vague. Card says "6 photos" but the default layout (bento-5) uses 5; layouts 4/5/6 pick by photo count. [fixed name] | Grid collage (story) | yes | on Home |
| shoreline | carousel | 6 photos, 3 slides | Shoreline → **Trip carousel, 3–5 slides** / शोरलाइन → **ट्रिप कैरोसेल, 3–5 स्लाइड** | title="Shoreline days"<br>caption="salt in my hair"<br>place="GOKARNA"<br>date="DEC 2026" | Name opaque (not a trip, not a count). Card says "6 photos"; default shore-3 uses 4 (3/4/5 slides use 4/5/6). [fixed name] | Seamless trip carousel | yes | on Home |
| booth | story | 4 photos | Photo booth → **Photo booth strip** / फ़ोटो बूथ → **फ़ोटो बूथ पट्टी** | line="us, again"<br>date="13.12.26" | Name does not say strip. Copy OK. [fixed name] | Friends duo / booth | yes | on Home |
| scrapbook | carousel | 6 photos, 3 slides | Scrapbook → **3-slide scrapbook** / स्क्रैपबुक → **3 स्लाइड का स्क्रैपबुक** | title="our little adventures"<br>n1="core memory"<br>n2="we laughed so much"<br>n3="again soon?" | Name has no count (always 3 slides). "PAGE 01 / PAGE 02" are fixed text. [fixed name] | Scrapbook carousel (unique) | yes | on Home |
| puzzle | puzzle | 1 photos | Profile puzzle / प्रोफ़ाइल पज़ल | title="HELLO 2027"<br>sub="new year, new feed" | Copy "HELLO 2027" is time-bound (editable). Layouts 3/6/9 posts cut the same single photo. OK. | Profile puzzle | yes | on Home |
| dayinlife | story | 5 photos | Day in my life / मेरा एक दिन | title="a day in my life"<br>date="SAT, 13 DEC" → "SAT, 12 DEC"<br>t1="07:30"<br>l1="chai before anything"<br>t2="10:00"<br>l2="city walk"<br>t3="13:30"<br>l3="lunch with the gang"<br>t4="18:00"<br>l4="sunset, obviously"<br>t5="22:00"<br>l5="movie night" | Date "SAT, 13 DEC" is a Sunday in 2026. 5 photos = 5 times (OK). [fixed date] | Day timeline (unique) | yes | on Home |
| flashcut | story | 5 photos | Flash cut → **Flash-cut reel** / फ़्लैश कट → **फ़्लैश कट रील** | words="THIS IS OUR BEST SUMMER"<br>title="SUMMER ’26"<br>sub="WATCH TILL THE END" | "BEST SUMMER / SUMMER ’26" is seasonal in December (5 words = 5 photos, OK). Name does not say it is a video. [fixed name; copy left] | Beat-cut Reel (unique) | yes | on Home |
| editorial | carousel | 3 photos, 3 slides | Magazine → **3-slide magazine** / मैगज़ीन → **3 स्लाइड की मैगज़ीन** | mag="SUNDAY"<br>issue="THE SOFT LIFE ISSUE"<br>cover="12 things that made my year" → "my year, in 3 pages"<br>quote="I said yes to everything this year."<br>credit="words & photos by riya" | Cover line "12 things that made my year" on a 3-slide, 3-photo issue. This is the owner's example. Name has no count. [fixed copy + name] | Magazine look; Recap (carousel) | yes | on Home |
| mosaic | story | 7 photos | Mosaic → **Photo mosaic** / मोज़ेक → **फ़ोटो मोज़ेक** | title="LONG WEEKEND"<br>tag="goa · 4 days · 2026" | Name vague. Card says "7 photos"; default mosaic-5 uses 5. "goa - 4 days" is an editable claim. [fixed name] | Grid collage (story) | yes | on Home |
| gridrun | carousel | 6 photos, 3 slides | Grid run / ग्रिड रन | title="The long weekend"<br>date="DEC 2026"<br>note="swipe →" | Name "Grid run" opaque. Card says "6 photos"; default uses 5. | Dump carousel; Seamless carousel | no | **hidden** |
| bestie | story | 2 photos | Bestie → **Bestie duo** / बेस्टी → **बेस्टी जोड़ी** | title="you & me"<br>a="riya"<br>b="anu"<br>since="since 2016" | Name only says "Bestie" (2 photos). [fixed name] | Friends duo / booth | yes | on Home |
| classic | story | 9 photos | Classic grid / क्लासिक ग्रिड | title="THE WEEKEND"<br>handle="@riya · 12.12.26" | Card says "9 photos" but the default layout (2x2) uses 4. "THE WEEKEND" is a label. | Grid collage (story) | yes | **hidden** |
| dump | story | 4 photos | Photo dump → **Photo dump story** / फ़ोटो डंप → **फ़ोटो डंप स्टोरी** | title="december dump"<br>note1="the gang ♡"<br>note2="too much chai"<br>date="12 12 '26"<br>sticker="10/10" | Name too generic next to the 2-slide dump. dump-3 uses 3 of 4 photos. [fixed name] | Polaroid prints (story) | yes | on Home |
| scatter | story | 5 photos | Polaroid scatter / पोलरॉइड बिखरे | title="our little archive"<br>caption="best days, always" | Card says "5 photos"; default scatter-3 uses 3 (layouts 3/4/5 pick by photo count). Copy OK. | Polaroid prints (story) | yes | on Home |
| frames | carousel | 5 photos, 3 slides | Frames / फ़्रेम्स | title="Little frames"<br>caption="moments I kept"<br>date="DEC 2026" | Name opaque. Copy "Little frames / moments I kept" is label-like. Layout names are backdrops (Photo / Paper / Blur), all 3 slides. | Seamless trip carousel | no | **hidden** |
| panorama | carousel | 2 photos, 3 slides | Panorama → **3-slide panorama** / पैनोरमा → **3 स्लाइड का पैनोरमा** | title="Goa, finally."<br>caption="best 3 days ever"<br>place="PALOLEM, GOA"<br>date="DEC 2026" | Name has no count. 3 slides, 2 photos (photo 1 spans all 3). [fixed name] | Seamless trip carousel | yes | on Home |
| sidebyside | story | 3 photos | Side by side / साथ-साथ | title="then & now"<br>labels="then / now / next" | Labels "then / now / next": "next" is dropped on the default 2-column layout. Card says "3 photos", default shows 2. | Then / now (story) | no | **hidden** |
| nowplaying | story | 1 photos | Now playing / नाउ प्लेइंग | song="Main Character"<br>artist="Riya & the gang"<br>lyric="this is our favourite part" | None. | Song card (unique) | yes | on Home |
| magrid | story | 4 photos | Magazine grid / मैगज़ीन ग्रिड | headline="The Soft Life"<br>kicker="THE DECEMBER ISSUE" | Copy "The Soft Life" duplicates the magazine. Card says "4 photos", default uses 3. | Magazine look; Grid collage | yes | **hidden** |
| cutouts | carousel | 5 photos, 3 slides | Cut-outs / कट-आउट्स | title="main character era"<br>date="DEC 2026" | "main character era" is a label. OK on counts (3 slides / 5 photos, 2 slides / 4 photos). | Portrait carousel | yes | **hidden** |
| polaroidwall | story | 6 photos | Polaroid line / पोलरॉइड लाइन | title="moments worth keeping"<br>c1="goa"<br>c2="chai o’clock"<br>c3="the hills" | 6 photos but only 3 captions (photos 1, 3, 5). | Polaroid prints (story) | yes | **hidden** |
| puzzlemix | puzzle | 5 photos | Puzzle mix / पज़ल मिक्स | title="new year"<br>sub="same me ✿" | Layout cell count (6 / 3) differs from the 9 / 6 posts: one cell is a text tile. OK. | Profile puzzle | yes | **hidden** |
| strips | story | 4 photos | Tall strip → **Photo bands** / लंबी पट्टी → **फ़ोटो पट्टियाँ** | date="12 · 12 · 26"<br>title="saturday roll" | Name "Tall strip" does not say what it is. Card says "4 photos"; default strip-3 uses 3. [fixed name] | Photo bands (story) | yes | on Home |
| monthrecap | carousel | 6 photos, 3 slides | Month in photos → **3-slide month recap** / महीने की झलक → **3 स्लाइड का महीने का रीकैप** | month="DECEMBER"<br>year="2026"<br>line="my month in photos"<br>outro="see you in january" | Name has no count (3 slides). Copy matches. [fixed name] | Recap (carousel) | no | on Home |
| cover | story | 1 photos | Cover story → **Magazine cover** / कवर स्टोरी → **मैगज़ीन कवर** | title="MOOD"<br>line="Riya, unbothered."<br>badge="NEW ERA"<br>issue="VOL. 03 — DEC 2026" | Name "Cover story" is ambiguous with the magazine. "MOOD" is a label; "NO. 03" and "THE ISSUE" are fixed text. [fixed name] | Bold title on one photo (story); Magazine look | yes | on Home |
| filmroll | carousel | 5 photos, 5 slides | Film roll / फ़िल्म रोल | roll="ROLL 01 — GOA"<br>date="'26 12 13" | "ROLL 01 - GOA" bakes in a place. 5 slides / 5 photos OK, name has no count. | Film look carousel | yes | **hidden** |
| glitch | story | 1 photos | Glitch / ग्लिच | title="NEW ERA"<br>sub="SEASON 02 — OUT NOW" | "NEW ERA / SEASON 02 - OUT NOW" claims a release (label, not a caption). | Bold title on one photo (story) | yes | **hidden** |
| moodboard | story | 4 photos | Moodboard / मूडबोर्ड | title="mood: golden hour"<br>w1="slow mornings"<br>w2="sun on skin" | None (palette is taken from photo 1). | Collage / mood (story) | yes | **hidden** |
| ticket | story | 2 photos | Boarding pass / बोर्डिंग पास | dest="GOA"<br>from="BOM"<br>to="GOI"<br>name="RIYA + 3"<br>date="12 DEC"<br>seat="1A" | "BOARDING PASS" fixed. OK. | Trip announcement (unique) | yes | on Home |
| journal | carousel | 3 photos, 4 slides | Weekend journal / वीकेंड जर्नल | title="a slow weekend in the hills"<br>date="12—14 DEC"<br>c1="the drive up"<br>c2="coffee with a view"<br>c3="maggi tastes better here" | Slide 1 has no photo (title only); 4 slides, 3 photos, 3 captions OK. | Trip story carousel | no | **hidden** |
| countdown | story | 1 photos | Countdown → **Countdown reveal** / काउंटडाउन → **काउंटडाउन रिवील** | title="WE’RE LIVE"<br>sub="the wait is over" | 3-2-1 only plays in the video; the image shows just the reveal. Name did not say reveal. [fixed name] | Bold title on one photo (story) | no | on Home |
| filmstrip | story | 4 photos | Film strip / फ़िल्म स्ट्रिप | title="the little things"<br>sub="DECEMBER, MOSTLY" | Title "the little things" repeats Bento. "DECEMBER, MOSTLY" OK. | Photo bands (story) | yes | **hidden** |
| chrome | story | 1 photos | Chrome Y2K / क्रोम Y2K | title="ERA"<br>sub="MAIN CHARACTER • 2026" | "ERA" and "MAIN CHARACTER - 2026" are labels. Name says the look, not the use. | Bold title on one photo (story) | yes | **hidden** |
| recap | story | 3 photos | Year recap → **Year in numbers** / साल की झलक → **साल, आँकड़ों में** | year="2026"<br>sub="in photos" → "in numbers"<br>s1="1,284"<br>l1="photos taken"<br>s2="Goa"<br>l2="favourite trip"<br>s3="38"<br>l3="cups of chai" | "2026 in photos" over a layout that is half stats. Name "Year recap" said nothing about numbers. [fixed copy + name] | Recap | yes | on Home |
| birthday | story | 1 photos | Birthday → **Birthday wish** / जन्मदिन → **जन्मदिन की बधाई** | age="25"<br>name="Happy birthday, Anu"<br>note="main character energy"<br>date="14.12.2026" | Name OK but plain. [fixed name] | Bold title on one photo (story) | no | on Home |
| frame | story | 1 photos | Gallery frame / गैलरी फ़्रेम | caption="somewhere quiet"<br>place="SPITI, HIMACHAL"<br>meta="32.2°N  78.0°E" | None. | Bold title on one photo (story) | yes | **hidden** |
| split | story | 2 photos | Then / Now / तब / अब | top="2016"<br>bottom="2026"<br>middle="same people. new chapter." | None. | Then / now (story) | yes | on Home |
| drop | story | 2 photos | New drop → **Product drop** / नया प्रोडक्ट → **प्रोडक्ट ड्रॉप** | headline="NEW DROP"<br>product="The Kaya bottle"<br>price="₹1,299"<br>cta="DM “BOTTLE” to order"<br>handle="@studio.kaya" | None; name now says it is a product drop. [fixed name] | Shop | yes | on Home |
| catalogue | carousel | 3 photos, 4 slides | Shop carousel → **4-slide product carousel** / शॉप कैरोसेल → **4 स्लाइड का प्रोडक्ट कैरोसेल** | brand="STUDIO KAYA"<br>product="The Kaya bottle"<br>price="₹1,299"<br>d1="Keeps chai hot for 12 hours"<br>d2="Steel inside, matte outside"<br>d3="Fits every cup holder"<br>s1="DM us “BOTTLE”"<br>s2="Pay by UPI"<br>s3="At your door in 3 days"<br>handle="@studio.kaya" | Name has no count (4 slides, 3 photos: slide 4 is text). [fixed name] | Shop | no | on Home |

## Layout variants (one row per variant)

The layouts of a template are its own switcher in the editor. A hidden template hides all its variants. "Cells" = photos that layout uses. "Auto" = the layout follows how many photos are added.

| template / layout | name | cells | slides or rows | cluster | status | note |
|---|---|---|---|---|---|---|
| bento / bento-5 | Bento 5 / बेंटो 5 | 5 | - | Grid collage (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| bento / bento-4 | Bento 4 / बेंटो 4 | 4 | - | Grid collage (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| bento / bento-6 | Bento 6 / बेंटो 6 | 6 | - | Grid collage (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| shoreline / shore-3 | 3 slides / 3 स्लाइड | 4 | 3 slides | Seamless trip carousel | on Home | picked by photo count (Auto), or by hand in Layout |
| shoreline / shore-4 | 4 slides / 4 स्लाइड | 5 | 4 slides | Seamless trip carousel | on Home | picked by photo count (Auto), or by hand in Layout |
| shoreline / shore-5 | 5 slides / 5 स्लाइड | 6 | 5 slides | Seamless trip carousel | on Home | picked by photo count (Auto), or by hand in Layout |
| puzzle / rows-3 | 9 posts / 9 पोस्ट | 1 | 3 rows | Profile puzzle | on Home | posts in the profile grid |
| puzzle / rows-2 | 6 posts / 6 पोस्ट | 1 | 2 rows | Profile puzzle | on Home | posts in the profile grid |
| puzzle / rows-1 | 3 posts / 3 पोस्ट | 1 | 1 rows | Profile puzzle | on Home | posts in the profile grid |
| mosaic / mosaic-5 | Mosaic 5 / मोज़ेक 5 | 5 | - | Grid collage (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| mosaic / mosaic-7 | Mosaic 7 / मोज़ेक 7 | 7 | - | Grid collage (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| gridrun / gridrun-1-2 | 1 + 2 then wide / 1 + 2 फिर चौड़ी | 5 | 3 slides | Dump carousel; Seamless carousel | hidden | picked by photo count (Auto), or by hand in Layout |
| gridrun / gridrun-2x2 | 2 × 2 then wide / 2 × 2 फिर चौड़ी | 6 | 3 slides | Dump carousel; Seamless carousel | hidden | picked by photo count (Auto), or by hand in Layout |
| gridrun / gridrun-wide-1-2 | Wide then 1 + 2 / चौड़ी फिर 1 + 2 | 5 | 3 slides | Dump carousel; Seamless carousel | hidden | picked by photo count (Auto), or by hand in Layout |
| classic / grid-2x2 | 2 × 2 / 2 × 2 | 4 | - | Grid collage (story) | hidden | picked by photo count (Auto), or by hand in Layout |
| classic / grid-2x3 | 2 × 3 / 2 × 3 | 6 | - | Grid collage (story) | hidden | picked by photo count (Auto), or by hand in Layout |
| classic / grid-3x3 | 3 × 3 / 3 × 3 | 9 | - | Grid collage (story) | hidden | picked by photo count (Auto), or by hand in Layout |
| dump / dump-4 | 4 cards / 4 कार्ड | 4 | - | Polaroid prints (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| dump / dump-3 | 3 cards / 3 कार्ड | 3 | - | Polaroid prints (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| scatter / scatter-3 | 3 prints / 3 प्रिंट | 3 | - | Polaroid prints (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| scatter / scatter-4 | 4 prints / 4 प्रिंट | 4 | - | Polaroid prints (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| scatter / scatter-5 | 5 prints / 5 प्रिंट | 5 | - | Polaroid prints (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| frames / frames-photo | Photo backdrop / फ़ोटो बैकग्राउंड | 5 | 3 slides | Seamless trip carousel | hidden | backdrop choice, not a count |
| frames / frames-paper | Paper / काग़ज़ | 4 | 3 slides | Seamless trip carousel | hidden | backdrop choice, not a count |
| frames / frames-blur | Blur / ब्लर | 4 | 3 slides | Seamless trip carousel | hidden | backdrop choice, not a count |
| sidebyside / cols-2 | 2 columns / 2 कॉलम | 2 | - | Then / now (story) | hidden | orientation / count |
| sidebyside / cols-3 | 3 columns / 3 कॉलम | 3 | - | Then / now (story) | hidden | orientation / count |
| sidebyside / rows-2 | 2 rows / 2 पंक्ति | 2 | - | Then / now (story) | hidden | orientation / count |
| magrid / mag-3 | Hero + 2 / हीरो + 2 | 3 | - | Magazine look; Grid collage | hidden | picked by photo count (Auto), or by hand in Layout |
| magrid / mag-4 | Hero + 3 / हीरो + 3 | 4 | - | Magazine look; Grid collage | hidden | picked by photo count (Auto), or by hand in Layout |
| cutouts / cutouts-3 | 3 slides / 3 स्लाइड | 5 | 3 slides | Portrait carousel | hidden | a look, not a photo count |
| cutouts / cutouts-2 | 2 slides / 2 स्लाइड | 4 | 2 slides | Portrait carousel | hidden | a look, not a photo count |
| puzzlemix / mix-9 | 9 posts / 9 पोस्ट | 6 | 3 rows | Profile puzzle | hidden | posts in the profile grid |
| puzzlemix / mix-6 | 6 posts / 6 पोस्ट | 3 | 2 rows | Profile puzzle | hidden | posts in the profile grid |
| strips / strip-3 | 3 bands / 3 पट्टी | 3 | - | Photo bands (story) | on Home | picked by photo count (Auto), or by hand in Layout |
| strips / strip-4 | 4 bands / 4 पट्टी | 4 | - | Photo bands (story) | on Home | picked by photo count (Auto), or by hand in Layout |

## QA run on this branch (2026-12-15)
- `npm run build` clean. `qa/same.mjs` (main vs branch): carousels/grids/puzzles identical except `editorial` (copy changed, 3 of 3 moments); stories identical except `dayinlife`, `recap` (copy changed). All 40 templates, hidden included, still draw.
- `qa/exports.mjs`, `qa/back.mjs`, `qa/nativesave.mjs`: all pass, 0 console errors. `qa/safezones.mjs`: PASS. `qa/feed.mjs` (4x CPU, main vs branch): branch no worse (25 cards instead of 40), 0 errors.
- Home at 412 px: 25 cards, chips All, Carousels, Grids, Flashy, Friends, Travel, Birthday, For shops, Recap; every chip still has cards. English and Hindi card names fit on one line.


## Follow-ups seen but not done (out of this slice)
- Home card subline shows the *most* photos any layout uses (e.g. Bento "6 photos", default layout uses 5). Say "up to 6" when the Home split ships.
- Field values have no Hindi version: Hindi mode changes names and labels only, the example copy stays English/Hinglish (owner decision 2026-12-15).
- The Personal/Creator split replaces the 9 categories; the "trending" tag can then be deleted from the files.
- Slide counts are fixed per template until the variable-slide-count spec (step 2).
