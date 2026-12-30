# Template page (spec, D-133)

Owner, 30 Dec: "Whenever we click a template, let's open a template page where it will show other templates as well … more like this … The current click template would also give some details, like when you create a mockup for me, for every template you give some small description of what it is. So just add that touch on every template so that anyone using that would be able to understand what the template is all about."

Status: v1 by the lead, for the Plan DA. Nothing is built.

## 1. What it is, in one line
Tap a template on Home → a page with that template big, its name, a small plain description, how many photos it needs, one button to use it, and "More like this" under it.

**The person's three questions, in the order the page answers them:** What is this? (big picture you can swipe) · Is it for my photos? (description, photos, slides) · If not, what else? (More like this).

**Not in this feature:** likes, saves, share of a template, comments, prices, "used by" numbers, own photos inside "More like this" (B-055, later), Hindi (D-124), any change to a design, to Home's order or to the editor.

## 2. Where it opens
| Tap on | Opens |
|---|---|
| A card in Home's grid, Personal or Creator | Template page |
| A card in a Home row (Trending, New) | Template page |
| A card under "More like this" | Template page of that one |
| "Use this template" on the page | The editor, as a Home tap does today |
| A draft, "Start with your photos", "Another design" in the editor, a song's templates (hidden), a notification | No change: never the template page |

Why photo-first stays direct: there the person already sees their own photos in the design, so the page would add a step and say nothing new.

## 3. Layout (dark only, tokens from design-system.md)
Top to bottom, at 360x800 and 390x844. Gutter 16.

1. **Bar**, 56 px + safe-area top, sticky, opaque `--bg`. Left: back arrow, 44x44, its glyph on the gutter line. Middle: the name, 16/600, one line with "…", shown only when the big name has scrolled away (fade, `--fast`). A `--line` divider only once scrolled. Nothing on the right.
2. **Big picture**, `--sp-2` under the bar. Height `min(48svh, 420px)`; width follows the shape, never wider than the screen less two gutters. Radius `--radius`. Centred.
   - *Carousel:* one slide at rest, a finger moves to the next. No gap is drawn between slides, because photos crossing the join are the point. A strip of the next slide peeks at the right edge (about 24 px) so it is clear there is more; on the last slide the peek is on the left.
   - *One page:* the still page.
   - *Story:* 9:16, plays once and loops as on Home.
   - *Puzzle:* the profile picture as on Home's card.
3. **Where am I**, only for carousels: "2 / 8", 13/500 `--muted`, tabular numbers, centred, 8 px under the picture. No dots (up to 25 slides).
4. **Name**, h1, 26/32, weight 600, `--text`, Geist, up to two lines, `text-wrap: balance`. 16 px under the counter.
   Under it, 4 px: today's "best for" line, 14/20 `--muted`, one line.
5. **About**, 12 px under: the small description. 15/22, `--text` at 88 %, at most three lines at 360 px, never cut.
6. **Facts**, 12 px under: one wrapping line of quiet pills (28 px high, `--surface`, 13/500, `--muted`; not tappable, so no button look: no border, no pressed state). In this order, only what is true:
   `5–12 photos` · `3–10 slides` / `1 page` / `Story` / `3, 6 or 9 posts` · `No words` when the design has none.
7. **More like this**, 32 px under: the same section heading as Home (`.sechead`, 15/600), then Home's own two-column grid and Home's own card, 6 cards. Same badge, name, best line, same New and Trending marks.
8. After the six: a quiet text button "See all templates", 44 px high, goes back to Home where the person was.
9. **Button bar**, fixed at the bottom, opaque `--bg`, `--line` on top: one lime button "Use this template", full width less gutters, 52 px, radius as `.primary`. Bottom padding: safe area + 16. The page's own bottom padding is the bar's height + 24, so nothing hides under it.

Target: at 360x800 the picture, name, best line and the first two lines of About are visible with the button, without scrolling; "More like this" is found by the first small scroll. Tablet / wide: content column max 560 px, centred; grid as on Home.

