# Template page (spec v2, D-133): live since 30 Dec 2026

Owner, 30 Dec: tapping a template opens a page of its own: the template big, a small plain description, "more like this" under it.
Order of the page: What is this? · Is it for my photos? · If not, what else?
**Not in it:** likes, saves, sharing, numbers of users, own photos in the list, Hindi, any change to designs, prices, Home's order or the editor.

## 1. Where it opens
Every template card (Home's grid on both sides, "More like this") opens the page. "Use this template" opens the editor. Drafts, "Start with your photos", "Another design", song templates and notifications never open it.

## 2. Layout (tokens from design-system.md, gutter 16)
1. **Bar** 56 px + safe area, sticky, opaque `--bg`. Back arrow 44x44, glyph on the gutter. The name, 16/600, one line with "…", fades in (`--fast`) once the big name is gone; `--line` divider once scrolled.
2. **Picture**, 8 px under. Height H = max(200px, min(48svh, 420px, 100svh - 376px - the safe areas)), so the name and the button always show; radius 16.
   - *Carousel with 2+ slides:* sideways scroller, first slide on the left gutter, no gap between slides, the next one peeks at the right (about 37 px at 360). Slide width in whole device pixels, so no line shows at a join.
   - *One slide or page:* centred, still. *Story:* centred 9:16, plays as on Home. *Puzzle:* Home's card picture.
3. **Counter** "2 / 8", 13/500 `--muted`, tabular numbers, centred, 8 px under. Carousels with 2+ slides only. No dots.
4. **Name** h1 26/32, 600, up to 2 lines, balanced; 16 px under. 4 px under it the card's "best for" line, 14/20 `--muted`.
5. **About** 12 px under, 15/22, `--text` at 88 %, never cut.
6. **Facts** 12 px under: quiet pills, min-height 28, `--surface`, 13/500 `--muted`, no border or pressed state. The strings of `cardLine()` split at " · " (photos, then slides / Story / posts), plus "No words" when `fields.length === 0`.
7. **More like this** 32 px under: Home's `.sechead`, `.grid` and card, 6 cards, dealt from left to right so the best matches come first (2 columns, 3 or 4 on wide screens).
8. "See all templates": quiet text button, 44 px, goes to Home where the person was.
9. **Button bar** fixed at the bottom, opaque, `--line` on top: lime "Use this template", 52 px, full width less gutters; safe area + 16 under it. Page bottom padding = bar + 24.

360x800 adds up to about 664 px down to the facts, 720 is free: everything to the facts shows without scrolling. Tablet: column max 560, centred. All line heights without units and boxes with min-height, so 130 % text grows and is never cut.

## 3. Decisions
- **D1 Picture = native sideways scroller**, not LiveCanvas's strip. `overflow-x: auto`, `scroll-snap-type: x mandatory`, one canvas per slide drawn once with `renderSlide` (engine/design/slide.ts). Why: the browser itself settles sideways against up/down, it stays smooth while the app draws, and the editor's gesture code is not touched. No custom `overscroll-behavior` or `touch-action`.
- **D2 Memory:** only the shown slide and one on each side have pixels, at most 2x density; the others are empty boxes of the right size. `thumb` photos first; `full` ones for the shown slide and the next, let go (`releaseSamples`) when the page closes.
- **D3 No hint movement.** The peek and the counter say there is more.
- **D4 The button always says "Use this template".** Today only an unfinished post *without* the person's photos is resumed; that stays. "Continue your post" would be wrong for posts with photos, which are in Drafts.
- **D5 The extra step must cost no time:** the page calls App's `preload` for this template 300 ms after it opens, so the editor is ready sooner than today.
- **D6 Opening movement** is our own (transform and opacity only), no View Transition: the page appears at once, the picture starts as a copy of the card's pixels at the card's place and grows into place (`--med`, `--ease-out`), the rest fades in 8 px up. The sharp first slide fades over the copy (120 ms). Back: a 120 ms fade. Reduced motion: fade only.
- **D7 Page → editor:** `arrive()` gets an optional picture element: the canvas of the shown slide, with `data-off` when it is not slide 1 (arrive then fades to slide 1 as today). Picture off the screen: no glide, the cover fades in at its end place. The page must not use the classes `preview-canvas`, `v2-prev`, `v2-dock`.
- **D8 Taps in the first 350 ms after a page appears are ignored**, else a double tap on a low Home card lands on the lime button.
- **D9 Home** stays mounted and `hidden` under the page. After the editor it is *not* mounted again under the page (that keeps a slow phone busy); it mounts when Back reaches it, as today.

## 4. History: exact rules (App.tsx)
`pages: string[]`, the ids from the first page to the top one (state + ref). **Every** entry carries the path: `stateOf(o)` adds `tpls: [...pages]` when it is not empty. Entries: Home `null` · page `{tpls:[a]}` · page on it `{tpls:[a,b]}` · editor `{editor:a, tpls:[a]}`. Nothing else is needed to know where we are.

| Where | Event | Do |
|---|---|---|
| Home / page | card tap | `openPage(id, depth)`: only when `depth === pages.length` and nothing is opening or in the editor. Keep the scroll, push, set `pages`, `markSeen([id])` |
| Page | Use | `openNew(newDraft(t), true, el)` as today; it pushes the editor entry |
| Page | arrow, Android Back | `requestLeave`: before the song check, `pages.length` → `stepBack()`; return true |
| Page | browser Back / Forward | `onPop` with no draft: after the editor/settings/guard line, `pages = e.state?.tpls ?? []`; restore the scroll |
| Page | id no longer offered | `history.go(-tpls.length)` |
| Page | See all | `history.go(-pages.length)` |
| Opening editor | Back | unchanged: the open is dropped, the page is still there |
| Editor over page | Back, arrow | unchanged (`leave`, `leaveFlow`, `drop`): `pages` is not touched, so the page shows |
| Editor over page | Back with a sheet open, or while saving | unchanged; the entry pushed again goes through `stateOf`, so it keeps `tpls` |
| Any | refresh | line 51: `k = (tpls?.length ?? 0) + (editor or settings or guard ? 1 : 0)`; `k > 0` → `history.go(-k)`. `pages` always starts empty |
| Page | notification | `leaveForTap`: after the editor part, if `pages.length`: `popSettled()`, `history.go(-pages.length)`, wait; then as today |
| Editor over page | draft notification | `swapDraft` as today; Back then shows the page the person came from |

- `stepBack()`: one `history.back()`, and nothing more until its popstate (or 600 ms). A double tap on the arrow would otherwise leave the site.
- `keepScroll`: with a page open it writes that page's own scroll (`pageScroll[depth-1]`), **never** `scrolls.templates`, or Home's place is lost. The layout effect also depends on `pages` and picks the page's scroll or Home's. Check what `history.scrollRestoration` is; the app's value must win.
- `guardOverlays`: `atHome` stays as it is; its entry gets `tpls` from `stateOf`.
- `useSoftAsk` gets `&& !pages.length`; `setScreen` says 'other' on a page; the tab bar is hidden.
- At most one element on screen has `card-<id>` as `view-transition-name`; the big picture has none.
- **Switch:** `templatePage()` in shellFlags.ts, on. `localStorage['postique.dev.page'] = '0'` gives today's direct opening.

## 5. More like this: the rule
Among the templates of the side the person is on (a page opened from Home keeps that side):
- themes: same main theme +6; my main theme is its second +4; my second theme is its main +4; else its main is NEAR mine +2
- same form +2 · both slide posts, or both single pages/stories +2 · same look +1. Ties: Home's order.
- Take the best six. On Personal at most 4 with the same main theme, filled up without that limit if fewer than six. On Creator no such limit.

NEAR: wedding→family, festive · love→family, friends · home→family, love · birthday→friends, me · food→shop · festive→wedding, family, birthday · me→friends, birthday · quiet→trip, family · year→friends, trip · shop→food, wedding, family · trip→friends, quiet · friends→trip, love, birthday · family→love, wedding.
Run over the real list: always six, every template is suggested somewhere.

## 6. States
Photos loading: the card's copy, then sharp; no copy → Home's shimmer in the same shape. Offline: page and words show, "Use" works as today.

## 7. The words, all 53
Checked against rendered slides. `src/ui/templateAbout.ts`: `ABOUT: Record<id, { text, themes, look, form }>`. The build fails when an offered template has none, a text is over 150 characters, or an id is not offered. Endings (last photo, price, year) are not promised, because short posts may not have them.

| id | themes | look, form | text |
|---|---|---|---|
| d-till-the-lights | trip, friends | light full | The background changes slowly as you swipe, like the sky from morning to evening. Good for one long day out. |
| d-what-we-ate | food, trip | light grid | Food photos in a tight grid with thin white lines. Good for a whole trip of meals. |
| d-the-night-before | wedding, family | colour shape | Tall photos on deep green, some in arches, some running into the next slide. Made for a mehndi or sangeet night. |
| d-roll-3 | trip, friends | dark film | Photos on black with small orange lettering, like a roll of film. Good for trips and everyday photos. |
| d-everyone-stayed | friends, birthday | dark prints | Tilted prints with white edges on warm brown, like photos left on a table. Good for a night with friends. |
| d-in-the-car | trip, friends | light full | Big photos on pale blue, with tiny lines of talk between two people. Good for a road trip. |
| d-still-up | friends, trip | dark shape | Photos in big and small circles on black. Good for a night that went late. |
| d-nothing-planned | quiet, any | light small | Small photos with lots of empty white space. Good for slow, quiet days. |
| d-closer | friends, love | dark small | Starts with a tiny photo on dark red and moves to bigger ones as you swipe. Good for a day with your people. |
| d-out-all-day | trip, friends | light full | One wide view runs behind the slides, with your photos on top. Good for the beach, hills or a day out. |
| d-just-one-photo-b | friends, family | dark prints | Photos in yellow frames with small jokes like "or this one". For when you couldn't pick just one. |
| d-dabba | food, shop | light shape | Round dishes seen from above, with the day and the menu beside them. For home cooks and tiffins. |
| d-new-keys-b | home, family | light grid | Photos set into a pale blue house plan, with the name of each room. For a new home. |
| d-two-cities-d | love, family | colour full | Two places, one above the other, in pale and dark blue. For people who live apart. |
| d-window-seat-c | trip, quiet | dark shape | Every photo sits in a train window on black, with a small word under it. For train and bus journeys. |
| d-one-long-sentence-c | home, love | light full | A few big words on soft yellow that carry on from slide to slide. For moving in, or a story you tell slowly. |
| d-hold-my-hand-b | family, love | light small | Black and white photos that get bigger slide by slide, with small typed words. For a child growing up. |
| d-since-1987-b | shop, family | colour full | A thin gold line runs around the slides on dark green, with gold lettering. For a family shop or a craft. |
| d-didi-ki-shaadi | wedding, family | colour prints | Prints on yellow, pink and maroon, with the names of the ceremonies. For a whole wedding in one post. |
| d-sea-line-b | trip, quiet | dark small | Photos stand on one line that runs through every slide, with small times and captions. For a day by the sea. |
| d-december-kept-b | year, friends | colour prints | A month in prints, with big numbers for the weeks. For many photos from one month. |
| d-her-hands-b | family, love | light small | A few photos and a few soft words on peach. For your mother, your grandmother, or anyone you miss. |
| d-two-days-udaipur-b | trip, friends | dark prints | Taped prints and handwritten notes on dark green. For a short trip. |
| d-six-yards | shop, wedding | light full | Clean white pages with colour blocks and page numbers, like a lookbook. For clothes, sarees and cloth. |
| w5-album | year, trip | light prints | Taped prints and handwritten notes on light squared paper, like an album. Holds a lot of photos. |
| w5-torn | trip, friends | light prints | Photos with torn paper edges, big and small. Good for a mix of days, people and places. |
| w5-ribbon | friends, year | light prints | Instant prints along one red ribbon that runs from slide to slide. Good for many small moments. |
| w5-magazine | quiet, year | light grid | Your photos as white magazine pages, with short headlines and page numbers. Good for a trip or a month. |
| w5-gutter | year, trip | light grid | A clean photo grid with white lines that carry on from slide to slide. Very few words. |
| w5-over | friends, trip | dark prints | Small prints laid on top of big full photos. Good when you have both views and close-ups. |
| w5-over-b | friends, trip | dark prints | Small prints laid on top of big full photos. Good when you have both views and close-ups. |
| w5-contact | friends, trip | dark film | Big and small photos on black, like a sheet of film, with a favourite marked. |
| w5-white-room | quiet, family | light small | Your photos framed on a pale wall with small labels, like a gallery. |
| w5-long-view | trip, quiet | dark grid | Big photos from edge to edge with thin white lines and very few words. Good for hills, sea and roads. |
| w5-long-view-b | trip, quiet | dark grid | Big photos from edge to edge with thin white lines and very few words. Good for hills, sea and roads. |
| w5-inset | trip, friends | dark prints | Bright prints on top of dark photos, some crossing into the next slide. |
| w5-inset-b | trip, friends | dark prints | Bright prints on top of dark photos, some crossing into the next slide. |
| w3-wrapped12 | year, any | light grid | A photo for each month, and a page with all twelve at the end. For the year you had. |
| w3-threelights | festive, family | light full | A cover, then a page each in saffron, white and green with one photo. The big words are in Hindi. For Republic Day. |
| w1-birthday | birthday, friends | colour prints | A big age, a photo in an arch, a few prints, and a last page asking for wishes. |
| w1-scrapbook | trip, friends | light prints | One page with three prints, some handwriting, and a tag for the place and date. |
| w1-festive | festive, family | dark shape | A photo in a golden arch, with the festival, the date and your wish. |
| dump | friends, trip | light prints | A story with taped instant prints on paper and handwritten notes. For a week or a trip. |
| booth | friends, love | colour film | A story with four photos in a photo-booth strip, on pink with hearts. |
| ticket | trip, any | dark words | A story that looks like a boarding pass, with your route, date and seat. |
| bestie | love, friends | colour prints | A story with two torn photos and small labels on pink. For you and your best friend or partner. |
| cover | me, any | dark full | A story that looks like a magazine cover, with one photo and one big word. |
| birthday | birthday, me | colour shape | A story with one photo in an oval over a big age, on purple. |
| split | love, family | light full | A story with two photos, one above the other, marked then and now. |
| puzzle | me, friends | colour full | One photo cut into 3, 6 or 9 posts that make one big picture on your profile. |
| d-sold-by-noon | shop, any | dark full | Photos of your work on dark blue with small times, like a diary. For showing how your things are made. |
| w0-tips | shop, any | colour words | One tip on each slide, on a yellow note with a big number. For advice people will want to save. |
| w1-beforeafter | shop, any | dark full | Two photos side by side, marked before and after, and how to order. |
| catalogue | shop, any | colour full | Four slides: the product, a closer look, the price, and how to order. |
| drop | shop, any | colour full | A story for something new: the product, its price in a burst, and how to order. |
| dayinlife | shop, me | light words | A story of your day as a timeline, with a time and a small photo for each part. |

## 8. Old checks
All old scripts tap `.card` and expect the editor. They keep running, unedited, on the **dev server** started with `VITE_TPL_PAGE=0`; `templatePage()` reads it only as `import.meta.env.DEV && …`, so a built site can never have the page off. Scripts that run on a built site set the localStorage switch. With the page off a card calls the same `openNew` as "Use".
So that nothing hides: the build check fails if `VITE_TPL_PAGE` is in `dist`; `touch-check.yml` gets one job with the page **on** (`qa/template-page.mjs`, 360 and 412); `drafts-back`, `swp-again` and `first-photo pick` run both ways; `android/ci/touch.sh` and `notify.sh` tap through the page.

## 9. Jobs: two builders side by side
**B1, the way in.** Owns `src/App.tsx`, `src/platform/back.ts`, `src/brand/arrive.tsx`, `src/ui/shellFlags.ts`, workflows, `android/ci/*`, `qa/template-back.mjs`. Works against a plain stub `TemplatePage` of its own until B2's is merged.
**B2, the page.** Owns `src/ui/TemplatePage.tsx`, `template-page.css`, `templateAbout.ts`, `moreLike.ts`, `src/ui/Home.tsx` (only: `Card`, `watchCard`, `observeSeen` use and `useSamplesIn` move unchanged to `src/ui/TemplateCard.tsx`), `qa/template-page.mjs`, and the words check in the build.
**Agreed props:** `TemplatePage({ id, side, depth, from, onUse(el), onOpen(id, depth, card), onBack, onAll })`; `from`: `{ canvas, rect } | null`, the copy of the tapped card. Home's `onPick(t, el)` passes the card. B1 merges B2's branch, then runs all.

**B1 accepts:**
- Every row of the table in section 4, in Chromium with real touch, comparing `history.length`, the entry's state, the screen and the scroll.
- Home → page → related → related → Back three times → Home at its place; one more Back leaves (Android: background).
- Double and fast taps on card, Use, arrow, related card: one page, one editor, never off the site.
- Editor with changes → Back: one draft, page shown; opening again resumes as today. Notifications (draft, new, home) on the page and in the editor over it.
- Refresh on page 1, page 3 and the editor over a page: Home, no leftover steps back.
- Old suites: same number and result (section 8).

**B2 accepts:**
- All 53, both sides: right name, About, facts, six others, no page error.
- Swipe through 4, 10 slides and the 25-photo design: lands on a slide, counter right, up/down on the picture scrolls the page, no line at joins, at most 3 slides hold pixels.
- 360x640, 360x800, 390x844, 412x915, 768x1024 and 130 % text: nothing cut or under the button; taps 44 px or more.
- 4x slowed processor: tap → page visible ≤ 200 ms, no frame over 100 ms; ten pages in a row grow memory by no more than one page.
- The six match section 5; reduced motion and offline as written.

Then Review DA, pictures and a short recording for the owner, then main.

## 10. What the DA changed and why
1. History entries carry the whole path instead of a depth, so Back, Forward and refresh need no counting.
2. Found and closed: Home's scroll overwritten by the page's; a double tap on the arrow leaving the site; a double tap on a card hitting "Use".
3. Home is not mounted again under the page after the editor: slow phones froze on it.
4. Native scroller instead of the editor's strip; the automatic hint movement is gone.
5. The button keeps one label: resume only covers posts without own photos.
6. Old checks: the off variable works on the dev server only, never in a build; one CI job has the page on.
7. "More like this" weighs form and look, and has near themes and new themes (love, home, quiet, me); the first rule paired unlike posts.
8. About 25 descriptions corrected: circles, not ovals; no film strip; squared paper, not grey; endings short posts lack; Hindi words named.
