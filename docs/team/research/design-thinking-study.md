# Design thinking: study for the carousel engine (Part B of features/design-thinking.md, 2026-12-24)
Spec: `../features/design-thinking-spec.md`. Pictures: `design-thinking/` (each: English, Hindi, plain phone photos).

## In short
1. One background to the last slide is the biggest gain, and it works. But only a scenery photo can do it; people photos cannot (test below).
2. The best link between slides is a **thing with a job**: a line that holds the photos, a bill that adds up. A line that is only decoration gives no reason to swipe.
3. Today a part reaches one slide away at most, so nothing can belong to the whole post. The format needs a **post layer**: a ground and a thread in strip coordinates.
4. The object must give the design its **shape and rule**, not lie on it as a sticker.

## Proofs: what I drew and what I see
Drawn with `show.mjs`. 1 and 2 used a throwaway copy of the engine with a rough ground and thread added; no app code changed. 3 needs nothing new.

| Proof | Works | Weak |
|---|---|---|
| **running-shore**: one sunset behind 5 slides, prints on it | The strongest of the three. Slides feel like one place; trunks and hills cross every join; the end slide can stay nearly empty | Title is too pale on the bright sky; the small caption cannot be read; a blue and a black-and-white print fight the orange. In the plain set the **ground was not dulled**, so that row is kinder than real life |
| **washing-line**: photos pegged on one cord | The cord explains the swipe. Plain photos and Hindi both hold. Pegs and prints were placed from the curve by formula, by hand it looks wrong | The cord makes sharp points where nothing holds it: it needs poles or smooth joins. All photos hang at one height, so the middle is flat. The Hindi title and one English caption touch the floor band; the end words lie on it. Print turn should follow the cord |
| **long-bill**: one torn paper bill, prices, total | Clear story and a real end ("Forgot the onions."). Torn ends only at the first and last slide. Hindi fits | Stiffest: photos in a row at one height, close to the "boxed photo" the owner rejected. The orange ground is a loud solid colour band, also rejected. Bottom third of the end slide is empty. Mono Hindi looks thin beside the bold English |

**Ground test** (`ground-from-phone-photos.jpg`): 5 slides are 4 times as wide as tall. An upright 3:4 phone photo keeps only 19% of its height, a 4:3 photo 33%, a 16:9 photo 44%.
Saved at 5 × 1080 px, a photo 3000 to 4000 px wide is stretched 1.4 to 1.8 times. The people photo became a pair of jeans across two slides. Blurred, it turns into dark blobs.
So: a running photo only from a photo with no people, wider than tall, at least 2700 px wide (stretch 2 at most). Otherwise the ground is drawn (wall, cloth, sky, paper), never the person's photo.

