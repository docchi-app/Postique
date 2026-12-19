# UX Plan DA: "low effort, high output" (Business + Personal)

Status: independent UX Plan DA for lead #13, 2026-12-19. Branch `da/ux-effortless` (from main). PLAN + rough wireframes only, no app code.
Read: START, features/business.md, shovel-da §4.3/§10/§11/§12, business-design-da (da/business-design), design-system, native-ux, qa.md "UI polish",
screens @ 8dd9645 (boards 30–33, screens 01–33), templates @ df28777, D-063…D-065, Home.tsx/homeSplit.ts, Editor.tsx (keyboard zoom ~1124), ExportSheet.tsx.
Ran the dev server and measured the editor with the keyboard up (headless Chromium, 390×844, 360×800 and 360×640).
Wireframes: `docs/team/mockups/business/ux/` (00-board.png = all nine; source `src/wire.html`). Marks: **M** = measured here, **I** = my inference, **V** = verified.

---

## TL;DR
1. **Kill the setup wizard.** Setup becomes **name + photos, inline on the first-run card**: 7 taps + typing the name, about 25 s (the mockup: 13–14 taps, about 60–75 s).
   Every other fact (WhatsApp number, logo, @handle, city) is asked **once, where its absence shows**, in one field, never on top of the post. Colour comes from their photos; the kind of shop is guessed from the name.
2. **Add a photo-first door:** share a photo from the Gallery, Camera or WhatsApp **into** Postique, and get 3 posts already in your look. Gallery → Status in **4 taps**, and no notification is needed.
   That is lower effort than Today (5 taps). It needs an Android share intent (and a web share_target).
3. **Personal is not a lesser tab.** Name the tabs **Me · Shop**. Both sides get a Today card. Every Shop template has a **Me twin** that shares its engine (Price list ↔ Trip budget, Before/after ↔ Then/now…).
   The Collab label becomes **"Brand deal" on any template**, so creators stay on Me. Release rule: each drop ships ≥2 Me + ≥2 Shop.
4. **Controlled options = one Look sheet, max 4 rows:** Style (Elegant/Bold) · Photo size (S/M/L) · Frame (≤3 shapes) · Colours (≤6 kit pairs).
   Every combination is pre-rendered and linted in QA, so nothing can look broken. Shop posts show 3 tools (Photos · Words · Look), not 5.
5. **Video in slots:** one picker for photos and videos. The best moment is picked for you, and you drag one fixed-length window (no trim handles). Sound is one row: Music / Music + clip / Clip only.
   A post that gets a video **says so in its header** ("Moving post · 6 s · shares as video"). Video in Reel templates is R1; video in static templates is R2 (owner Q4).
6. **The lead's no-zoom text decision: keep it, with 3 conditions.** With the keyboard up the card is only about 96–134 px wide on a 360×640 phone (**M**).
   So the input field has to do the reading: the template's font, live, "line n of m", and a "Fits ✓ / Shrinking" meter. The slide chips hide while typing (+48 px). The strip must not re-centre on each keystroke.

---

## 1. Setup effort: can it be near zero?

### 1.1 What the mockup asks (board 32)
For my shop → name (+ optional "what you sell") → logo (picker) → colour → WhatsApp number → 3 photos (picker) → Ready.
- **13 taps** by its own count; the Design DA counted 14.
- Typing: about 14 characters of name + 10 digits.
- **Six screens**, each a chance to quit.
- The timings below assume a ₹10K Android, with the picker taking 1–2 s to open and typing at about 2 characters/s in an Indian keyboard app (**I**).

### 1.2 The candidates, counted
| # | Candidate | Taps to the aha | Typing | Seconds (I) | Aha quality | Verdict |
|---|---|---|---|---|---|---|
| A | Mockup wizard (6 steps) | 13–14 | name + number | 60–75 | full: name, logo, colour, photos | Too long; it asks for the number before they have seen why. |
| B | No setup at all: every fact asked on the post when a post needs it | 1 | none up front | 5 to the feed | **none**: the feed is still "Your shop" samples | The aha is gone. Asks pile up on each of the first 3 posts. |
| **C** | **Name + photos, inline on the first-run card; the rest asked once, at the moment it shows** | **7** | name only | **≈25** | name, their 3 photos, a colour taken from the photos, initial mark | **Pick.** |
| D | Screenshot of their Instagram profile → on-device OCR fills name, @handle, bio (city, number), avatar as logo | ≈9 (leave app → IG → screenshot → back → pick) | corrections | 35–50 | name and handle ok; the "logo" is a 110–320 px avatar, too soft at 1080 | LATER at best. |
| E | Logo-first ("photo of your logo or shop board") | 5 | name | ≈20 | good if they have a logo | Many home sellers have no logo file (**I**). Keep logo optional, not the door. |

