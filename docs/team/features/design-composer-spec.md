# Design composer: the thinking half of the design engine
Status: Plan DA spec, 2026-12-23. Not built. Branch da/design-composer, from feat/design-engine 81dee35.
Format and tools: design-engine.md, design-engine-tool.md. Owner's direction: D-103. The six kept designs are the quality level:
Didi ki shaadi, December, Two days in Udaipur, Her hands, Sea line, Six yards.

## The plan in six lines
1. In the studio, an AI session designs by hand in Design JSON. Code never designs there; it only checks.
2. The judge removes broken designs. It never says a design is good. A second AI session looks at the pictures, then the owner decides.
3. Taste is one short text file in the owner's words. No scores.
4. A batch is 12 different ideas, written down as ideas before anything is drawn.
5. On the phone, code picks among approved designs and decides which photo goes where and how it is cropped. It never invents a layout.
6. Biggest risk: the six kept designs show almost no faces. People's own photos are mostly faces. So we test that first.

## What was measured for this plan
The six and nine deliberately bad designs were drawn with the real renderer and measured (desktop Chromium, English, Hindi and the plain photo set).
The measuring script was throwaway; the definitions below are enough to rebuild it.

| Finding | Meaning |
|---|---|
| The study's pass marks reject **all six** kept designs | Those marks must not be used. New ones below |
| `check.mjs` fails **3 of the 6**: letters larger than 120 (December, Sea line, Six yards), and one word box past the slide edge (Six yards) | The checker is stricter than the owner. Fix it first |
| The app's face finder found a face in **1 of the 66** sample photos used by the six | Hands, backs, places and food. No face rule has ever been tested |
| With the plain photo set, Udaipur still looks good; Her hands loses its first photo to an over-tight crop | Designs with few, large photos depend most on the crop |
| w5-gutter and w5-long-view measure as near twins (0.24) | Lookalikes already exist among the live ones |

## 1. Who designs in the studio
**Answer: an AI session writes the Design JSON by hand, one idea at a time, inside rules, with the judge as a check. No code composer in the studio.**
Reason: the only thing that has produced a kept design is a session with an idea; the code composer produced none.

