# Creator screens, round 2 (designer D-B2, lead #13)

Hi-fi phone screens for the Creator side, following D-066/D-067 and the UX plan (da/ux-effortless d138893). The owner overrides win where they differ from the plan:
- two sides only, Personal and Creator
- no Personal twins of Creator templates
- Look sheet has 4 rows, using D-A3's real presets
- words are edited with no zoom
- "Brand deal" label
- video is R1.1

These are mockups only, not app code. Each screen is 390×844 @2x with an Android status bar and the app's dark look. One extra screen is 360×640.

Where the content comes from:
- **Post art:** real D-A3 renders (design/business-templates 2c18035, `_renderer/`), with this round's jobs.
- **Kit data:** kits.md.
- **Personal Home:** screenshots of the running app (main b72dce6).

Start with the boards (`00-board-*.png`), then the screens. Taps count only taps inside Postique; typing is listed separately.

## Boards
1. `00-board-1-first-run`: first run to the aha for K1 (English) and K3 (Hindi app, Devanagari name). **7 taps + typing the name, about 25 s.**
2. `00-board-2-today-share`: Today → Share → number asked once → which WhatsApp → Status. **3 taps + 10 digits the first time, 2 taps after** (+1 send tap inside WhatsApp).
3. `00-board-3-share-into`: Gallery → Share → Postique → post → Status. **4 taps** (+1 optional: name it from the price list). Also shows the same door on the Personal side.
4. `00-board-4-look`: Look sheet on Offer, 4 rows (Style · Photo size S/M/L · Frame: scallop/circle/ticket/stamp · kit colours). **1 tap per change.**
5. `00-board-5-words`: words with the keyboard up, no zoom, at 390×844 and 360×640, plus Too long, the price line and Hindi.
6. `00-board-6-brand-deal`: C1 @riya.wears × @neel.threads. Shows No / Free gift / Paid and the share caption. **5 taps from the chip to the Instagram post.**
7. `00-board-7-personal`: Personal Home as it is today (the running app), then with its own Today card, in English and Hindi.
8. `00-board-8-r11-video`: **R1.1** video in a slot: the picker, the Clip panel and sharing as video.

## Screens, in flow order (taps in brackets)
| # | Screen | One line |
|---|---|---|
| 01 | k1-first-run | Real Home; the first-run card "Who's this for? Personal · Creator" takes the song card's place [1 Creator] |
| 02 | k1-name | The card grows into the name field, keyboard up; kind guessed from "Bakes" → Food (6 chips) [2 →] |
| 03 | k1-photos | "Add 3 photos of what you sell"; cards already carry the name, with photo slots waiting [3 Add photos] |
| 04 | k1-picker | Android Photo Picker, no permission [4–6 pick, 7 Add] |
| 05 | k1-aha | Feed repaints: mark G on rose, Today = New in from their cake, "Colour from your photos · Change", Offer says "Add your offer" |
| 06–10 | k3-… | The same flow in the Hindi app; Devanagari name → Hindi posts; henna green from the photos |
| 11 | k1-today-share | The aha screen, with Share on the Today card [1] |
| 12 | k1-share-ask | Share sheet; "Do customers order on WhatsApp?" with the number pad up; "Not now" [2 Add] |
| 13 | k1-share-which | Number added; the Status preview now shows the order pill; two WhatsApps = two buttons, remembered [3] |
| 14 | wa-status | Outside Postique: WhatsApp Business Status with the post; toast "caption copied" [+1 send] |
| 15 | k1-share-next | Day after: Share → WhatsApp Business, no questions [2] |
| 16 | gallery-share | Gallery photo → Android share sheet → Postique [1] |
| 17 | k1-intake | "Make a post with this photo": New in / Product Reel / Offer, rendered in her kit [2] |
| 18 | k1-editor-filled | Editor filled; the post says "Fresh today"; "What is it?" chips from her price list [3 Share, +1 optional] |
| 18b | k1-editor-named | After the optional tap: name and price on all 5 slides and in the caption |
| 19 | k1-share-status | Share; her last target (WhatsApp Business Status) leads [4] |
| 20 | personal-intake | The same door for a Personal-only person: Photo dump / beat dump / Trip (mock shows template covers) |
| 21–26 | look-offer-… | M (default) → L → S → ticket → deep → Bold. Each is a real D-A3 render of that preset |
| 27 | words-list | Words tab: 3 lines on slide 1 [1 Name] |
| 28 | words-kb-390 | Keyboard up. The card is at normal scale (261 px wide) with an outline and pointer. The input uses Instrument Serif and the post's own line breaks. "Name · line 2 of 3 · slide 1", Fits ✓, ‹ › ✓, slide chips hidden |
| 29 | words-kb-360x640 | Same on 360×640: the card is 92 px wide and the input carries the reading |
| 30 | words-too-long | "Too long · 8 over" in red; the post keeps the last text that fit |
| 31 | words-price-390 | Price line, with the outline on the pill |
| 32 | words-k3-hi | Hindi name in Tiro Devanagari, Hindi keyboard |
| 33 | c1-home-brand-deal | Riya's Creator Home with the "Brand deal" chip and a one-line rule [1 chip, 2 New in] |
| 34 | c1-look-none | Look with Brand deal = No: no label and no brand row [3 Free gift] |
| 35 | c1-look-free-gift | "FREE GIFT · @NEEL.THREADS" on the post; brand from Recent [4 Share] |
| 36 | c1-look-paid | Paid: the label changes, plus one note to switch on Instagram's Paid partnership label |
| 37 | c1-share | Caption starts "Ad · @neel.threads (free gift)"; Instagram post leads [5] |
| 38 | personal-home-today-app | The running app's Personal Home, untouched |
| 39 | personal-home-today-card | The same, plus a Today card: "Your week, as a dump" (Saturday) [1 Pick photos] |
| 40 | personal-home-today-card-hi | The same, in Hindi |
| 41 | r11-picker-video | **R1.1.** Photos and videos in one picker, with durations |
| 42 | r11-video-slot | **R1.1.** Video in the Offer circle. Header reads "Moving post · 8 s video". Clip panel: a fixed window and Sound (Music / Music + clip / Clip only) |
| 43 | r11-share-video | **R1.1.** Each target says what it gets (video 9:16, 4:5, MP4) |

## Rules kept
- **No invented facts on screen.** On day 1, cards show only the name and their photos. Price, number, offer, logo and city collapse or say "Add your offer".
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
6. **Words fit meter:** **Fits / Too long, with a third amber "Smaller text" state** when fitLines shrinks by more than 15%. The third state is not drawn.

## Rebuild
`src/`:
- **Screens:** `screens.html` + `screens.css` + `screens.js`. Run `node render.cjs` to write `../NN-*.png` and `taps.json`.
- **Boards:** run `node render-boards.cjs`.
- **Art:**
  - `art/*.jpg` are D-A3 renders made with `_renderer/` from 2c18035, plus `renderer.patch`. The patch adds the `nologo`, `nowa`, `hideText`, `c1label` and `bbox` job options.
  - The job lists are `art-jobs.py` and `art-jobs-extra.json`.
  - Images were downscaled to 720 px wide.
- **Photos:** `ph/` holds crops of D-A3's photos; credits are in templates/CREDITS.md on that branch.
- **App shots:** `app/*.jpg` come from `app-shots.cjs` against `npm run dev` (port 5173). The script writes PNGs; they were saved as JPG. The first-run card and the Personal Today card are injected into the real DOM.