## 4. Behaviour
- **Opening.** Feedback on touch-down as today's card. The page is on screen within one frame of work after the tap: the picture shown first is the one the card has already drawn (copied), then it is drawn sharp in place, with no blink and no jump. The card's picture grows into the big picture (`--med`, `--ease-out`) while the rest fades in 8 px up; if the phone can't keep that smooth, a plain fade of `--fast`. Reduced motion: no movement.
- **Swiping the picture** never fights the page: sideways moves slides, up/down scrolls the page, decided by the first 8 px. It snaps to a slide. No auto-movement once touched. Before the first touch it may drift to slide 2 and back once, as a hint, after 900 ms; not with reduced motion.
- **Use this template** → exactly today's opening (loader, resume of an unfinished post, sample photos). While the editor opens a second tap does nothing. The cover that comes forward is the big picture, at the slide shown; the editor opens at slide 1.
- **An unfinished post of this template exists:** the button keeps its label and today's resume happens. *DA: should the button say "Continue your post" instead?*
- **Back** (arrow, Android, browser) undoes one step: editor → template page → the template before → Home, each at the scroll it was left at. Leaving the editor with something to keep behaves as today (same sheet, same message) and lands on the template page.
- **After Save or share** in the editor nothing changes.
- **Home** under it stays where it was: same tab side, same scroll, same open rows. The card is marked as seen when its page opens (the New mark goes), as a tap does today.
- **Settings, notifications and update messages** work over the page as over Home. A tapped notification leaves the page properly (no leftover steps to go back through).
- **Refresh** in a browser on the page: Home, with no leftover steps.

## 5. More like this: which six
Code picks, no hand lists, the same answer each time.
Score of another template offered on the same side: +4 same main theme, +2 shares a theme, +2 same kind (carousel, page, story, puzzle), +1 its photo range overlaps by half or more, +1 same look family (dark/light/colour). Ties: Home's order. At least two of the six are of another theme when enough exist, so the page is not six weddings. Never itself, never a retired or hidden one. Tapping through never empties: every template has six.
Themes: trip, food, wedding, friends, family, any, shop, birthday, festive, year. They live beside the descriptions (section 7) for all 53, because only the `d-` designs carry `design.about`.

## 6. States
- **Pictures still loading:** the card's small picture, then sharp. Never a grey box if the card had a picture; else Home's shimmer in the same shape.
- **Offline:** the page opens, what has loaded shows; the shimmer stays for the rest; "Use this template" works as today.
- **Unknown or retired id** in the history: go to Home, no error.
- **Long names** wrap to two lines; the bar's copy is cut with "…". Font size at 130 % must not cut anything or put the button over text.
- **Landscape / short screens** (< 600 px high): the picture shrinks to 40svh, the button bar stays.

## 7. The words, all 53
Rules: what it looks like, then what it is good for. One or two short sentences, at most 150 characters. Plain words a shop owner or a student says. Only what is true of the design at every photo count it is offered at. No "stunning", "perfect", "elevate"; no exclamation marks. One file, `src/ui/templateAbout.ts`: `ABOUT: Record<id, { text, themes, look }>`; the build fails if an offered template has none or if one is over 150.