- Honest comparison: the study's composer shuffled 14 patterns. Its own report called one result "not good enough" and the other "near our weaker designs", and it preferred its score to the better picture. The six kept ones each have an idea in the layout that a shuffler cannot reach: the horizon line that every photo stands on, a ruler that measures the saree, a sentence that answers itself.
- A mix was considered (code makes 50 starts, a session polishes). Rejected: starts made from the same parts pull every design to the same place.
- What stays of the composer: only its photo placing (`fit`, `assign` in the study's `compose.ts`), rewritten for the phone in slice 5. `patterns.ts` and `compose.ts` are not carried over.

**Rules for a designer session**
1. Write the idea in one line, and what runs from first slide to last (a line, a size, a colour, a sentence). No line, no design.
2. Choose photos before layout. The layout follows the photos and must also survive the plain set and the face set.
3. Draw the cover and two middle slides first. Look. If the idea is not visible with the words hidden, change the idea, not the colours.
4. At most 3 rounds of looking and fixing per design. Still weak: drop it and say so. Never pad a batch.
5. Read taste.md first. Look at the six pictures, never at SCRL pictures.

## 2. The judge
**Answer: code rejects only faults it can be certain of; everything about taste goes to a second AI session that looks at the picture, then to the owner.**
Reason: every taste-like number tried so far (dead space, share of joins crossed) failed designs the owner kept.

### Code: hard fail
Units: slide 360 × 450. "Photo area" comes from the photo boxes the renderer reports (`studyRecs()` in luma.ts), on a 36 × 45 grid.

| Fault | How it is measured | Fail when | Six kept (worst) | Bad one it caught |
|---|---|---|---|---|
| Weak contrast | Draw with and without words. On pixels that are letters, contrast of letter against what was there; take the worst fifth per word. English, Hindi and plain set | < 2.8 | 3.1 | pale words 1.2; recolour 2.1 |
| Long Hindi | `layWord` on the Hindi words, and on a stress set 1.6× as long | own words cut, or shrunk below 0.6; stress words cut on a title (stress part not tried yet) | 0 cut, 0.78 | long Hindi: 9 words cut |
| Too small | smallest letter | < 8.67 | passes | (validator) |
| Nothing big | largest photo share of any slide | < 0.40 | 0.45 | same box 0.30; tiny 0.05 |
| Dead slide | largest empty rectangle in photo area, words not counted | > 0.85 | 0.71 | tiny photos 1.0 |
| No reason to swipe | joins crossed by a photo (skip for single posts) | none | 0.29 of joins | same box, tiny, slivers: 0 |
| Same slide again | slides whose outlines differ by < 0.10 | 3 or more alike | 2 | same box: all 8 |
| Sliver crop | short side ÷ long side of a photo spot | < 0.28 | 0.33 | slivers 0.22 |
| Lookalike | see below | < 0.50 | 0.58 | recolour 0; mirror 0.24; nudged copy 0.49 |
| Cut face | face box from the finder, against the spot | > 10% of a main face outside | not testable yet | slice 1 |
| Face on a join | face box against each join | nearer than 10 units | not testable yet | slice 1 |
| Word on a face | word pixels against face boxes | any overlap | not testable yet | slice 1 |
| Word on a join | word room, and any neighbour's print reaching under it | outside its slide, or a print under a word not made for it | rule new | slice 1 |

Result on the marks above: **6 of 6 kept pass, 8 of 9 bad ones fail.** The ninth, prints dragged half over every join, has 5 subjects on joins against at most 3 in a kept design.
That is a warning, not a fail: Udaipur has 3 and is good, because the subject there is a building. With faces it becomes a hard fail.
These marks were set after seeing 15 designs. Any design the owner keeps that fails a mark means the mark is wrong: move the mark, note it in taste.md.
The nudged copy (0.49) sits very close to the mark, so **0.50 to 0.60 always goes to the AI look** beside its nearest neighbour.

**Lookalike distance.** For each slide, the photo area and its outlines. Difference of two slides = half (1 − shared area ÷ joined area) + half the same for outlines.
Distance of two designs = the average over A's slides of the closest slide in B; take the smaller of B as it is and B mirrored. Colour is not in it at all, so a recolour is always 0.
Compare with every carousel template (fixed-length ones too, which this test did not cover), all kept designs, all of this batch, and all dropped designs. Skip slides with no photo (the test did not, so re-measure).

### AI look: one session, pictures only
It gets the strips (English, Hindi, plain, faces), the one-line idea and the nearest lookalike. It does not get the designer's explanation. It answers yes or no with a reason:
1. Words hidden: is the idea still visible?
2. Would this stand beside the six? Name the closest of the six and say which is better.
3. Is any space unfinished rather than calm? Which slide?
4. Do the photos belong to one day, one person or one shop?
5. Does the Hindi read as if someone would say it?
6. Any face, hand or object that looks AI-made, wrong or unkind?
7. Same idea as another in this batch, even with a different layout?
Two "no" answers: back to the designer once, then dropped. The looker may not fix.

## 3. Taste memory
**Answer: one text file, `docs/team/research/taste.md`, read in full by every designer and looker. No scores on parts.**
Reason: 12 verdicts a batch is far too few to score parts, and the owner's reasons are about ideas, not parts.

- **Top, at most 30 lines: what we know.** Likes and rejects from design-engine.md, then one line per lesson with its proof: "Numbers as pictures work (December, kept)".
- **Below: every verdict, only ever added to.** batch · design id · keep, change or drop · the owner's own words · the idea in one line · link to its picture.
- The six kept ones are the first six lines. Where the owner gave no reason, write "no reason given". Never invent one.
- After each batch the lead writes the verdicts and rewrites the top. A lesson needs two verdicts, or the owner saying it outright; one drop is not a rule.
- A quarter of each batch (3 of 12) must try something the top part does not mention. Otherwise taste shrinks to copies of the six.
- The repo is public: no names or personal details in the owner's quotes.

## 4. Batch process
**Answer: 12 written ideas → photos → 4 designers with 3 ideas each → judge → one looker → one fix → one page → the owner's marks → only kept ones go live.**
Reason: three designs per session is what gave the six.

| Step | Who | Tokens (estimate) |
|---|---|---|
| a. 12 ideas as a table, checked for sameness | lead | 10K |
| b. Photos: about 100 found, checked, credited, focus point set | 1 photo session | 90K |
| c. 3 designs each: draw, look, fix, judge | 4 designer sessions, at the same time | 4 × 100K |
| d. Pictures only | 1 looker session | 60K |
| e. One fix pass for those sent back | 1 designer session | 80K |
| f. Review page, verdicts into taste.md | lead or a helper | 30K |
| **Total** | **7 sessions** | **about 670K** |
Time: about 2 hours of session time with the designers side by side, plus the owner's marking. An estimate; batch 1 records the real figures in costlog.md.
If batch 1 costs over 1M tokens, or fewer than 6 are kept, stop and rethink before batch 2.

**Stopping 12 from looking alike**
- Before drawing, each idea has a row: what runs through it · photo shape · number of photos · paper · letters · voice · kind of day. Any two rows share at most 2 of the 7.
- Batch limits: at most 3 with tilted white prints (three of the six have them), at most 4 with the tall serif (four of the six), at most 3 with handwriting. At least 2 single posts. At least 5 whose words fit any photos (see 5).
- Each designer gets three ideas that are far apart, and sees the whole table.
- The judge measures all pairs; the looker sees all 12 on one page.

**Sample photos**
- At least 8 of 12 designs show 2 or more clear faces. People, never animals. Ordinary Indian homes, streets and shops first; not models.
- Unsplash first (used for the current samples), then Pixabay and others approved in D-097. Licence, page and photographer go into `scripts/samples.json`, as now.
- AI-made check, all three: the site's own AI label or tag; the photographer has a real body of work, and for anything uploaded after 2022 the page is opened, not just the thumbnail; the photo is looked at large (fingers, teeth, bangles, shop signs, the same face twice). In doubt: out.
- No children's faces close up, no named brands or shop names, nothing that shames the person shown (poverty, illness, before/after bodies).
- At most 300 KB per design, 2 MB per batch. Reuse a photo in at most 2 designs.

**Hindi check**: the judge for fit; then the looker reads each line aloud in Hindi and in Hinglish and rewrites anything translated word for word. The review page shows the Hindi strip, because the owner is the last check.

**Review page**: one private page, phone width, 12 cards. Each card swipes like a post at real size. Buttons: English / Hindi / Everyday photos / Faces. Under it the idea in one line, "closest to: …" with a small picture, and Keep / Change / Drop with a box for why.
At the bottom one button copies all marks as a short message to paste to the lead. No design is preselected and our own ranking is not shown.
**Change** = one more round, then keep or drop. A live design is frozen: any later change to its layout gets a new id.

## 5. On the phone
**Answer: the person picks photos, taps what they are about, and a finished post opens. Code ranks approved designs and places the photos.**
Reason: it is free, works offline, and every result is a layout the owner has approved.

### Photo reader
| What | Today | To add | Cost |
|---|---|---|---|
| Faces | Browser finder if there is one; else BlazeFace in a worker. In the Android app all files are already inside; on the website about 2 MB on first use, skipped on slow data. Only asked for some upright photos | Ask for **every** photo when arranging | 0 MB new. 169 ms a photo here on a desktop, waiting included. Cheap phone: not measured; plan for 0.3 to 0.8 s |
| Upright or wide | Known | – | 0 |
| Light | 16 × 16 grid (`luma.ts`) | Too dark, washed out, calm area for words | under 5 ms |
| Colour | Nothing | Main colour, grey or colourful, from a 32 px copy | under 5 ms |
| Sharp | `quality.ts` | Use it: soft photos never go in the biggest spot | 0 |
| Same moment twice | Nothing | Compare 8 × 8 light grids; keep the sharper one for big spots | under 2 ms |
| Date taken | Nothing | Read from the file when present | under 2 ms |

**No new model.** A scene model (a few MB, and more waiting on each photo) would only guess "wedding" or "trip", and one tap tells us for certain.
Known weakness: the current model is made for near faces and can miss small faces in group photos. Slice 5 tests 30 group photos; if it finds fewer than 8 in 10 faces, look again at two overlapping halves before considering another model.
No face found in an upright photo: treat the upper middle as if a face were there. A wrong guess costs a little crop; the opposite costs a head.

### How it picks
1. **Leave out** designs that cannot hold the photos (each design has a least and most number of photos after adding or removing middle slides) or are about something else.
2. **Place** the photos in each remaining design: least crop loss, best photo on the cover, sharp ones big, look-alikes apart, dates in order where the design tells a day in order. Try swaps, same photos in = same answer.
3. **Check** with the judge's face rules. A cut face, a face on a join or a word on a face: try another crop, then another order, then another design. Never show it.
4. **Rank** by crop loss, sharpness in big spots, colour against the paper, and how many photos were used. Best one opens.
Limits: 60 designs ranked in under 1 s in a worker on a cheap Android phone; under 3 s from last photo picked to a finished post, for 10 photos.

**The words problem.** "Didi's wedding" on office photos is a joke at the person's expense. Each design carries `about`: trip, family, wedding, food, friends, shop, or **any**. "Any" designs have words true of all photos ("this week", a date, a place to fill in).
If the person skips the tap, only "any" designs are used.

### What the person sees and taps
1. Home, first row: **Start with your photos**. The phone's picker opens; 1 to 20 photos.
2. One row of chips, while the photos are being read: *What is it?* Trip · Family · Wedding · Food · Friends · My shop · Just photos.
3. "Arranging your photos", at most 3 s. The finished post opens in the normal editor.
4. Two buttons: **Arrange again** (same design, other places for the photos) and **Another design** (next best). No page of results to choose from. Undo works on both.
Opening a design from Home and adding photos uses the same placing. If they already picked a design, it is never changed for them.

### Different numbers of photos
| Photos | What happens |
|---|---|
| 1 | A single post. A carousel only if a design is made for one photo |
| 2 | Single posts that hold two; else the best one, and the other waits in the tray |
| 3 | A 3 or 4 slide carousel with only 3 to 5 spots; no photo big twice |
| 4 to 10 | The normal case; middle slides are removed until the spots fit |
| 20 | Designs with contact sheets and strips. What does not fit waits in a tray, "6 not used", never dropped silently |
| Poor (dark, soft, screenshots) | No refusal. Designs with small prints first; the soft photo is never the cover if there is a better one. The dot for soft photos stays |
| Faces not readable in time | Open with the safe guess. A late answer may only ease the crop of a photo the person has not touched. It never changes order |

### Never move what the person placed
- A photo is **held** once the person drags, zooms, swaps or replaces it. A word is held once it is typed, moved or resized. Holds are saved in the draft.
- **Arrange again** changes only photos that are not held. Words are never touched. All held: the button is grey and says "You placed them all".
- **Another design** cannot keep places from a different layout. If anything is held, it opens as a **new draft**: typed words carry over by role (title, last words), the first draft stays as it was. Say so in one line.
- Adding a photo later fills an empty spot or the tray; it moves nothing.
- Drafts store the placing, not the seed, so an update never reshuffles an old draft.

## 6. First batch: 12 ideas
"Any" = words fit all photos. New shapes needed: round and arch frames (slice 3).

| # | Idea in one line | Photos | About |
|---|---|---|---|
| 1 | **Window seat**: every photo is a train window at the same height; the place names pass underneath as you swipe | 8 | trip |
| 2 | **Dabba**: round steel tiffin boxes seen from above cross every join, one for each day's menu, ending with price and "DM to order" | 6 | shop (home kitchen) |
| 3 | **Same step, every year**: the same person at the same door, from a stamp-size photo to a full page as they grow up | 6 | family |
| 4 | **Since 1987**: a family shop told like its painted signboard: one letter per slide, large, with the counter, the keys and the owner inside the story | 7 | shop |
| 5 | **One long sentence**: a single sentence in huge letters runs through the whole post, and photos sit in the gaps between its words | 5 | any |
| 6 | **The chair**: a salon's dividing line moves from left to right over the slides until the new look has the whole page | 6 | shop (salon) |
| 7 | **Last over**: six slides, six balls: a row of small burst frames below and one big moment above; for any few minutes worth slowing down | 14 | friends, any |
| 8 | **New keys**: a thin-line floor plan runs through the post and each photo is a room in it, ending at the front door | 7 | family or homestay |
| 9 | **It rained**: full-page grey photos, and one yellow shape falls a little lower on each slide until it is an umbrella-coloured last page | 6 | any |
| 10 | **Two cities**: the top half is your day, the bottom half is theirs; on the last slide the two photos become one | 9 | any (two people) |
| 11 | **Jharokha** (single post): one person in one carved-window arch, the name large under it; birthday, anniversary or remembrance | 1 | family, any |
| 12 | **Aaj khula hai** (single post): one photo of the person who runs the shop, rising from the bottom edge, today's one item and its price beside them | 1 | shop |

4 and 7 must stay clear of December's big numbers. 
"Any" designs: 5, 7, 9, 10, 11. For 7, only the sample words say cricket; the layout suits any burst.
Set aside: "one group photo, then each person close up". It is the best idea for a single photo, but the format cannot yet show one photo several times on purpose. Later.

## 7. Attack on this plan
| The owner could say | Why it might happen | What we do |
|---|---|---|
| "These are not better, they are the same" | Six good designs become a recipe: big serif, coloured paper, clever last line | Seven-column table and batch limits; 3 of 12 must be new ground; dropped ones also count as lookalikes |
| "Beautiful, but not with my photos" | The six were seen with professional photos of hands and backs | Slice 1 shows the six with ordinary faces before any new design; Faces button on every review card |
| "It thinks? It just put my photos in a template" | True on the phone: it chooses and places, it does not invent | Say it plainly now. What must feel clever is the choice of cover, the crop and the order, so that is what slice 5 is tested on |
| "Why does it say wedding?" | The phone cannot know what the photos are about | One tap, and "any" words when skipped |
| "I had fixed that photo" | Arranging again after edits | Holds; another design is a new draft |
| "Too slow" | Ten photos × face finder on a cheap phone | Read while they tap the chip; 3 s limit, then the safe guess |
| "Only 5 good ones out of 12" | Likely for a first batch | Fine if those 5 are as good as the six. Under 6 kept: stop and find out why before batch 2 |

**Cut because of this**
- The code composer and its 27 patterns in the studio.
- Scores for parts in taste memory.
- The study's pass marks for joins, dead space and lookalikes inside a design.
- A new scene model on the phone.
- A page of six results to choose from: that is a second Home, and it hides that we chose badly.
- Colour choice by code: designs keep their own colours; colour only helps rank.
- More than 10 slides, cut-out people, music, monthly trends: later.

**Still weak, honestly**
- The marks rest on 15 designs, and 9 of those were made to fail.
- Times on a cheap phone are guesses until slice 5.
- With 18 designs live, "my shop" with 4 photos may have only 2 choices. The phone half feels thin until batch 2 or 3.

## 8. Slices
One session each, under 110K tokens of work. Builders push to their own branch; nothing goes live without the owner.

| # | Slice | Done when |
|---|---|---|
| **1** | **Judge and the face test.** Letters up to 240 in `validate.ts` and the Six yards word box solved, so the kept six pass; `qa/design-engine/judge.mjs` with the table in section 2; 24 ordinary free photos with clear faces as a "faces" set in `show.mjs`; bad designs saved as test files; a page with the six in "sample" and "faces" | All six pass; all nine bad ones fail for the named reason, the join one with the faces set; face rules each shown failing once on a real face; under 60 s for one design. **The owner sees the page** |
| **2** | **The six in the app.** Merge the two sample sets, register the six, Home, search, Trending and drafts; `about` and photo limits for each design, in a list beside the designs | The six open, take 3, 8 and 20 photos, save and reopen in a draft; old carousels unchanged (`old.mjs`). Skip if the lead has this under way |
| **3** | **Studio kit.** Round and arch frames; `taste.md` with the first six lines; the idea table and designer and looker briefs as `docs/team/templates/`; the review page made from a folder of designs | Both frames right in strip, alone and Hindi; the page built from the six; marks copied out as a message |
| **4a** | Photos for batch 1 | About 100, each with licence and AI check written down, 8 of 12 designs with faces |
| **4b–e** | Four designer sessions, 3 ideas each: 1, 4, 11 · 2, 5, 10 · 3, 7, 12 · 6, 8, 9 | Judge passes, three rounds at most, what was dropped is said |
| **4f** | Looker, then one fix session, then the page | The owner marks 12; verdicts in taste.md |
| **5** | **Reader and placing, no screens.** `design/read.ts`, `design/arrange.ts`, in a worker; test page with 10 real-life photo sets (1, 3, 8, 20, dark, group, all wide, all upright, screenshots, same moment) | No cut face, face on a join or word on a face in any set; same photos = same answer; 60 designs under 1 s with the processor slowed 6×; times on a real cheap phone written down |
| **6** | **In the app.** Start with your photos, chips, Arrange again, Another design, tray, holds in drafts, English and Hindi | A held photo or word never moves in any path, tested by script; works in flight mode in the Android app; UI checks in qa.md; owner OK on screens |
| **7** | **Owner's phone pass and going live.** Fix what the phone shows; kept designs from batch 1 go live | The owner makes a post from their own photos in under a minute and would post it |

Order: 1 first. Then 2 and 3 side by side. Then 4 beside 5. Then 6, then 7.
Slices 5 and 6 can start with only the six designs. If slice 1's face page looks bad, stop: fix the crop and the brief rules before batch 1.
**Smallest first step the owner can see:** slice 1's page: their six kept designs, filled with ordinary photos of faces.

## 9. Questions for the owner
1. **May the app ask one thing, "What is it?" (Trip, Family, Wedding, My shop…)?** Recommend yes: one tap, can be skipped. Without it the words will sometimes be wrong.
2. **Should most new designs show clear faces, even if they look less like the six?** Recommend yes: people's photos are faces.
3. **If fewer than 6 of the first 12 are kept, do we stop and rethink rather than make more?** Recommend yes.