**Why D loses**, even though it sounds magic:
- It makes the user **leave the app** to make a screenshot. The round trip costs more time than typing a 14-letter name.
- OCR needs a model on the device:
  - Tesseract.js: ~2–4 MB per language (**I**), Devanagari separate.
  - ML Kit Text Recognition on native: Latin is bundled; Devanagari is a separate download (**I**).
- Bios are messy ("📍Pune | DM to order 💌 | 9876…"), so parsing them needs a correction step.
- The profile picture is too small to use as a logo.
- Privacy is fine (on device, D-004/D-042), but the screenshot also carries other accounts' faces in the highlights, so we must never keep it.
- Keep it as a LATER experiment, scoped to **@handle + bio only**, if the pilot shows people skip the handle.

**Why B loses:**
- The 10x moment in shovel-da is "the whole feed is *yours* right after setup". B delays it until the 3rd or 4th post.
- It also scatters the asks: the first Offer asks for the number, the first New in asks for the logo, and so on. Each ask lands on a different screen when the user is trying to post.

### 1.3 Candidate C in detail (wireframes W1, W2, W3)
1. **First-run card, in place, no sheet** (W1). "Who's this for? **Me · My shop**".
   - Tap 1 = My shop. The card grows into "Your shop's name" with the keyboard open.
   - The kind of shop is **guessed from the name** with a small on-device word list: Bakes/Bakery/Cakes/Kitchen → Food; Threads/Boutique/Sarees/Kurtis → Clothes; Studio/Salon/Mehendi/Nails/MUA → Beauty; else Other. It shows as a preselected chip that can be changed. Usually 0 taps.
   - Language follows the app. If they type the name in Devanagari, posts default to Hindi.
   - Tap 2 = →.
2. **Photos, same card** (W2). "Add 3 photos of what you sell. Your posts start with these."
   - Tap 3 = Add photos → system Photo Picker → taps 4–6 pick 3 → tap 7 = Add.
   - "Later" is 1 tap and leaves honest "Your photo" slots.
3. **The feed repaints in place** (W2, bottom). There is no "Ready" screen, because the feed changing *is* the reward.
   - The header mark is their initial on their colour.
   - The colour is **taken from the 3 photos** and snapped to the nearest of ~12 curated brand tints (never muddy), with "Colour from your photos · Change" under Today.
   - Today = New in from their 3 photos, already filled.
   - Cards whose facts are missing **collapse those slots** (no "₹000", no "Your number").
