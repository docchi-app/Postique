# Creator screens, round 2 (designer D-B2, lead #13) + fix pass (D-B3)

## Fix pass D-B3 (Design DA r2, research/design-da-r2.md @ 761b0b5)
| DA item | Fixed how | Where |
|---|---|---|
| MUST 4 day-1 claims | Day-1 posts and captions say only true, neutral things: New in and Product Reel = “New this week”, Festival = greeting only, Offer = “Add your offer”. The order line is one tap away (“Taking orders?”). Captions are the name, plus the number once it is given. Hashtag = the shop’s name, not a guessed niche. | 02–05, 07–08, 10–13, 15 |
| MUST 6 long names | New in names step down and then take a 3rd line (D-A4’s fit) before anything is red. The amber state “Smaller text · fits” is drawn: 35-char EN 128 → 86 px, 41-char HI 104 → 74 px. Red only when 3 lines at the smallest size can’t hold it (93 chars). | 30, 30b, 30c, board 5 |
| MUST 5 brand-deal label | D-A4’s label: 56 px type (cap height 41 px at 1080) on an opaque ink pill, on its own row ≥24 px clear of the photo, on every slide and the Status. Paid is two lines (“Paid partnership / with @neel.threads”), also on the feed cover (this branch’s patch). | 34–37, board 6 |
| SHOULD 10 nav | Bottom nav is solid, with a divider and no fade. Nothing is readable behind it. | every Home screen |
| SHOULD 9 taps | Board 7: the marker is on Pick photos. Board 8: all 3 picks + Add are drawn. | boards 7, 8 |
| SHOULD 8 Look resets | One sequence that keeps state: M → L → L+ticket → +deep → Bold. L uses D-A4’s fix (the kicker sits clear of the number). Swatches are D-A4’s tint / mid / deep + Bold. | 21–25, board 4 |
| SHOULD 11 Share → Postique | Creator intake has a “Not for the shop? For me” row → Personal intake (the same door Personal-only people get). | 17, 20, board 3 |
| SHOULD 1 fake data | No chat times, ticks or order counts on any screen. Brand-deal code is asked (“Code · optional”), and “10% off till 31 Dec” is gone from the caption. | 35–37 |
| SHOULD 12, 15, 16 | Personal Today card is labelled an option. EN copy is now “This week’s photos come first”. No half-cut heading under the nav (40). The shared door shows Creator 21. “Change” has a 44 px hit area. “नया डिज़ाइन”. | 38–40, 20, 05 |

Not done here: Riya’s own colour (SHOULD 13 second half; her posts still use the template kit’s indigo). All art is re-rendered from D-A4 (design/business-templates 4f8ec81) plus a small renderer.patch for screen-only job options.

Hi-fi phone screens for the Creator side, following D-066/D-067 and the UX plan (da/ux-effortless d138893). The owner overrides win where they differ from the plan:
- two sides only, Personal and Creator
- no Personal twins of Creator templates
- Look sheet has 4 rows, using D-A3's real presets
- words are edited with no zoom
- "Brand deal" label
- video is R1.1

These are mockups only, not app code. Each screen is 390×844 @2x with an Android status bar and the app's dark look. One extra screen is 360×640.

Where the content comes from:
- **Post art:** real renders from D-A4’s renderer (design/business-templates 4f8ec81, `_renderer/`), with this round's jobs.
- **Kit data:** kits.md.
- **Personal Home:** screenshots of the running app (main b72dce6).

Start with the boards (`00-board-*.png`), then the screens. Taps count only taps inside Postique; typing is listed separately.