| id | themes | text |
|---|---|---|
| d-till-the-lights | trip | The background goes from morning sky to sunset to night as you swipe. Good for one long day out. |
| d-what-we-ate | food | Food photos in a tight grid with thin white lines, and no words. Good for a whole trip of meals. |
| d-the-night-before | wedding | Photos in tall arches on deep green, some running into the next slide. Made for a mehndi or sangeet night. |
| d-roll-3 | trip, friends | Looks like a strip of camera film on black, with a small orange label. Good for trips and everyday photos. |
| d-everyone-stayed | friends | Tilted prints with white edges on warm brown, like photos left on a table. Good for a night with friends. |
| d-in-the-car | trip, friends | Big photos on pale blue with one tiny chat between two people. Good for a road trip. |
| d-still-up | friends | Photos in round and oval windows on black, ending with one full photo. Good for a night that went late. |
| d-nothing-planned | friends, any | Small photos with lots of empty white space, ending in one large photo. Good for slow, quiet days. |
| d-closer | any | The first photo is tiny and each one after it is bigger, until the last fills the slide. No words. |
| d-out-all-day | trip | One wide view runs behind every slide, with your photos on top. Good for the beach, hills or a day out. |
| d-just-one-photo-b | friends | Photos in yellow frames with small jokes like "someone blinked". For when you couldn't pick just one. |
| d-dabba | shop, food | Round dishes seen from above, a menu for each day, and the price at the end. For home cooks and tiffins. |
| d-new-keys-b | family | A house plan where each photo sits in a room with its name. For a new home. |
| d-two-cities-d | family, trip | One place on the top half, another on the bottom, and both meet at the end. For people who live apart. |
| d-window-seat-c | trip | Every photo sits in a train window with one small word under it. For train and bus journeys. |
| d-one-long-sentence-c | family | One sentence that carries on from slide to slide, over big photos. For a story you tell slowly. |
| d-hold-my-hand-b | family, any | Black and white photos that grow slide by slide, and the last one is in full colour. |
| d-since-1987-b | shop, family | A gold line runs around every slide on dark green, with the year you started. For a family shop or a craft. |
| d-didi-ki-shaadi | wedding, family | Taped prints on bright colours, with a page for each ceremony. For a whole wedding in one post. |
| d-sea-line-b | trip | All photos stand on one line that runs through every slide, with small times and captions. |
| d-december-kept-b | year, any | A month in prints, with big numbers for each week. For many photos from one month. |
| d-her-hands-b | family | Few photos and a few soft words on peach. For your mother, your grandmother, or anyone you miss. |
| d-two-days-udaipur-b | trip | Taped prints and handwritten notes on dark green, one part for each day. For a short trip. |
| d-six-yards | shop | Clean white pages with colour blocks and page numbers, like a lookbook. For clothes, sarees and cloth. |
| w5-album | any, family | Album pages with taped prints and handwritten notes on grey paper. Holds a lot of photos. |
| w5-torn | any, friends | Big photos with torn paper edges. Good for a mix of days, people and places. |
| w5-ribbon | family, friends | Instant prints tied together by one red ribbon that runs through every slide. |
| w5-magazine | any | Your photos as a magazine, with headlines and page numbers. Good for a birthday, a trip or a month. |
| w5-gutter | any, trip | A clean photo grid with white lines that carry on from slide to slide. Very few words. |
| w5-over | any, trip | Small prints laid on top of big full photos. Good when you have both views and close-ups. |
| w5-contact | any, friends | Rows of small film photos on black, with your favourite one marked. |
| w5-white-room | any | Your photos framed on a pale wall with small labels, like a gallery. |
| w5-long-view | trip | Wide photos from edge to edge with thin white lines. Good for hills, sea and roads. |
| w5-inset | any, friends | Bright prints on top of darker photos, with a print crossing every slide. |
| w3-wrapped12 | year | One photo for each month and a page with all twelve at the end. For the year you had. |
| w3-threelights | festive | Three pages in saffron, white and green, one photo on each. For Republic Day. |
| w1-birthday | birthday | A big age, a photo in an arch, a few prints, and a last page asking for wishes. |
| w1-scrapbook | trip, any | One page with three taped prints and a tag for the place and date. |
| w1-festive | festive | A photo in a golden arch, with the festival, the date and your wish. |
| dump | any, friends | A story with taped instant prints that drop onto paper one by one. |
| booth | friends | A story with four photos in a photo-booth strip, on pink with hearts. |
| ticket | trip | A story that looks like a boarding pass, with your route, date and seat. |
| bestie | friends | A story with two torn photos and small labels. For you and your best friend. |
| cover | any | A story that looks like a magazine cover, with one photo and one big word. |
| birthday | birthday | A story with one photo in an oval over a big age. |
| split | any, family | A story with two photos, one above the other, and the year on each. |
| puzzle | any | One photo cut into 3, 6 or 9 posts that make one big picture on your profile. |
| d-sold-by-noon | shop | Photos of your day at work with the time beside each, then the price and how to order. |
| w0-tips | shop | One tip on each slide with a big number, and a last slide that says to save it. |
| w1-beforeafter | shop | Two photos side by side, marked before and after, and how to order. |
| catalogue | shop | Four slides: the product, a closer look, the price, and how to order. |
| drop | shop | A story for something new: the product, a price in a burst, and an order button. |
| dayinlife | shop | A story of your day as a timeline, with a time and a small photo for each part. |

Every line must be checked against the real drawing by a person who opened the design, not against this table (the lead wrote it from a contact sheet).