4. **Asked once, where it shows:**
   | Fact | When it is asked | Where | Cost |
   |---|---|---|---|
   | WhatsApp number | First share to WhatsApp Status, or first share of a template whose CTA is "Order on WhatsApp" | A row inside the Share sheet, above the target (W3), with "Not now" | 1 tap + 10 digits, once |
   | Which WhatsApp | First Status share, only if **both** WhatsApp and WhatsApp Business are installed | A 2-way choice in the Share sheet (W3) | 1 tap, once |
   | Logo | Never forced. One soft row on the Shop Today card on day 2–3: "Have a logo? Add it" (dismiss = gone) | Home | 3 taps, optional |
   | @handle | First time a template with a handle slot is shared to Status or a Story (an IG post doesn't need it, since it is already their account) | The Share sheet, same row style | typing, once |
   | City | First caption that would use city hashtags | A caption chip: "+ Pune hashtags?" with the city typed once | typing, once |
   | Offer, price, product name | Content, not kit: typed in Words on that post | Words panel, with phrase chips ("10% off", "Buy 1 get 1", "Free delivery") | per post |
5. **Learn from what they do** (no questions):
   - The last share target leads the Share sheet (already in the mockups).
   - Look choices are **sticky per template per kit**: the baker who picks photo size L never picks it again.
   - Product names typed in any post become Words suggestions in Restock/Offer/New in.
   - A price edited in a post offers "Update in your list too?" (default yes).
   - Offers carry an end ("till Sunday" → a date), so Today never shows an expired offer.
   - The notification time moves to when they usually share (≤3 a week, as in §10).

**Count for C, first install → first WhatsApp Status:**
7 (setup) + Share + number (1 + typing) + which WhatsApp (1, only if both are installed) + Status = **10–11 taps, ≈45 s**, and the number is never asked again.
The mockup's path was 13–14 setup taps + Share + Status = 15–16 taps, ≈75–90 s.

### 1.4 Day-to-day door: share a photo *into* Postique (W7)
The baker's real day: she shoots a cake with the camera, or a customer sends a photo on WhatsApp. Today makes her open Postique and then the picker. Flip it around:
- From the Gallery, Camera, Google Photos or WhatsApp: **Share → Postique** (tap 1).
- A sheet opens: "Make a post with this photo". It shows 3 posts already rendered in her kit:
  - Today's job first
  - one Reel (Product Reel, "this ×4 shots")
  - one more (Restock or Offer, by rotation)
- Tap 2 picks one → editor filled → Share (3) → Status (4).
- **4 taps, no picker, no notification.** Multiple photos shared → Product Reel / New in carousel first.
- On the Me side, the same door opens Dump / Trip / Beat dump.
- **Engine and platform needs:**
  - Android `ACTION_SEND` / `ACTION_SEND_MULTIPLE` intent-filter for image/* and video/* (a Capacitor send-intent plugin or a small native shim).
  - PWA `share_target` in the manifest (Android Chrome only).
  - Handing the files into the editor's photo intake.
  - Nothing is uploaded (D-004 holds).

---

## 2. Personal vs Business: one app, no corner

### 2.1 Attack on the current plan
- D-063 said "Personal unchanged, only seasonal drops for ~6 weeks". **D-065 already dropped that.** But the mockups still cast Personal as the old tab with a count badge and nothing new.
- "Business" as a tab name excludes the **student** and the **nano creator**: neither has a business, and C1 @riya.wears is a creator, not a shop.
  - In the mockups, Collab lives only on Shop templates (Product Reel, New in). So a creator has to walk into the Shop side to label a brand deal. **That is the cornering.**
- "For me / For my shop" is **not** a harmful fork *if* it only sets the default tab and whether a kit is made. Both tabs stay one tap away and nothing is hidden. Keep it.
- One feed with everything mixed is worse: a student sees Price lists, and a baker sees Birthday wishes.

### 2.2 Proposed Home (W2 Shop side, W8 Me side)
- Header: Postique · kit mark (Shop) or avatar initial (Me) · Settings.
- **Tabs: Me · Shop** (Hindi: मेरे लिए · दुकान). The owner approved "Business" (बिज़नेस) in D-063; this renames it, see owner Q2.
  - The first-run choice sets the default tab only.
- **A Today card on both sides**, built on the same rotation engine:
  - **Shop:** as shovel-da §10.
  - **Me:**
    - Fri–Sun → "Your week, as a dump" (the picker opens on this week's photos)
    - 1st of the month → Month recap
    - a festival ≤7 days away → Festive
    - December → Wrapped
    - otherwise the newest scout-approved template ("New this week: …")
- **Chips:**
  - Me: For you · Reels · Dumps · Trips · Birthdays · Festivals · Brand deal
  - Shop: Today · New in · Reels · Offers · Prices · Reviews · Restock · Festivals
- **Brand deal (Collab) on any template** (W9). It is a row in Look: "Brand deal? No · Free gift · Paid" + brand @handle (recent brands as chips).
  - The label is locked on every frame while it is on, and the caption starts with the label (shovel-da §9.10 rules kept).
  - The Me side gets a "Brand deal" chip that lists the templates that suit product deals.
  - A creator never has to visit Shop.
- **The Me kit** is just an avatar initial + @handle, asked the first time a Me template shows a handle. It is not a setup.

### 2.3 Both sides grow without splitting effort
1. **Twins.** Each Shop template has a Me twin built on the same layout and motion code, with a different skin and words:
   | Shop | Me twin | Shared engine |
   |---|---|---|
   | Price list / Menu | Trip budget ("Goa in ₹8,000"), Packing list | dotted-leader rows, overflow to frames |
   | Before/after | Then/now (glow-up, room makeover) | the wipe, the same-subject check |
   | Customer love (chat cards) | Group chat (best texts of the trip) | screenshot crop + blur box |
   | Product Reel ("one product, many shots") | One-thing Reel (outfit, a dish, a new phone) | beat hits, best-moment video |
   | New in carousel | Photo dump | ugly-photo kit (mat, grade, echo) |
   | Festival + order | Festive wishes | occasion calendar, datecopy |
   | Offer (big number) | Countdown / announcement ("Results day", "Moving to Pune") | hero number + photo size presets |
   So each engine feature ships to both sides the same day: video slots, the ugly-photo kit, Look presets, the Reels engine. One effort, two audiences.
2. **Release rule** (owner Q2): every template drop ships ≥2 Me + ≥2 Shop.
   - The scout's "would someone post it?" test runs on both.
   - The D-042 counter (with D-063's {job, share target, kit yes/no}) is read **per side**, so a stalling side shows up in numbers, not opinions.
3. **Same smart Reels.** The beat and auto-hit engines (b048/b050) and the coming Reels engine (da/reels-engine) are side-blind. A template opts in. No Shop-only Reel features.

---

## 3. Controlled options (W4)

### 3.1 Principle
The owner wants "controlled options, not free editing".
- Each knob is a **template-declared preset**, never a slider or free drag.
- Every preset combination is rendered and linted before it ships.
- The user can't make it look broken because broken combinations never exist.

### 3.2 The knobs (max 4 rows on one sheet)
| Row | Values | Rule |
|---|---|---|
| **Style** | Elegant · Bold | Bold changes type weight, scale and ornament together (shovel-da §9.0). Type is part of the style, so there is no separate Type tool on Shop posts. |
| **Photo size** | S · M · L | The template declares 3 geometries for its hero photo (Offer circle ≈ 44 / 58 / 72% of width, **I**; New in arch heights; Before/after split). Text reflows through the existing layout and fitLines. L may go full-bleed only if the photo passes the quality check; else it stays M with the existing chip "Framed to look sharper". |
| **Frame** | ≤3 shapes per template (e.g. Circle · Arch · Soft square; Festival: Arch · Jharokha · Plain). | Answers D-065 (1): "every template is a door". The frame **default differs per template**, so a shop's grid isn't all arches. |
| **Colours** | ≤6 **pairs** (ground + accent + text) made from the kit: logo colour, its tint, its deep shade, paper, ink, + 1 neutral | Pairs, not separate pickers, so contrast is decided by us. Each pair is checked (text ≥4.5:1 on its ground, accent vs ground ≥3:1); a failing pair is not offered. The 4 alternate kit swatches from setup live behind Change in Colour from your photos, not here. |

- **Text size is not a knob.** fitLines already fits; the 26 px floor is linted. If needed later: A / A+ inside Words, only where the box allows.
- **Shop posts show 3 tools: Photos · Words · Look.** Look holds the 4 rows, plus Music for Reels as today, and Brand deal for Collab.
- **Personal keeps today's 5 tools** (Photos · Words · Look · Colour · Type), because personal users like filters and type styles, and the owner wants Personal first-class, not simplified away.
  - The new rows (Photo size, Frame) are added to Me templates that declare them.
- **Scope of a change:**
  - a knob applies to the whole post (all slides)
  - it is sticky per template per kit
  - Undo (existing) covers mistakes
- **Max 4 rows visible at half detent, no scrolling**: that is the simplicity budget. A template that wants a 5th knob must drop one.

### 3.3 How "nothing can look broken" is enforced (engine and QA need)
- Each template exports its preset matrix: Style 2 × Photo size 3 × Frame ≤3 × Colours ≤6 = ≤108 cells, × en/hi × the 2-line Hindi product name.
- A QA script renders every cell and lints it: text ≥26 px, safe zones, contrast, no matra clip, nothing on a carousel seam.
- A failing cell blocks that preset value from shipping for that template.
- This extends qa/safezones.mjs + fitLines logging. The build is cheap (headless) and it runs once per template change, not per CI push (D-057).

---

## 4. Mixed photos and videos in slots (UX; the engine is another reviewer's)

### 4.1 Picking
- **One picker for both** (the Photo Picker's image + video mode; web `accept="image/*,video/*"`, today it is image only, Editor.tsx 1574/1604).
- The order of picking = the order of slots, as now.
- Videos show their duration in the system picker.

### 4.2 What a video slot shows (W6)
- In the editor the slot **plays muted, looping the chosen moment**, with a small "▶ 0:03" badge.
- On low-end phones (**I**: ≤4 GB RAM, or decode is slow), only the selected slot plays; the others show their poster frame. **At most 2 video slots play at once**.
- Tapping a video slot opens **Clip** in the Photos panel.

### 4.3 Trimming: auto, then one gesture
- **The best moment is picked for you.**
  - Sample the clip at ~2 fps.
  - Score each window on sharpness, exposure and shake; skip the first 0.5 s (it shakes).
  - Pick the window with the best score, with the length the slot needs (from the beat: e.g. 2 bars ≈ 3 s).
- **One gesture:** drag a fixed-length window along a filmstrip (W6). **No trim handles**: the slot decides the length.
  - This is the Instagram/Edits "clip picker" pattern, and it removes the "how long?" decision.
- Options: "Use a photo instead" (keeps the frame you were on as a still) · "Pick another".

### 4.4 Sound
One row in Clip (and in Music for Reels): **Music · Music + clip · Clip only**.
- Default is **Music**.
- **Music + clip** ducks the music under clip speech (**I**: a simple RMS sidechain).
- **Clip only** is for talking-head creators.
- No per-clip volume sliders.

### 4.5 What happens to a static post when a video goes in
- The post **becomes a moving post**, and the header says it plainly: "Moving post · 6 s · shares as video" (W6). A one-time toast appears the first time.
- The Share sheet targets show what each will get:
  | Target | What it gets |
  |---|---|
  | Status / Story | 9:16 MP4 |
  | IG post (single) | 4:5 MP4 (posts as a Reel) |
  | IG carousel | a mix of JPG and MP4 slides, which Instagram allows (**I**, check) |
  | Save | the files |
- Removing the last video → the post goes back to a still, silently.
- **R1 recommendation (owner Q4):** video in slots only in **Reel templates** (Product Reel, Before/after, Trip/Beat dump and their twins). Static templates get video in R2.
  - Reason: the "post becomes a video" path doubles export paths and QA for every static template.

### 4.6 Limits on cheap phones (**I**; the engine review must set the real numbers)
- Decode only the chosen window, scaled to ≤1080 wide.
- At most ~6 video slots per Reel and 2 playing in preview.
- A source the device can't decode (HEVC on many Android Chrome builds) gets a clear message ("This video can't be used on this phone · Pick another"), never a hang.
- Show the export time before starting ("about 25 s").
- The export keeps progress if the screen locks (existing export work).

### 4.7 Engine needs to flag (for the engine reviewer, not decided here)
- A video slot type in layout, with a poster frame.
- Video frames in the render loop (WebCodecs VideoFrame or HTMLVideoElement), with grade and filter applied on video.
- A best-moment scorer.
- Per-clip audio into the export mix, plus ducking.
- Per-slide MP4 for carousels.
- Smart-crop on video (R1: a static crop from the chosen window's middle frame).
- Accepting video in the share-into intent (§1.4).

---

## 5. End to end: three users

### 5.1 Pune baker (Gulmohar Bakes), day 1
| Step | Screen | Taps | s (I) | Where they'd get stuck → fix |
|---|---|---|---|---|
| Install, open | Home + first-run card | 0 | 3 | — |
| My shop, type name, → | W1 | 2 | 10 | Switching to a Hindi keyboard mid-name → accept any script; guess the kind of shop from Latin and Devanagari words. |
| Add photos, pick 3, Add | W2 → system picker | 5 | 12 | Her product photos are in "WhatsApp Images" or "Camera" → the picker's newest-first view shows both. Albums is one tap away. |
| Feed repaints (aha), Today = New in | W2 | 0 | 3 | — |
| Share (on the Today card) | Share sheet | 1 | 2 | — |
| Number (asked once), which WhatsApp (once) | W3 | 2 + 10 digits | 10 | **Both WhatsApp apps installed** is common for sellers (**I**). Without the one-time choice, her Status goes to her personal account. |
| Status → WhatsApp | WhatsApp | 1 + WhatsApp's send | 4 | The caption is on the clipboard: a "Caption copied · long-press to paste" toast, shown once. |
| **Total** | | **≈11 + typing** (10 with one WhatsApp) | **≈45** | |

### 5.2 The same baker, day 14
- **Path A, photo-first (W7)**: she photographs today's cake → Gallery Share → Postique → New in → Share → Status. **4 taps, ≈12 s.**
- **Path B, Today notification** (shovel-da §10): notification → Add today's photo → pick → Share → Status. **5 taps, ≈15–20 s.**
- **Path C, a chip** (board 33): Prices → card → Share → Status. **4 taps.**
- Where she gets stuck, and the fix:
  - **The price changed:** edit the price in Words → "Update in your list too?" (default yes).
  - **The offer ended:** Today never shows an expired offer; Offers shows "New offer?" with phrase chips.
  - **Same photo for 3 days:** the skip chip shows the date (§12). After 3 skips, Today switches to photo-free jobs.
  - **She wants the circle bigger:** Look → Photo size L, sticky (W4).

### 5.3 College student, trip Reel (Me side)
| Step | Taps | Stuck → fix |
|---|---|---|
| Me → Reels chip → "Goa, on the beat" card | 2 | — |
| Picker, photos + videos mixed, ~12 items, Add | ~13 | Picking dominates. Fix: the multi-photo share-into door (select in Gallery or Google Photos, Share → Postique), where their own gallery's select tools work. |
| The engine sets the order by capture time, picks the best moment of each video, and cuts on the beat | 0 | 12 videos on a ₹10K phone → poster previews, ≤2 playing, "We used 6 of your videos; tap to swap". |
| Music: keep Postique's, or **"No music, I'll add a song in Instagram"** | 0–1 | **Real stuck point:** students add trending audio inside Instagram, so our beat cuts won't match it (**I**). Offer the no-music export with cuts on a steady 120 BPM grid, and say so. |
| Share → Reel | 2 | — |
| **Total** | **≈18–20 (≈7 with share-into)**, ≈60 s, most of it picking | |

### 5.4 Nano creator (@riya.wears), barter Collab with Neel Threads (Me side)
| Step | Taps | Stuck → fix |
|---|---|---|
| Me → "Brand deal" chip → One-thing Reel | 2 | Today she'd have to go to Shop → fixed by Brand deal on Me. |
| Pick 2 clips of her wearing the dupatta + 3 photos | ~7 | **Her face clips:** video slots solve the §12 failure ("creators wanted their face"). |
| Look → Brand deal: Free gift, @neel.threads (typed once, then a recent chip) | 3 + typing | The ASCI label locks on every frame; the copy says why in one line. Paid deals: a note says to also turn on Instagram's own Paid partnership tool (**I**, ASCI expects platform tools where they exist). |
| Share → Reel (the caption starts "Free gift · @neel.threads") | 2 | **Decide one caption rule** (the Design DA flagged "Ad ·" vs "Free gift ·"). Recommend: label word = what she picked (Free gift / Paid partnership / Ad), then the brand. |
| **Total** | **≈14 + typing, ≈50 s** | |

---

## 6. Attack on the lead's text-editing decision (no zoom)
**Measured today** (dev server, keyboard simulated by shrinking the viewport; Words open; the `.v2-stage` height minus the 48 px slide-chip row):
| Phone | Keyboard | Room for the card | 4:5 slide at normal scale | 9:16 story at normal scale |
|---|---|---|---|---|
| 390×844 | 330 px | ≈288 px | ≈216 px wide (0.20×) | ≈186 px wide (0.17×) |
| 360×800 | 290 px | ≈284 px | ≈213 px wide | ≈182 px wide |
| **360×640** | 290 px | **≈124 px** | **≈96 px wide (0.09×)** | **≈96 px wide** |
A 26 px line (the template minimum) renders 2.3–5 px tall at those scales.

**Verdict: keep no-zoom.** Today's zoom crops so hard that the user loses where they are: the "2026" carousel shot showed the word plus an empty grey band.
It also re-centres when the box moves, which reads as rough. But "outline + soft pointer" alone **can't be read** on a cheap phone, so three conditions:
1. **The input carries the reading** (W5):
   - the text shown in the template's own font, live
   - a label "Price · line 2 of 3 on slide 1"
   - a **fit meter** ("Fits ✓" / "Shrinking 12%" from fitLines), because nobody can judge fit on a 96 px card
2. **Hide the slide-chip row and the sheet title while the keyboard is up** (+48 px → the 360×640 card grows ≈96 → ≈134 px wide).
   - Keep ‹ › to step lines; stepping to a line on another slide springs the strip there.
3. **No motion while typing.** The strip scrolls to the slide once when a line is chosen, never per keystroke. The outline follows reflow with the --fast ease.
   - Optional, cheap: a long-press on the card while typing shows it full-size for as long as the finger stays down.
   - Test on qa/editor-shots.mjs's 360×640 keyboard shot before merge.

---

## 7. Pre-mortem: "June 2027, the effortless plan failed. Why?"
| Failure story | Fix in this plan |
|---|---|
| **Setup was too light**: with no logo, posts looked generic, and the aha felt weak. | Their 3 photos and a well-chosen colour carry the aha. The initial mark is designed (serif initial on the brand tint), not a placeholder. The logo row appears on day 2–3. Measure: share rate of no-logo vs logo kits in the pilot. |
| **Asks piled up**: number, handle, city, offer chips all over the first posts. | Max **one** ask per screen. Asks live in the Share sheet or under the post, never on the post art. An empty fact collapses its slot. Each fact is asked once; "Not now" waits 7 days. |
| **Owners felt "controlled" = boxed in** and asked for free move and resize. | Presets show their result as thumbnails. Collect "I wanted…" from the pilot. Add a preset only if 3+ shops ask for the same thing. Never free drag. |
| **Video exports hung on ₹10K phones**, and reviews said "video dalte hi hang". | Decode only the window, cap playing slots, poster fallback, a time estimate, a clear refusal for undecodable sources. Video in static templates waits for R2. |
| **The Me side stagnated** because Shop work ate the roadmap. | The twins table + the ≥2/≥2 release rule + per-side counters. The lead checks it at each drop. |
| **Status went to the wrong WhatsApp** (personal instead of Business). | One-time choice when both are installed. Shown on the big button ("WhatsApp Business · Status"). |
| **Share-into opened a chooser**, and people froze. | Only 3 options, each already rendered in their look; the first one is today's job. "More templates" is secondary. |
| **No-zoom text was unreadable** on small phones, and people typed into the wrong line. | The 3 conditions in §6, tested at 360×640. |
| **The guessed kind of shop was wrong** ("Threads & Bakes"), and the copy said "Order now" for a salon. | The guess is a visible, changeable chip. Copy differences by kind are limited to the CTA verb (Order / Book / Shop) and the chip order. |

---

## 8. Owner questions (≤4, each with a recommendation)
1. **Setup = name + photos only.** Everything else (number, which WhatsApp, logo, handle, city) is asked once, at the moment it shows. Colour comes from their photos.
   *Recommend: yes.* 7 taps / ≈25 s instead of 13–14 taps / ≈60–75 s, and the aha comes as fast. (W1–W3)
2. **Tabs "Me · Shop"; "Brand deal" on any template; ≥2 Me + ≥2 Shop per drop; a Me twin for each Shop template.**
   *Recommend: yes.* It keeps creators and students first-class without a second effort stream. "Business" (D-063) becomes "Shop/दुकान", which is clearer for sellers and doesn't exclude creators. (W8, W9)
3. **Add "Share → Postique" (photo-first door) to R1 for both sides.**
   *Recommend: yes.* It is the lowest-effort daily path (4 taps from the Gallery). Cost: an Android share-intent shim + the PWA share_target + intake wiring, about 2–3 builder days (**I**). (W7)
4. **Video in slots: R1 = Reel templates only; static templates turn into moving posts in R2.** In R1: auto best moment, a fixed-length drag window, and one sound row.
   *Recommend: yes.* The whole mixed-media UX ships where it matters most (Reels), without doubling every static template's export and QA. (W6)

Lead's no-zoom decision: confirmed, with the 3 conditions in §6. That is the lead's call, not an owner question.

## Wireframes (390×844, rough, `docs/team/mockups/business/ux/`)
`00-board.png` (all) · `01-first-run-name` · `02-photos-then-feed` · `03-ask-at-share` · `04-look-knobs` · `05-words-no-zoom` · `06-video-slot` · `07-share-into-postique` · `08-home-me-side` · `09-brand-deal`.
They are grey-box wireframes in the app's dark tokens; the post art is a placeholder, not design. Rebuild: render `src/wire.html` in headless Chromium and screenshot each `#w1…#w9`.