## Boards
1. `00-board-1-first-run`: first run to the aha for K1 (English) and K3 (Hindi app, Devanagari name). **7 taps + typing the name, about 25 s.**
2. `00-board-2-today-share`: Today → Share → number asked once → which WhatsApp → Status. **3 taps + 10 digits the first time, 2 taps after** (+1 send tap inside WhatsApp).
3. `00-board-3-share-into`: Gallery → Share → Postique → post → Status. **4 taps** (+1 optional: name it from the price list). Also shows the same door on the Personal side, reached by Personal-only people or by “For me” from the Creator sheet.
4. `00-board-4-look`: Look sheet on Offer, 4 rows (Style · Photo size S/M/L · Frame: scallop/circle/ticket/stamp · kit colours). **1 tap per change**, state kept through the sequence.
5. `00-board-5-words`: words with the keyboard up, no zoom, at 390×844 and 360×640, plus Smaller text (EN 35, HI 41 chars), Too long, the price line and Hindi.
6. `00-board-6-brand-deal`: C1 @riya.wears × @neel.threads. Shows No / Free gift / Paid and the share caption. **5 taps from the chip to the Instagram post.**
7. `00-board-7-personal`: Personal Home as it is today (the running app), then with an optional Today card (owner's choice), in English and Hindi.
8. `00-board-8-r11-video`: **R1.1** video in a slot: the picker, the Clip panel and sharing as video.

## Screens, in flow order (taps in brackets)
| # | Screen | One line |
|---|---|---|
| 01 | k1-first-run | Real Home; the first-run card "Who's this for? Personal · Creator" takes the song card's place [1 Creator] |
| 02 | k1-name | The card grows into the name field, keyboard up; kind guessed from "Bakes" → Food (6 chips) [2 →] |
| 03 | k1-photos | "Add 3 photos of what you sell"; cards already carry the name, with photo slots waiting [3 Add photos] |
| 04 | k1-picker | Android Photo Picker, no permission [4–6 pick, 7 Add] |
| 05 | k1-aha | Feed repaints: mark G on rose, Today = New in from their cake, "Colour from your photos · Change". Every card says only true things: “New this week”, a greeting, “Add your offer”, “Taking orders?” |
| 06–10 | k3-… | The same flow in the Hindi app; Devanagari name → Hindi posts; henna green from the photos |
| 11 | k1-today-share | The aha screen, with Share on the Today card [1] |
| 12 | k1-share-ask | Share sheet; "Do customers order on WhatsApp?" with the number pad up; "Not now" [2 Add] |
| 13 | k1-share-which | Number added; the Status preview now shows the order pill; two WhatsApps = two buttons, remembered [3] |
| 14 | wa-status | Outside Postique: WhatsApp Business Status with the post; toast "caption copied" [+1 send] |
| 15 | k1-share-next | Day after: Christmas greeting only (“Taking orders?” adds the line); Share → WhatsApp Business, no questions [2] |
| 16 | gallery-share | Gallery photo → Android share sheet → Postique [1] |
| 17 | k1-intake | "Make a post with this photo": New in / Product Reel / Offer, rendered in her kit [2]. “Not for the shop? For me” → 20 [or] |
| 18 | k1-editor-filled | Editor filled; the post says "Fresh today"; "What is it?" chips from her price list [3 Share, +1 optional] |
| 18b | k1-editor-named | After the optional tap: name and price on all 5 slides and in the caption |
| 19 | k1-share-status | Share; her last target (WhatsApp Business Status) leads [4] |
| 20 | personal-intake | The same door for a Personal-only person, or “For me” from 17: Photo dump / beat dump / Trip (mock shows template covers) |
| 21–25 | look-offer-… | M (default) → L → L·ticket → L·ticket·deep → Bold (L·ticket). State carries through; each is a real render of that exact combination |
| 27 | words-list | Words tab: 3 lines on slide 1 [1 Name] |
| 28 | words-kb-390 | Keyboard up. The card is at normal scale (261 px wide) with an outline and pointer. The input uses Instrument Serif and the post's own line breaks. "Name · line 2 of 3 · slide 1", Fits ✓, ‹ › ✓, slide chips hidden |
| 29 | words-kb-360x640 | Same on 360×640: the card is 92 px wide and the input carries the reading |
| 30 | words-smaller | “Eggless Dark Chocolate Truffle Cake” (35): amber “Smaller text · fits”, 128 → 86 px on the post |
| 30b | words-smaller-hi | “राजस्थानी दुल्हन मेहंदी, हाथ और पैर दोनों” (41): “छोटे अक्षर · फ़िट”, 104 → 74 px |
| 30c | words-too-long | 93 chars: red “Too long · 4 words over”; the post keeps the last text that fit (68 chars, 3 lines at 80 px) |
| 31 | words-price-390 | Price line, with the outline on the pill |
| 32 | words-k3-hi | Hindi name in Tiro Devanagari, Hindi keyboard |
| 33 | c1-home-brand-deal | Riya's Creator Home with the "Brand deal" chip and a one-line rule [1 chip, 2 New in] |
| 34 | c1-look-none | Look with Brand deal = No: no label and no brand row [3 Free gift] |
| 35 | c1-look-free-gift | “FREE GIFT · @neel.threads” on D-A4’s large opaque pill, clear of the photo; brand from Recent; code optional (RIYA10, typed) [4 Share] |
| 36 | c1-look-paid | Paid: the label changes, plus one note to switch on Instagram's Paid partnership label |
| 37 | c1-share | Caption starts "Ad · @neel.threads (free gift)"; only the typed code, no invented discount or date; Instagram post leads [5] |
| 38 | personal-home-today-app | The running app's Personal Home, untouched |
| 39 | personal-home-today-card | Option for the owner: the same Home plus a Today card, "Your week, as a dump" (Saturday), “This week’s photos come first” [1 Pick photos] |
| 40 | personal-home-today-card-hi | The same, in Hindi |
| 41 | r11-picker-video | **R1.1.** Photos and videos in one picker, with durations |
| 42 | r11-video-slot | **R1.1.** Video in the Offer circle. Header reads "Moving post · 8 s video". Clip panel: a fixed window and Sound (Music / Music + clip / Clip only) |
| 43 | r11-share-video | **R1.1.** Each target says what it gets (video 9:16, 4:5, MP4) |

## Rules kept
- **No invented facts or claims on screen.** On day 1, cards show only the name, their photos and neutral lines (“New this week”, a greeting). Price, number, offer, order line, logo and city collapse, or show as an add pill (“Add your offer”, “Taking orders?”).
- **Captions use only known facts:**
  - day 1: the name
  - after the ask: the number
  - day 14: the full kit
- **The number goes on the post once it is given.** The Status re-renders with "Order on WhatsApp 98765 43210" (13 vs 12).
- **A shared photo carries no product name.** Posts say "Fresh today" until she taps an item from her own price list.
- **UI polish pass (qa.md):**
  - pills and rings are ≥2 px from the edges
  - chip scrollers are padded 16 with a peek
  - sheets have a scrim, and the page behind is dimmed
  - bottom CTAs and the nav clear the gesture bar
  - Hindi copy is checked on every Hindi screen
- **Not done:** 360×800 shots of every screen. Only the words screen has a small-phone version (360×640).

## Open UX questions (my default in bold)
1. **Song card on the Creator side:** **keep it above Personal | Creator on both sides**, so the control never jumps. The first-run card takes its place once.
2. **Two WhatsApps:** **the two Status buttons are the choice** (one tap, remembered). The plan had a toggle plus a button.
3. **Editor CTA:** **"Share"** on Creator posts, because Share leads by target. Today's app says "Preview".
4. **"What is it?" chips from the price list after Share → Postique:** **optional, +1 tap**. The default text is "Fresh today".
5. **Kind chips:** **Food · Clothes · Beauty · Jewellery · Creator · Other**. "Creator" covers brand-deal creators, and a name starting with @ guesses it.
6. **Words fit meter:** **Fits / Smaller text (amber) / Too long (red)**. Smaller text means the size stepped down or a 3rd line was taken; red means it won't fit even then. Drawn in D-B3 (30, 30b, 30c).

The lead accepted defaults 1–5 (D-B3 brief); they are kept.

## Rebuild
`src/`:
- **Screens:** `screens.html` + `screens.css` + `screens.js`. Run `node render.cjs` to write `../NN-*.png` and `taps.json`.
- **Boards:** run `node render-boards.cjs`.
- **Art:**
  - `art/*.jpg` are renders from `_renderer/` at 4f8ec81 (D-A4) plus `renderer.patch` (apply with `patch -p1 -d <copy of _renderer> < renderer.patch`).
    - The patch only adds screen-only job options: `nologo`, `nowa`, `nodeal` (no label, photo in its normal place), `hide`, `hideText` and `bbox`. It also makes a day-1 Festival with no order line, and puts the two-line Paid label on the feed cover.
  - The empty photo slot `photos/use/ph.jpg` is made by `node ph-slot.cjs <renderer>/photos/use/ph.jpg`.
  - The job list is `art-jobs.py` (writes `art.json`), then `node <renderer>/run.js art.json art/`, downscaled to 720 px wide. All 43 jobs pass D-A4’s check (size, safe zone, one loud thing, text overlap, label).
- **Photos:** `ph/` holds crops of D-A3's photos; credits are in templates/CREDITS.md on that branch.
- **App shots:** `app/*.jpg` come from `node app-shots.cjs $PWD/app` against `npx vite --port 5173` (main b72dce6 src). The first-run card and the Personal Today card are injected into the real DOM. A text line that would straddle the nav top is pushed fully under it. `home21` is the same Home with the Creator count at 21.