## 8. How it is built
- `src/ui/TemplatePage.tsx`, `src/ui/template-page.css`, `src/ui/templateAbout.ts`, `src/ui/moreLike.ts`. `Card`, `watchCard` and `observeSeen` move out of `Home.tsx` to `src/ui/TemplateCard.tsx` unchanged, used by both.
- **State:** `App` holds `page: { id, depth } | null`; a history entry `{ tpl: id, n: depth }` per page. An editor entry opened from a page also carries `n`, so a refresh steps back `n + 1` at once (App.tsx line 51). Scroll of each page is kept by depth.
- **Home while the page shows:** stays mounted but hidden as it is for the Music tab (nothing drawn, nothing moving), so Back is instant. It is unmounted while the editor is open, as today.
- **`view-transition-name` and `data-tid`:** at most one element on screen may have each. The big picture owns `card-<id>` on the page; hidden Home has none.
- **`arrive()`** finds the picture inside the tapped button; the "Use" button has none, so it takes the picture from an explicit element passed in.
- **Pictures:** the big one uses LiveCanvas in the strip view it already has for the editor, with `touch-action: pan-y`; if up/down scroll cannot be made to feel native, a native sideways scroller with one canvas per slide, only the shown slide and its neighbours kept in memory. Sample photos at the size needed, large ones let go when the page and the editor are both closed.
- **Must be updated with it:** `onPop`, `requestLeave`, `leaveForTap`, `swapDraft`, `guardOverlays(atHome)`, `keepScroll`, `useSoftAsk`'s condition, tab bar hidden, `setScreen` (measure).
- **Switch:** `templatePage()` in `shellFlags.ts`, on; `localStorage['postique.dev.page'] = '0'` gives today's direct opening. It is the way back if something is wrong, and what keeps old checks running.

## 9. Old checks
About 148 check scripts and `android/ci/touch.sh` tap a card and expect the editor. They test the editor, not the way in. Proposal: they run with the page off through a build/serve variable (`VITE_TPL_PAGE=0`) that `touch-check.yml` and the local check servers set and `pages.yml` / `android.yml` never set; so no old script is edited. `touch.sh` and `notify.sh` run the real app, so they tap through the page. New checks cover the real way in. *DA: attack this; a wrong choice here hides bugs.*

## 10. Acceptance
`qa/template-page.mjs`, real touch, 360 and 412, on a built site:
- A1 every offered template on both sides: tap → page with its name, its About (not empty, not cut), right facts, six others, no page error.
- A2 "Use" opens the right editor; Back → page at the same scroll; Back → Home at the same scroll and side.
- A3 page → related → related → Back three times → Home; a fourth Back leaves the app (Android: goes to background).
- A4 swipe through all slides of a 4-, 10- and 25-photo carousel; up/down on the picture scrolls the page; a slanted swipe does one thing only.
- A5 editor with changes → leave → draft kept once, page shown, Home shows it; opening the template again resumes it.
- A6 refresh on page, on a third page, in an editor over a page: Home, one Back leaves.
- A7 a notification tap (draft, new, home) on the page and over the editor over the page.
- A8 double and fast taps on card, Use, Back: one page, one editor.
- A9 nothing hidden, cut or under the button at 360x640, 360x800, 390x844, 412x915, 768x1024 and at 130 % text; taps at least 44 px.
- A10 speed on a 4x slowed processor: tap → page visible ≤ 200 ms; no frame over 100 ms while it opens; ten pages opened in a row do not grow memory by more than one page's worth.
- A11 old suites unchanged in number and result; with the page on, `drafts-back`, `swp-again` and `first-photo pick` pass through the real way in.
- A12 words: ≤ 150 characters, one for each offered template, none for ids that no longer exist.

## 11. Jobs
1. **B1, the way in** (App, history, flag, arrive, card moved out, old checks): a plain page with name, words and button that works in every Back case.
2. **B2, the page** (layout, big picture, more like this, words file, states, motion). Starts at once beside B1 against the props agreed here: `TemplatePage({ id, side, s, lang, scroll, onUse(el), onOpen(id), onBack, onAll })`.
3. **Review DA**, then pictures and a short recording for the owner, then main.