## B1 Inspiration
Looked up: matchbox labels ([V&A record](https://api.vam.ac.uk/v2/object/O1259553), [Google Arts & Culture](https://artsandculture.google.com/story/yQUxmdhlde8AJw), [UX Collective](https://uxdesign.cc/the-humble-yet-exquisite-indian-matchbox-87fdcca1030a)), photo-book order ([Luminous Landscape](https://luminous-landscape.com/sequencing-part-i/), [Mixtiles](https://mixtiles.com/blog/photo-books/photo-book-design-tips)), seamless carousels ([Blend](https://www.blendnow.com/blog/hwo-to-create-seamless-instagram-carousel), [Krumzi](https://www.krumzi.com/blog/seamless-instagram-carousel)). I read search summaries, not the full pages. Rows marked * are general design knowledge with no source looked up.

| Source | Principle | Why it works | As a carousel |
|---|---|---|---|
| Photo books | One full page slows, a page of many speeds up | The eye needs a change of tempo | Never two slides of equal weight in a row |
| Photo books | Do not spend the best pictures first | A post that peaks early is left early | Second-best photo on the cover, best on slide 4 or 5 |
| Seamless carousels | Place everything on the wide canvas first, cut later | Joins become part of the picture | Design in strip coordinates; each slide must still read alone |
| Matchbox labels | One small rectangle, one picture, words in more than one script | Read at arm's length in a second | Cover with one object; Hindi and English as equals |
| Magazines* | One strict column, then one break from it | The break is seen only because of the rule | Same left edge everywhere, one photo breaks it |
| Film titles* | Few words, much time, one place | Quiet reads as confidence | A sentence split over slides at one height |
| Posters* | One thing far bigger than the rest | A clear first look | Biggest letter at least 5 times the smallest |
| Packaging* | A band runs round the box | It makes you turn it | A band of words or price runs over all joins |
| Cinema posters* | Big heads, small world | Size is importance, not distance | One close-up beside one tiny wide view |
| Truck art* | A frame inside a frame, mirrored | Order makes richness calm | Ornament only at the edge, never behind a photo |
| Textile borders* | Plain field, rich border, richer end | The end is the reward | Border runs along all slides and opens into the pallu at the end |
| Wedding cards* | Opened in steps | Each fold hides the next | Each slide's edge shows part of the next |

## B2 Layout ideas
N = new: today's format cannot do it. U = possible but not used. The rest are variations.
1. N **One place**: scenery photo runs from first to last slide, prints live on it. *Drawn.*
2. N **Cord**: a hanging line holds every photo. *Drawn.*
3. N **Road**: a drawn road crosses all slides, photos stand at its bends, it ends at a door.
4. N **Day sky**: the ground changes slowly from dawn to night; photos sit where their hour is.
5. N **Ribbon through frames**: it passes behind one photo and in front of the next.
6. N **Window row**: one view behind, seen through windows cut in a wall; the wall is the design.
7. N **Border to pallu**: a woven border along the foot opens to fill the end slide.
8. N **Rising line**: water, dough or a pencil mark climbs from slide to slide.
9. N **One long shadow**: window light falls slanted over all slides and prints.
10. N **Folded map**: fold lines on every join, one dotted path.
11. U **Long bill**: a torn paper crosses all joins, prices add up. *Drawn.*
12. U **Shelf**: one board at one height, photos stand on it at different heights.
13. U **Cut by the join**: each slide ends in half a photo; the other half starts the next.
14. U **Table from above**: one table, plates of different size, elbows of photos at the edges.
15. U **Ticket**: stub on the cover, holes on each join, torn stub at the end.
16. U **Same spot**: the photo never moves, only grows, slide by slide.
17. U **One word, one slide**: a sentence at one baseline, a photo in place of one word.
18. U **Almost empty**: three slides of one small photo, then one full page.
19. **Contact sheet, one marked**: 12 small photos, the marked one fills the next slide.
20. **Two rows**: top row now, bottom row then, sliding out of step.
21. **Drawer**: overlapping prints, each slide digs one layer deeper.
22. **Column break**: words in one narrow column through all slides, photos break it once.

**Pace** (5 to 7 slides): loud cover → quiet → close → wide or many → the best photo, largest → end with room and few words. Largest photo area changes by at least 1.5 times between neighbours.

## B3 Everyday things
| Category | Object | The rule it gives |
|---|---|---|
| Tea | Tray and rings left by glasses | Rings mark where photos sit; one more glass each slide |
| Commute | Train window, long route map | One window band; stations are captions |
| School run | Ruled notebook, red margin | All words on the ruled lines, photos right of the margin |
| Kitchen | Steel shelf | Everything stands on one board |
| Market | The bill | Every photo has a price; the end is the total |
| Rain | Wet window | View runs behind; one wiped clear patch per slide |
| Gym | Weight plates | Number grows, photo grows with it |
| Desk | Pinboard and one thread | Thread runs pin to pin |
| Pets | Name tag, words only | Word design; no animal in samples |
| Friends | Group chat time stamps | Time runs down the left; gaps in time are gaps in space |
| Parents | Old album with corner mounts | Black page, four corners, a date in pen |
| Festival at home | Row of diyas on a ledge | One more is lit on each slide; the ground darkens |
| Moving house | Carton and tape | Flaps open on the cover, close at the end |
| First salary | Pay slip | Earned and spent columns; last line is a gift |
| Weekend | Washing line | Photos hang; the last is taken down |

## B4 Colour
Paper, ink, accent (contrast against paper; words need 4.5, big titles 3):

| Name | Paper | Ink | Accent | Ink | Accent | Photos |
|---|---|---|---|---|---|---|
| Morning kitchen | #E7E3D6 | #26352E | #A33A23 | 10.0 | 5.1 | warm daylight, steel, food |
| Rain | #C9D3D6 | #1D2B38 | #7E430F | 9.5 | 5.1 | grey, blue, wet roads |
| Market bill | #FBFAF4 | #1E2A4A | #B23A1E | 13.5 | 5.7 | busy, many colours: quiet paper |
| Marigold | #F2B01E | #4A1020 | #7A1236 | 7.9 | 5.6 | haldi, puja, wedding |
| Night drive | #14181F | #F1E6D0 | #F0A24B | 14.4 | 8.5 | dark photos, street light |
| Hills | #D5DDCB | #22382F | #8C3B1F | 9.0 | 5.4 | green, outdoors |
| Chai | #D9BFA0 | #3A1E14 | #7C2318 | 8.7 | 5.6 | brown, indoor lamp light |
| School | #BFD3E6 | #17305A | #A3271F | 8.5 | 4.8 | uniforms, sky |
| Rose wall | #E9C9C1 | #4B1730 | #8A1F3C | 9.3 | 5.8 | skin, hands, close-ups |
| Bottle green | #0F3D31 | #FBEFD2 | #F2C14E | 10.6 | 7.2 | elders, old prints, gold |

- **Picking**: take the median colour of the photos' edges, not faces. Paper takes its hue at low strength (at most 15% saturation), or the opposite if photos are already strong. Ink is the darkest photo hue made darker, never pure black. Accent comes from one small thing in one photo.
- Shares: paper and photos 85 to 90%, ink about 8%, accent at most 3%. Accent does one job (price, date or thread).
- Over 4 strong hues in the photos: near-white or near-black paper. Dull yellow phone photos: cool or dark paper; cream makes them dirtier.
- On a running photo, prints of another colour world go black and white, or all prints get one soft tint.
- **Never**: accent words on a photo; red on green or blue at like brightness; two bright papers in one post; pure white prints on pure white paper; cream, terracotta and serif as the default; saffron, white and green together outside a national day; a solid loud ground over 25% of a slide with no photo on it.

## B5 Type
The app has: Geist, Inter Tight (sans), Anton, Unbounded, Instrument Serif, Caveat, Space Mono; Hindi: Anek Devanagari, Tiro Devanagari Hindi (99 KB), Kalam (109 KB), Mukta. A design can use four faces only: sans, serif, hand, mono.

| Job | Face | Size (of 360) | Hindi partner |
|---|---|---|---|
| Cover, calm | serif 400 | 44 to 72, line 0.98 | Tiro |
| Cover, strong | sans 800 | 40 to 64, track −0.02 | Anek 700 |
| Small label | sans 600 | 11 to 13 | Anek 600, +1 size |
| Long line | sans 500 | 15 to 18, line 1.35, at most 32 letters | Anek 500, line 1.5 |
| Number, price | mono 700 or sans 800 | 24 to 96 | same digits in both |
| Quote | serif italic | 20 to 28 | Tiro upright, never slanted |
| One personal word | hand | 20 to 30, once a slide | Kalam |

- Steps: 11, 15, 20, 28, 40, 56, 80. At most 3 sizes and 2 faces in a post. Neighbouring steps never for two different jobs.
- Mono for real data only (price, time, place number). Mono Hindi has no true partner: draw it in Anek 600.
- **Worth adding** (OFL, Google Fonts; measured woff2, Hindi + Latin): **Rozha One** 73 + 18 KB, fat poster title with real Hindi, the only missing voice; **Yatra One** 72 + 16 KB, hand-painted sign, for market and festival; **Khand 600** 90 + 15 KB, narrow, for long Hindi titles. Martel 700 (46 + 19 KB) is too close to Tiro. Add Rozha One first; load only when a design uses it.

## B6 Minute details (yes or no)
1. Left edges of words and photos on a slide: 0 px apart, or at least 12 px.
2. Gaps in one group equal, within 1 px. Gap inside a group at most half the gap around it.
3. Side margins equal on all slides (22 to 26); nothing 1 to 11 px from an edge or a join: cross it or stay clear.
4. A single centred thing sits 2 to 4% above the true middle.
5. No last line of one short word; break by sense ("nobody checked / the time"); no line under 40% of the longest one.
6. All shadows fall one way (down, right 0 to 3 px) with one softness for one height.
7. Print border 4% of the short side, the same for every print in the post.
8. Turns between 1 and 4 degrees, no two neighbours alike; straight layouts have none. Tape is turned 3 to 12 degrees from its print.
9. Join drift 0 px for ground, thread, sheet and photo; also after slides are added or removed.
10. Eyes in the upper 45% of the photo; whole head in; 8 px from a join.
11. Caption 8 to 14 px from its photo and at least twice as far from the next.
12. A word lies wholly on one ground: never half on a band or fold.
13. Anything hung touches its line (0 to 2 px); anything standing touches its shelf (0 px).
14. Smallest letter 26 px saved; Hindi marks clear of all edges.
15. Every slide alone shows a photo or a word, and something that leaves by its right edge (not the end).
