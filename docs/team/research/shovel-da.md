# Plan DA: "the shovel" (Postique for people who sell on Instagram and WhatsApp)

Status: Plan DA for lead #13, 2026-12-19, rounds 1 and 2 · Branch: da/shovel · Attacks the lead's first draft ("say what you're posting, get a pro post in every format in ~60 s").
Method: read START, NOW, market-2026-12, scout ledger, decisions (D-001, D-004/D-042, D-040, D-059), design-system, backlog, studies A (template factory) and B (Reels), homeSplit.ts, catalogue/tips templates.
Fresh web research on 2026-12-19, done by two helper agents plus my own checks:
- Play Store listings for 14+ apps, and about 6,700 recent reviews from the IN store, with the one- and two-star ones classified by keyword.
- Meta, Canva, Jio and Instagram primary pages.
Each claim is marked **V** (verified from a source) or **I** (my inference). Numbers without a source are not used.

---

## TL;DR (final, after round 2)
1. **Brand kits are not new in India.** Logo-on-post apps already have tens of millions of installs: Brands.live 1Cr+, Kaagaz 1Cr+, AdBanao 10L+ (all checked on Play). People pay ₹199/mo or ₹2–5K a year for them. **None of them sell taste.** Canva Pro has been free with a ₹399 Jio recharge since 16 Sep 2026 (checked on Jio's site). So resize and background removal don't set us apart. Speed, cheap-phone performance and honest pricing do.
2. **Who R1 is for:** owner-run aesthetic shops (bakers, boutiques/jewellery, beauty) selling on Instagram and Status. Nano creators come in through a **Collab look** that puts an ASCI-style disclosure label on brand-deal posts (§8).
3. **Positioning:** "Look like a big brand. Post in 15 seconds." The 10x moment: right after setup, the whole feed shows *your* logo, colours and products. Then a filled-in **Today** post each morning: 5 taps and about 15–20 s to Status, including a fresh photo (§10).
4. **R1 MUST:**
   - Kit (shop or creator) with Recent/Star photos
   - Business feed
   - **8 templates, 3 of them beat Reels** (Product Reel, Before/after, Offer) with music that is safe for business accounts
   - Share by target, with a ready caption
   - Today
5. **Design:** one system (6-column grid, 72 px margins, an Instrument Serif/Tiro + Inter Tight/Mukta scale, colour taken from the logo, "one loud thing per slide"). An **ugly-photo kit** so a bedsheet photo still looks good. A brief for each of the 8 templates, and 3 reference brands per vertical (§9).
6. **Cut:**
   - the job gate screen
   - 4 formats per template (now 4:5 plus an automatic Status version)
   - the weekly planner and the words wizard
   - "on-device AI later"
   - the curated product shelf (replaced by Recent, Star and "today's photo")
7. **Fix:** no Postique watermark on kit posts. Instagram's guidance says watermarked Reels aren't recommended (checked on Instagram's creator site).
8. **Proof:** a pilot of 15 shops and 5 creators. It passes if at least 60% share 3+ posts in week 2 and the median open→share is under 20 s. It fails if under 30% do. Owner questions are in §13.
9. Round 1 (§1–6) is kept for the reasoning. **§7–13 (round 2) win where they differ.**

---

## 1. Attack on the draft

### 1.1 Who is the user? Segment by segment
| Segment | What they post | What they use today (V where cited) | Would they switch? | Fit with template-only (D-001) |
|---|---|---|---|---|
| **Home sellers on IG/WA** (sarees, jewellery, cakes, pickles) | 5–10 products a day to Status, plus "new stock", "sold out" and prices | Raw phone photos. Meesho tells resellers to post 5–10 products a day to Status; about 70% of its resellers are women (V, Meesho). Poster apps for festivals | **Their baseline is posting the raw photo, which takes 0 seconds.** We are slower than that, so we must make the post visibly better and almost as fast | Good, if the frames make bad photos look good |
| **Aesthetic owner-run shops** (bakers, boutiques, salons/MUA/mehendi, cafés, handmade) | Product and new-in posts, offers, price lists or menus, reviews, before/after, festival posts | Canva (now often free through Jio), Edits for video, poster apps for festivals (V for the apps; I for the mix) | **Yes, the most likely to switch.** They care how they look, which poster apps fail. They post daily, which Canva makes slow on a phone | **Best.** They want "done for me, but tasteful" |
| Local service businesses that aren't about looks (coaching, clinics, real estate, LIC agents, kirana) | Greetings, Good-morning posts, fee/batch details | Poster apps (Brands.live, AdBanao, DigitalPost; also political posters) (V) | Weak. They are happy with loud and cheap, and they want 365 greetings a year | Good fit, but we'd be fighting incumbents on their own turf |
| D2C brands (with a designer or agency) | Campaign carousels, UGC, ads | Figma, Canva teams, agencies | No. They want their own design system, not ours | Poor |
| Creators doing paid promos | Talking-head Reels, Stories with link stickers | Edits (100M+ installs, 4K, no watermark, Devanagari fonts, V), InShot | No. Their deliverable is a video of themselves, and Edits owns that | Poor |
| Teaching creators | Text carousels (tips, myth vs fact) | Canva | Maybe. The Tips template already serves them | Good (type-led) |
| Agencies and freelancers making posts for clients | 12–30 posts a month per client (upGrowth estimates ₹500–3,000 per static post and ₹1,500–5,000 per carousel, I: vendor estimate) | Canva Pro or Teams | Only for speed. They need several kits | LATER (several kits = a natural paid tier) |

**The draft's pick, "small sellers + teaching creators", is two segments with different jobs.** One is a trust-and-orders problem. The other is a saves-and-followers problem. Pick one. §4.1 makes the case for aesthetic owner-run shops.

### 1.2 The draft item by item
| # | Draft item | Verdict | Why |
|---|---|---|---|
| Promise | "Every format in ~60 s" | **Wrong target** | For a daily seller, 60 s × 5 posts is too slow next to posting a raw photo. The 60 s belongs to the one-time setup. A daily post must take ~15 s. |
| 1 | First screen asks "What do you want to post?" with 6 jobs | **Wrong UX** | A gate question adds a tap and an abstract choice before any design shows. People choose by seeing: every top app (Instagram, Pinterest, Canva) opens on a visual feed. Put the jobs in **chips above a feed**, not in a question. "Life (personal)" doesn't belong in a seller's job list: it is the Personal side. |
| 2 | Brand kit set once | **Right, but table stakes** | Poster apps already do it (V). It is the cost of entry, not the 10x. The 10x is what the kit makes *visible*: your products and your look in every card (§4.3). Add **shop photos** (a shelf of 3–12 product photos kept on the device) and **colour taken from the logo**, so setup has no colour-theory step. |
| 3 | One post → every format | **Me-too and expensive** | Canva resize is in Pro and Pro Lite, and free for many Jio users (V). Our templates are hand-drawn per format, so 4 formats means 4× the design work for every template. Reduce it to **2 canvases**: 4:5 feed, and 9:16 (Story, Status, Reel, Short all share it, differing only in safe zones and motion). Make the 9:16 a **generic automatic "Status version"** of any 4:5 shop post (one engine feature, not N designs). |
| 4 | Words: 2–3 questions → hook, value and CTA slides; phrase banks; on-device AI later | **Half right** | A question wizard is another flow. Sellers already have *data*: product, price, offer %, end date, delivery cities. Use typed **fields**, plus a ↻ on each line that cycles through phrase-bank lines (En, Hinglish, Hindi). Drop "on-device AI later": the Gemini Nano Prompt API runs only on a list of flagships (Pixel 9/10, Galaxy S25/S26, vivo X200/X300 and so on) and was still alpha in late 2025 (V, Google). That doesn't reach a ₹12K phone in 2027. |
| 5 | On-device background removal | **Needed, but me-too, and not R1** | It is India's most-used AI design feature (V, Canva). Canva Pro Lite and Jio users already have it (V). Right engine: **ML Kit Subject Segmentation** (Android, on device, about 200 KB added to the app, model through Play services, still beta, V). R1 should instead use **frames that hide bad backgrounds** (arch crop, soft tinted mat, blurred fill). Make it R2 and native. Note: the popular web library @imgly/background-removal is AGPL as far as I know (I: check before use). |
| 6 | Weekly plan (Mon tip / Wed product / Fri review) + occasions | **Me-too planner** | Planner apps fail with solo sellers because their rhythm is driven by stock and festivals, not weekdays (I). Keep the occasion engine and fold the rhythm into a single **"Today" post** that is already filled in (§4.2 M5). |
| 7 | Fewer, brand-grade designs; template factory | **Right** | This is the only real moat against poster apps (100,000+ "templates", V). It needs the factory (study A) to keep the pace. Brands.live's "1,00,000 templates" is a weakness: users complain about repeated designs (V, AdBanao reviews). |
| Not doing | "No uploads of photos" | **Unclear wording** | Users add photos from the gallery. D-004 means nothing *leaves* the phone. Say "nothing uploaded to us". |
| Metrics | % of users saving ≥3 a week | **Can't be measured under D-042** | The only upload is anonymous {template id, UTC day} counts, with no device id (D-042). A per-user weekly rate needs either a pilot panel or a small amendment (owner question 4). |
| Order | Study → R1 → R2 → R3 | **Missing distribution and money** | No plan for how a seller *finds* Postique, and no answer on price. Poster apps earn ₹2–5K a year per shop (V), and their top complaint is autopay traps (V). |

### 1.3 What the draft is missing
1. **The caption.** Every post needs one. Sellers type price, CTA, number and hashtags by hand every time (I). Building it from the template's own fields (product, price, CTA, WhatsApp number, city hashtags) is cheap, stays within template-only, and saves the most typing.
2. **Share targets, not formats.** The user thinks "put this on Status", not "export 1080×1920". B-038 says we share only through the generic chooser and have no file-size guard. Status video now allows 90 s (V, WhatsApp FAQ), so length is no longer a limit, but size and quality are. "Quality drops after Instagram upload" is a top InShot, Picsart and VN complaint (V).
3. **The jobs Indian sellers actually do every week:** price list or menu, restock / last-few / sold-out, customer-review screenshots (proof), "how to order" (UPI, COD, delivery cities), product codes in a grid ("reply with #12"). None of these are in the draft's job list (I from seller behaviour; Meesho's Status guide, V).
4. **Watermark.** Postique exports have a watermark by default (`Editor.tsx`, `watermark: true`). Instagram lists "no watermarks" among its recommendation criteria, and Mosseri says your own logo is fine (V). For a business post, a third-party watermark is both a reach penalty and a reason to uninstall. It is also the most common complaint about KineMaster and DigitalPost (V).
5. **Music that is safe for business accounts.** Instagram says some business accounts can't use the music library (V, Help Center). Postique's own beats (D-052) could be a real advantage for shop Reels and Status videos, if their licence allows commercial use. **The lead must check this before any claim.**
6. **The Instagram grid crop.** Since Jan 2025 the profile grid shows 3:4 and centre-crops 4:5 posts and 9:16 Reel covers (V). Rule: the cover's key content sits in the central 3:4. For a Reel cover that is the central 1440 of 1920 px.
7. **Distribution.** Poster apps grow through Play search, WhatsApp forwards and YouTube (I). We need ASO for "business post maker", "price list maker", "status maker for shop" in English and Hindi, plus a 20-seller pilot.
8. **Money.** Not in the draft. The evidence says people pay (₹199/mo, ₹2–5K/yr, V) and hate surprise paywalls (the #1 complaint across Hypic, Picsart, Photoroom and Canva, V).
9. **Retention trigger.** "Notifications" alone is generic. The trigger that works is a *finished* post waiting for you, which is what poster apps send daily (V: their whole product).

### 1.4 Where "hell of simplicity" clashes with the draft
- 6 jobs × 3–5 designs × 4 formats × 3 languages, plus a wizard, a planner and background removal, makes a dozen screens. Simplicity means **one feed, chips, a filled-in post, Share.**
- A question before the first design (the gate) is the opposite of "output first".
- Separate steps for "brand kit", "words" and "format" are three modes. Simplicity means the kit is applied silently, the words are already filled, and the format is chosen at Share.

---

## 2. Evidence (verified unless marked I)

### 2.1 Market and behaviour (India)
- India has more than 65M SMBs, about 5M of which sell online (Meta–Bain, May 2024, via [TechCrunch 2024-09-12](https://techcrunch.com/2024/09/12/whatsapp-brings-meta-verified-customized-messages-to-small-businesses-in-india)).
- 97% of 10,000+ retail MSMEs use WhatsApp or WhatsApp Business (PayNearby, via [Entrepreneur 2024-06-26](https://india.entrepreneur.com/?p=10250)).
- 92% of businesses on Meta in India are MSMEs ([Meta 2025-12-15](https://about.fb.com/news/2025/12/92-of-businesses-using-meta-platforms-in-india-are-msmes/), no method given).
- 91% of online adults chat with a business every week (Kantar 2025, cited by Meta; original not seen).
- Reels in India (Meta-commissioned Ipsos):
  - 2025-09: 95% watch Reels daily, and 80% discover new brands on Meta.
  - 2026-06: 81% product discovery and 47% purchase influence. Beauty and fashion are the top genres at 52% each ([Meta 2026-06](https://about.fb.com/news/2026/06/reels-is-shaping-indias-video-first-future-across-gen-z-women-bharat/)).
  - Beauty and fashion are exactly our target segment.
- Meesho's seller guide: post 5–10 products a day to Status, for daily deals, limited stock and offers. About 70% of resellers are women ([Meesho](https://meesho.com/business-academy/blog/article/when-to-use-whatsapp-status-updates), undated).
- WhatsApp Status video can be up to 90 s ([WhatsApp FAQ](https://faq.whatsapp.com/823886715479103/)). Ads in Status started rolling out in India in Sep 2025 ([Meta 2025-09](https://about.fb.com/news/2025/09/bringing-new-tools-to-help-businesses-boost-engagement-customer-support-and-discoverability/)).
- Business AI on WhatsApp launched in India on 2026-05-14 (catalog Q&A, bookings; [Meta 2026-05](https://about.fb.com/news/2026/05/introducing-business-ai-on-whatsapp-for-small-businesses-in-india/)). Meta is automating the *chat*. The *post* is still manual.
- **Not found:** how often small businesses post, a count of sellers using Status, India-only carousel vs Reel data, data on price-list posts.

### 2.2 What ranks on Instagram (2025–2026)
- Top ranking signals are watch time, likes and sends, and sends weigh more for reach to non-followers (Mosseri, [SMT 2025-01-22](https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/)). (I) Price lists, offers and "how to order" posts are forwardable, so they get sends.
- Skip rate (the share of views that skip within the first 3 s) replaced view rate in Reels insights ([Meta dev blog 2025-12-03](https://developers.facebook.com/blog/post/2025/12/03/instragram-api-updates/)). Mosseri advises on-screen text in the first seconds ([Inman 2025-03-07](https://www.inman.com/2025/03/07/head-of-instagram-reveals-secrets-to-social-media-success/)).
- Adding music to photo and carousel posts makes them eligible for the Reels tab, and Instagram may show a carousel again on its next slide (Mosseri, same source; secondhand).
- Originality rules extended to photos and carousels on 2026-04-30. Adding a border, watermark or credit to someone else's work doesn't make it original ([Instagram Creators](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)).
  - (I) Sellers' own photos inside our frames are original.
  - The risk is *visual* sameness, not a ranking penalty.
- No watermarks is a recommendation criterion. Your own logo is OK ([SMT 2024-10-23](https://www.socialmediatoday.com/news/instagram-clarifies-that-including-your-own-logo-on-a-reel-is-ok/730852/)).
- The profile grid has been 3:4 since Jan 2025 ([Business Today 2025-01-21](https://www.businesstoday.in/technology/news/story/instagram-now-lets-users-upload-3-minute-reels-new-grid-layout-coming-soon-461527-2025-01-21)).
- Format data (global, brand accounts): Reels reach about 29–36% more people, while carousels get more engagement and saves (Metricool 2026; Buffer; and our market-2026-12.md).

### 2.3 What users complain about (Play Store, IN store, Oct–Dec 2026)
Keyword hits per 300 one- and two-star reviews. These are lower bounds, and the country filter is not exact.

| Theme | Where | Example (date) |
|---|---|---|
| Paywall appears after you start; things that were free get locked | Hypic 152, Picsart 118, Photoroom 85, Canva 33 | "bakwas app khud se edit karna padta hai paise leke" (Canva, 2026-12-17) |
| Autopay and trial traps | Kaagaz, AdBanao, DigitalPost, Brands.live, Canva, Photoroom | "stealing money in Autopay" (Kaagaz, 2026-12-12) |
| Lag, hangs, stuck exports | Every editor app (Adobe Express 55, VN 24, Canva 18, Edits 18…) | "video dalte hi video hang kr jati hai" (InShot, 2026-12-02) |
| Quality drops on Instagram | InShot 20, Picsart 29, VN 15 | "Instagram pe daalne ke baad quality kharab ho jaati hai" (InShot, 2026-11-28) |
| App size and data use | VN 411 MB, Adobe Express | "size big hai please 100mb tak karo" (VN, 2026-12-13) |
| Too complex | VN, Adobe Express, Canva | "option itni jyada hai ki naya user to usmein dhundhta Hi rahega" (VN, 2026-12-16) |
| Same designs repeated | AdBanao | "vahi repeat karke show karte rehte hai… I'm premium" (2026-01-02) |
| Blurry posts, logo can't be moved | Festival Post, Kaagaz | "post become very Blurred" (2026-02-26); "can not able to put [logo] where we want" (2026-08-15) |
| Watermark | KineMaster, DigitalPost | "water mark covers the whole Page" (DigitalPost, 2024-10-31) |

(I) Every one of these is a strength Postique already has or can promise cheaply:
- **template-only** (no complexity)
- **on device and small** (no lag from cloud round-trips)
- **sharp exports** (export.ts already keeps full size)
- **no third-party watermark**
- **honest pricing**

---

## 3. Competitor teardown: where each is weak for an Indian seller on a cheap Android phone
| Player | What it does for these jobs (V) | Weak spot we can own |
|---|---|---|
| **Brands.live / Kaagaz / AdBanao / Festival Post / DigitalPost / BrandFlex** (10M, 10M, 4.7M, 7.7M, 2.4M, 1.8M installs) | Name, logo, number and address footer on 1,00,000+ festival and business designs. Videos, multiple languages. Brands.live auto-posts 7 days ahead; AdBanao offers jingles, QR review posters and 97 industry segments. ₹199/mo; ₹2,249–4,499/yr | (I) The designs are loud and generic, and every shop in town posts the same one. Greeting-first, product-last: your *product* is rarely the hero. Autopay complaints (V). The look is wrong for aesthetic brands. |
| **Canva** (500M+ installs; Pro ₹4,000/yr; Pro Lite ₹1,590/yr with resize and background removal; free with Jio ₹399 since Sep 2026) | Everything: brand kit (free plan: 1 palette of 3 colours), resize, background removal, AI, Indic languages, 20,000+ "Indian" templates | Free editing is too slow for 5 posts a day. Lag on cheap phones (V). "Too hard to edit" (V). Nothing prepares today's post for you. |
| **Instagram Edits** (100M+, free, 4K, no watermark, Devanagari fonts; Edits Plus ₹209/mo) | Video editing, captions, (templates in 6 Western markets; **India not confirmed**) | Built for creators filming themselves. No brand kit, price list or catalogue. We should not fight it on talking-head video. |
| **Instagram Reels "Use template"** | Copy a Reel's cuts and music (needs 3+ clips) | Uses trending audio that business accounts may not be able to use (V). No branding. |
| **WhatsApp Business** (catalog, Status, Business AI, QR pay) | Lists products and answers chats | Gives you no *designed* post. The catalog is a list, not marketing. |
| **Photoroom / Pixelcut / Picsart** (182M / 19M / 1B installs; Photoroom ₹299/mo) | Product cut-outs, shopping templates | Paywall complaints (Photoroom 85, Picsart 118 per 300). Product shots only, no weekly job flow, no Status rhythm. |
| **Meesho, Dukaan, Shiprocket, Shopify** | Catalogue sharing; Dukaan's post maker last updated Jul 2024 | No real post maker. |

**The gap (I, from the above):** nobody offers **tasteful, product-led posts that are ready every day, with your brand already in them, made in seconds on a cheap phone, on honest terms.** Poster apps have the habit but not the taste. Canva has the taste but is slow and not daily. Meta has the channel but not the design. That gap is Postique's shovel.

---

## 4. The stronger plan

### 4.1 Positioning and first segment
- **Line (English):** "Look like a big brand. Post in 15 seconds."
- **Line (Hindi):** "बड़े ब्रांड जैसा लुक, 15 सेकंड में पोस्ट।"
- **Promise:** Elegant posts for your shop. Your name, your products and your colours are in every one, a new post is ready every day, and nothing leaves your phone.
- **First segment:** owner-run aesthetic shops that sell over Instagram and WhatsApp Status. Design the R1 sample sets for three verticals:
  1. **Home bakers / cloud kitchens**
  2. **Boutiques and jewellery** (including Meesho-style home sellers)
  3. **Beauty: salon, makeup artist, mehendi, nails**

  Why these three:
  - Beauty and fashion are the top Reels genres in India (V).
  - They post product and before/after photos daily (I).
  - Their identity is how they look, so elegance has value to them (I).
  - The owner's own taste verdict is "we need elegant designs" (scout ledger).
- **Not R1:** coaching, clinics, real estate and political posters (poster-app turf), D2C brands, agencies, paid-promo creators.
- **Kept:** Personal stays as it is and keeps getting seasonal scout ideas. Teaching creators keep Tips.

### 4.2 R1 scope (round 1; MUST replaced by §11)
**MUST (5)**
1. **M1 Shop kit, on the device only (D-004).**
   - Shop name, logo (optional, from the gallery), brand colour (taken from the logo, with 4 alternative swatches), WhatsApp number, @handle, city, and post language (English / Hinglish / Hindi).
   - **Shop shelf:** 3–12 product photos remembered on the device and used to fill templates.
   - The kit fills matching template fields (`brand`, `phone`, `handle`, `city`), sets the accent, and swaps the Postique watermark for the user's logo or name.
   - Editable from one Settings row.
2. **M2 Shop feed.**
   - Home's Creator side becomes **Shop** (owner question 2). Its cards render **live with the user's kit and shelf photos**, so the feed is "your posts", not "templates".
   - Job chips: *Today · New in · Offers · Prices · Reviews · Restock · Festivals · Tips*.
   - No gate question. On first run there is a single choice, "For me / For my shop", which sets the side (the existing readSide).
3. **M3 Eight shop templates** (designs in §4.4).
   - Each is drawn once in its natural format.
   - Every 4:5 one also gets an **automatic Status/Story version**: one engine adapter places the post card inside the 9:16 safe area on a brand-colour ground, with the shop name at the top and a CTA pill at the bottom (Status safe zones from safezones.ts).
   - The Status version has a 6–8 s gentle motion loop, using a Postique beat only if the licence allows commercial use.
   - Cover rule: key content inside the central 3:4, for the profile grid.
4. **M4 Share sheet with targets.**
   - Rows: **WhatsApp Status · Instagram post · Instagram Story · Save to phone**. Each exports the right canvas.
   - **A ready caption is copied to the clipboard.** It is built from fields (product, price, CTA, the WhatsApp number as wa.me for WhatsApp and "DM 'ORDER'" for Instagram, and 5 hashtags from city + category), in the post's language.
   - Includes the B-038 file-size guard and a direct share to WhatsApp.
5. **M5 "Today" post.**
   - Each morning one card at the top of Shop is already filled with the kit and shelf. It rotates:
     - occasions from the existing festive and date-copy logic
     - a light rhythm: New in → Offer → Review → Restock → Prices
   - Optional notification at a time the user picks, at most 3 a week: "Your Friday offer post is ready". Built on the drafts R2 notifications.
   - Tap → editor (already filled) → Share → Status = 3 taps.

**SHOULD**
- Phrase banks with a ↻ per line: 3–5 lines per field per job, in English, Hinglish and Hindi.
- Product codes on the grid template ("#12 · ₹899"), so customers can reply with a code.
- A blur box for review screenshots, with automatic cropping of the WhatsApp header (name and number).
- Real seller-quality sample photos for QA (dark, cluttered, shot on a budget phone), not stock.
- Hindi Play listing and ASO keywords.

**LATER**
- Background removal: native ML Kit Subject Segmentation (R2).
- Several kits (agencies; natural Pro).
- Reels with the Reels-study motion grammar for shops.
- Reels made from video clips.
- More verticals (coaching, clinics).
- A paid tier (owner question 3).
- A reseller loop ("make this yours with your number").
- On-device LLM, when Gemini Nano reaches mid-range phones (2028+, I).

**Rejected from the draft:** the job gate screen; 4 formats per template; the weekly planner; the words wizard; "Life" as a shop job.

### 4.3 First screens in words, with tap counts
1. **First open** (new install): Home with a card at the top, "Who's this for? **For me · For my shop**". 1 tap. "For me" leaves today's Personal Home as it is.
2. **Shop setup** ("Make it yours", one sheet, can be skipped at every step, about 60 s):
   - shop name (keyboard already open)
   - Add logo (gallery, optional; the colour is set automatically and 4 swatches appear)
   - WhatsApp number (optional)
   - Add 3+ product photos (multi-pick)
   - Done

   About 6–8 taps plus typing.
3. **The aha:** the Shop feed redraws, and every card now shows *their* name, logo, colour and products. The "Today" card sits at the top.
4. **Daily use:** notification or Home → Today card → editor (filled in) → **Share** → WhatsApp Status. 3 taps, under 15 s.
5. **A new post:** chip (e.g. Prices) → card → editor (photos from the shelf, tap a slot to swap; words filled in, ↻ to cycle) → Share → target. 4–6 taps.

### 4.4 Templates, described for a designer (round 1 table; R1 set and briefs replaced by §9)
Two type pairs, both from design-system.md:
- **Editorial:** Instrument Serif / Tiro Devanagari Hindi, with Inter Tight / Mukta.
- **Poster:** Anton / Khand, used sparingly.

Grounds are the kit colour, softened. Every template works in Hindi.

| # | Job | Format | Hook (frame 0 / slide 1) | Slides / layout | Motion (Status/Reel version) | Type |
|---|---|---|---|---|---|---|
| 1 | **New in** | 4:5 carousel, 3–6 slides | The product sits large in an arch, on a mat in a soft tint of the brand colour. Big serif name, then a ₹ price pill | 2–4 detail slides reframe the *same* photo wide → mid → close (Reels study "one photo, many shots"). Last slide: "How to order" with 3 steps and the number | Slow push-in. The name writes on. The price pill pops on a downbeat | Serif display, sans details |
| 2 | **Price list / Menu / Rate card** | 4:5 + 9:16, 1–3 slides | Shop name as a masthead with a thin rule and "Prices · Dec" (date-aware) | 6–12 rows: item ... dotted leader ... ₹ in tabular numbers, up to 3 section heads. An optional photo strip at the top. The list is **saved in the kit** for reuse | Rows rise in a stagger of 40 ms. No beat | Editorial |
| 3 | **Offer** | 9:16 first, plus 4:5 | A huge "20% off" or "₹499" set in serif with a hairline frame. Not shouty | Product photo in a circle or arch. "Ends Sunday" comes from the date (datecopy.ts). CTA pill | The number rolls up to its value. A soft sheen crosses the frame once | Serif numerals |
| 4 | **Customer love** (reviews) | 4:5 carousel + Status | "Kind words ♡ from Pune". Quote marks in brand colour | 1–4 review screenshots, cropped to the chat bubbles and set on paper cards with a soft shadow. The header is cropped away, and a blur box is available. A counter reads "12 orders this week" (editable) | Cards drop and settle one per beat | Hand (Caveat/Kalam) for the header, sans for the counter |
| 5 | **Restock / Last few / Sold out** | 9:16 (Status) | A full-bleed product photo with a stamp-style roundel: "BACK IN STOCK", "ONLY 3 LEFT" or "SOLD OUT, thank you" | 1 slide. One field switches the variant | The stamp lands with a small overshoot (spring). A 1 s hold, then loop | Poster caps on the stamp, serif sub-line |
| 6 | **This week's drops** (catalogue grid) | 9:16 + 4:5 | "This week" masthead | A 4- or 6-cell grid. Each cell has a code and price tag ("#12 · ₹899"). Footer: "Reply with the code" | Cells fade in, in reading order | Mono codes, serif masthead |
| 7 | **Before / after** (rework of w1-beforeafter) | 4:5 + 9:16 Reel | A split frame with a "Before" and an "After" tag | Slide 2 is the full "after" plus the service name and price | A wipe line sweeps on the beat to reveal "after" | Sans tags |
| 8 | **Festival + order** (rework of w1-festive) | 4:5 + Status | An elegant occasion motif (jharokha, diya, kite) **with your product** inside it | Greeting line, then "Rakhi orders open till 8 Aug" (date-aware), then the number | Motif shimmer; the greeting writes on | Classic/Editorial plus Devanagari |
| 9 | Tips (rework of w0-tips with the kit) | 4:5 carousel | "3 ways to style a dupatta" | Numbered notes, then a last slide: "Save this · Order on WhatsApp" | — | Unbounded + Inter Tight (as today) |
| 10 | How to order (evergreen, pinned) | 4:5 + Highlight cover | "How to order" | 3 steps (DM/WhatsApp → pay by UPI or COD → delivered), delivery cities, timings | — | Editorial |
| 11 | Meet the maker | 4:5 + Reel | The founder's portrait, with "Made by hand in Jaipur since 2019" | 3 facts, a workshop photo, then a CTA | A slow Ken Burns move with a type-on on each beat | Serif |
| 12 | Event / workshop / live | 9:16 Reel | Date and time in big serif | Venue, a price pill, "DM to book" | Countdown (reuse countdown) | Serif + mono |

**R1 = #1–8.** Five are new and three are reworks of existing templates (beforeafter, festive, catalogue → #6). #9–12 are SHOULD/LATER.
Every shop template must pass the owner's test, "would a real shop post this?", on the owner's phone, using real seller-quality photos.

### 4.5 Metric that proves it
- **Primary, R1 pilot (20 sellers from the 3 verticals, recruited by the owner):**
  - At least 60% share at least 3 Postique posts in week 2.
  - The median time from open to share for a Today post is under 20 s, measured on the device in a pilot build with no upload.
  - At least 8 of the 20 say they would drop their poster app or Canva for these jobs.
- **At scale (needs owner question 4):**
  - Anonymous daily counts of shop saves by {template, job, target, kit set yes/no}.
  - Shop saves per Play Console active device per week.
  - The share of saves that come from Today.
- **Kill or rethink line:** if fewer than 30% of the pilot share 3+ posts in week 2, the problem is the segment or the wedge, not the templates. Stop and re-interview before building R2.

### 4.6 Order
1. **Week 0, mockups and pilot recruiting (≤3 days):**
   - Phone-real mockups of the 8 templates using a fake bakery, boutique and salon kit.
   - The setup and Today flow as screens.
   - The owner approves.
   - Check the beats licence for commercial use.
2. **R1 build:**
   - M1 kit and shelf + M2 Shop feed.
   - M3 templates: hand-coded now, or through the factory if study A pilots are ready. Don't block on the factory.
   - M4 Share sheet and caption + M5 Today.
3. **Pilot for 2 weeks**, then read the metric.
4. **R2:** background removal (native), phrase-bank depth, templates #9–12, the shop Reels grammar.
5. **R3:** several kits / Pro, more verticals.

---

## 5. Pre-mortem: "It's June 2027 and Shop failed. Why?" (and the fix, now in the plan)
| Failure story | Fix |
|---|---|
| Sellers' photos (dark rooms, bedsheet backgrounds) made our "elegant" templates look worse than a raw photo. | R1 frames are built to *hide* backgrounds: arch, mat, tinted blur fill. QA uses a set of ugly real-world photos, not stock. Background removal moves to R2 natively. A template that fails with ugly photos doesn't ship. |
| Setup felt like a form. Half of users skipped it, so they never saw "their" feed: no aha, gone in a day. | Every setup step is optional, and the feed changes after *each* step (name alone already personalises every card). The setup card stays at the top until the shelf has photos. |
| Today posts felt generic ("Happy Friday!"), and users muted the notifications. | Today always uses *their* products and their price list. At most 3 notifications a week, at a time they choose. One ignored notification lowers the frequency (B-034 idea). No good-morning spam. |
| We shipped 8 templates and the users of a design app wanted 80. Same look as the shop down the road. | Each template has 3 looks (type pair × ground). The kit colour and the products make every shop's version different. The factory (study A) gives a steady 2 new shop templates a month. The scout pitches shop ideas too. |
| Canva + Jio added "daily post ideas" or Brands.live released a premium pack, and we were "one more template app". | Own the wedges they handle badly: price list saved in the kit, review screenshots with auto-crop, restock stamps, product codes. Win on speed (a 3-tap Today flow) and on honest pricing. |
| No measurement (D-042), so nobody knew if Shop worked. Endless debate. | Pilot panel from day 1. Owner question 4 amends the counter. Kill line set in advance (§4.5). |
| A business account's Reel was muted for copyright because of a beat. | Check the beat licence in week 0. Ship with silent Status by default if it isn't clear. |
| The team got split across Personal seasons, music, Reels and Shop. Quality dropped everywhere. | For 6 weeks Personal gets scout-approved seasonal drops only. Builder capacity goes to Shop. The lead decides this explicitly in NOW.md. |
| Hindi-heartland sellers found English-first copy. | Language is set once in the kit. Every field has Hinglish and Hindi phrase-bank lines (rule already exists: Hindi renders in every style). |
| Nobody found the app. | Play listing in English and Hindi, ASO keywords from §1.3, a 20-seller pilot that produces real before/after posts for the listing, and one "made with Postique" line *only in the copied caption*, which the user can delete. Never on the image. |

---

## 6. Owner questions, round 1 (replaced by §13)
1. **First segment.** Make R1 for owner-run aesthetic shops (bakers, boutiques/jewellery, beauty) that sell on Instagram and WhatsApp Status. Leave coaching/clinics, D2C brands, agencies and paid-promo creators for later.
   *Recommend: yes.* They are the ones poster apps fail and Canva slows down, and they match your "elegant" taste.
2. **Creator side → Shop.** Rename Home's Creator side to **Shop**, and make its cards render with the user's kit and products (the Tips template stays for teaching creators). Personal stays as it is, with seasonal scout drops only for about 6 weeks.
   *Recommend: yes.*
3. **Watermark and money.** No Postique watermark on shop posts: the user's logo or name goes there instead. Instagram's recommendations favour posts without a watermark, and a third-party mark costs our users reach. R1 is free. Pro comes later (several kits for agencies, extra template packs, ~₹149/mo or ₹999/yr), always with a clear price and **no autopay trials**, because autopay is the #1 complaint about poster apps.
   *Recommend: yes.*
4. **Measurement.** Allow the anonymous counter (D-042) to also carry {job, share target, kit set yes/no} next to {template id, day}, still with no device id and nothing linked to a person. Also run a 20-seller pilot that you recruit, using a pilot build that times open→share on the phone.
   *Recommend: yes to both.* Without them we can't tell if Shop works.

Facts for the lead to check (not owner questions):
- Is the Postique beats licence safe for commercial and business-account use?
- What is the licence of any web background-removal library before it is used?
- Does the existing watermark toggle (`Editor.tsx`) apply per template or app-wide?

---

# Round 2 (2026-12-19, after the lead's review). Where this conflicts with round 1, round 2 wins.

## 7. Verification of the three claims everything rests on
| Claim | Verdict | Primary evidence (seen 2026-12-19) |
|---|---|---|
| A ₹399 Jio recharge gives 12 months of Canva Pro free (Sep 2026) | **VERIFIED, primary** | [jio.com/jiocanvaoffer](https://www.jio.com/jiocanvaoffer/): "Jio SIM users recharging with ₹399 on or after offer launch date … get a complimentary 12-month Canva Pro subscription (worth ₹4,000)". ₹349 and 2 GB/day plans get "Canva Pro Lite (worth ₹1,590)". Terms ([jio.com/en-in/jio-canva-offer](https://www.jio.com/en-in/jio-canva-offer/)): "The Offer Period commences on 16th September 2026" and runs for 12 months; it does not auto-renew. **Correction:** Pro Lite is sold in India *and Indonesia*, not India only. Its resize and background-remover features are only confirmed from Canva help snippets, because canva.com returns 403 to scripts. |
| Install counts and prices for Brands.live, Kaagaz and AdBanao | **VERIFIED, primary** (I read the Play pages myself, IN store) | **Brands.live:** band 1Cr+, exact count 10,402,028, 76.7K reviews, ₹90–₹5,000 per item. **Kaagaz:** 1Cr+, 10,551,888, 32.7K reviews, ₹99–₹4,750. **AdBanao:** 10L+, 4,661,425, 37.1K reviews, ₹300–₹5,000. Plans: AdBanao "Brand Booster … 1 Year … ₹3249" ([adbanao.com](https://www.adbanao.com/)). Brands.live on the App Store India: ₹199/₹399/₹499 a month, ₹2,999–₹4,499 a year ([App Store IN](https://apps.apple.com/in/app/brands.live/id1565767273)). (Tracker sites such as AppGoblin show older, lower figures; ignore them.) |
| Instagram does not recommend watermarked posts; your own logo is fine | **VERIFIED, primary** for the rule, **secondary** for the logo exception | Instagram Creators, [eligibility tips](https://creators.instagram.com/blog/instagram-recommendations-eligibility-tips-creators): "Don't post reels that contain watermarks". [Recommendations and originality, 2024-04-30](https://creators.instagram.com/blog/recommendations-and-originality): eligible content "has no visible watermarks". Logo exception: Mosseri quoted by [SMT 2024-10-23](https://www.socialmediatoday.com/news/instagram-clarifies-that-including-your-own-logo-on-a-reel-is-ok/730852/), "if it's your own logo, don't worry about it" (his original Reel not opened). |

The lead answered my two fact checks:
- **Postique beats** are our own generated songs plus CC0 samples (music/v1/CREDITS.md), so they are safe for commercial and business accounts.
- **The watermark** is stored per draft (`Editor.tsx` default true, drafts/codec.ts), so a kit can default it to off.

## 8. Video and creators: decided
**The question.** The owner said "carousels AND video templates for brands, influencers etc." Round 1 was mostly static and dropped influencers.

**Evidence**
- **Video for shops**
  - Reels reach more people than carousels: 29–36% (Metricool 2026, Buffer).
  - India: 81% discover products on Reels; beauty and fashion are the top Reels genres at 52% each (Meta/Ipsos 2026-06, V).
  - Meesho tells sellers to post daily to Status (V).
  - Some business accounts can't use Instagram's music library (V), and our beats are safe for commercial use (lead).
- **Creators**
  - 2–2.5M monetised creators ([BCG 2025-05](https://www.bcg.com/publications/2025/india-from-content-to-commerce-mapping-indias-creator-economy), V).
  - 61.1% of creators are nano (1K–10K followers), and 93.1% put Instagram first (Kofluence via Socialsamosa 2026-05, secondary).
  - Influencer spend is about ₹3,000–3,500 cr in 2025 (Kofluence, secondary). EY expects ₹3,375 cr by 2026, led by "lifestyle, fashion and beauty" (EY, V).
  - Nano Reels pay about ₹500–5,000; barter is common (Kofluence/trade press, secondary).
- **The rule nobody's tools follow: disclosure**
  - ASCI 1.2e (V, [ASCI guidelines PDF](https://www.ascionline.in/wp-content/uploads/2023/08/GUIDELINES-FOR-INFLUENCER-ADVERTISING-IN-DIGITAL-MEDIA.pdf)): for a picture or video with no text (Stories) "the disclosure label needs to be superimposed over the picture/video". For videos up to 15 s it must show for at least 3 s; for 15 s–2 min, for a third of the length.
  - Allowed labels: "Advertisement, Ad, Sponsored, Collaboration, Partnership, … Free gift". The label is in English or the language of the ad, and is never buried among hashtags.
  - **Free products and barter count** as material connections.
  - Enforcement (V, ASCI): 1,015 influencer ads investigated in FY24-25, 98% needed changes. H1 FY25-26: 1,173 processed, 98% needed changes. In personal care, 53% of violations were about disclosure.
  - The consumer ministry's 2023 rules also say the label goes on the image and in the video, not only in the description (secondary; government site down).

**Decision**
1. **Shop Reels are R1 MUST** inside M3. Three of the eight have a Reel/Status video:
   - **Product Reel** (new, §9.2)
   - **Before/after** (wipe on the beat)
   - **Offer** (animated)

   The other five get the automatic Status loop. *Why:* the beat engine is already built (B-048/B-050). Reels are where reach and discovery are. Business-safe music is something neither Instagram's own templates nor Edits can promise a business account.
2. **Creators: R1 ships a "Collab" look, not a creator product.**
   - On **Product Reel** and **New in**, a creator kit (handle, avatar, niche) plus a per-post "@brand" field turns the shop post into a brand-deal post.
   - It carries a **disclosure label that is ASCI-correct by construction:**
     - The label word is chosen from the allowed list (default "Paid partnership", or "Free gift" for barter).
     - It is in the post's language.
     - It is superimposed in a zone the app UI never covers.
     - On video it shows **for the whole length**. That is simpler than the 3 s / one-third rule and always compliant.
     - The caption's first line repeats it ("Ad · @brand"), so it is never buried.
   - *Why this and not more:*
     - Template-only can't own what a creator *is* (face, voice, talking-head clips are Edits' turf).
     - It can own the **product-led half of a deal** (barter hampers, PR boxes, beauty and fashion products) and make it **compliant without thinking**.
     - It costs one label component and kit fields.
     - It also gives the owner's "influencers" a real path into R1 without splitting the team.
3. **R2 (only if pilot creators use Collab):**
   - **Brand-deal pack:** one photo set gives a Reel + a 3-frame Story set (link-sticker zone kept free at y 1100–1400) + an "I tried it for 7 days" carousel. Shared as one bundle.
   - **Unboxing look:** box → open → product → in use → verdict.
   - **Reel cover** for each deliverable, checked against the 3:4 grid crop.
   - Video clips (Reels study Part C) when that engine lands.
4. **Not doing:** influencer marketplace, rate cards, analytics. These are other apps' jobs.


## 9. Design briefs for the R1 eight (designer level)

### 9.0 Shared system (all shop templates)
**Canvas and units.** Engine design units × 3 = export px.
- Feed post: 360×450 u = **1080×1350 px** (4:5).
- Vertical: 360×640 u = **1080×1920 px** (Story, Status, Reel).

All numbers below are px on the 1080-wide canvas.

**Grid (4:5).**
- Margins: 72 px outer (the kit's `M` = 24 u).
- Columns: 6 columns of 136 px with 24 px gutters.
- Baseline: 12 px.
- Profile-grid crop: the 3:4 crop trims 34 px from each side, so a 72 px margin is already safe.
- **Rule:** headline and product sit inside x 72–1008 and never touch the edges.

**Grid (9:16).**
- Margins: same 72 px.
- Story/Status safe band: y 250–1670 (13% top and bottom, safezones.ts).
- Reels: text inside y 230–1482, centre line x 495 (`REELS_CX`), max text width 690 (`REELS_W`), nothing from x 906 rightwards below y 730 (the button strip).
- Reel-cover grid crop: the 3:4 crop keeps y 240–1680, so the cover title sits in y 480–1200.

**Type (Latin / Devanagari), from design-system.md.**
| Role | Latin | Devanagari | Size on 1080 | Leading | Rules |
|---|---|---|---|---|---|
| Display | Instrument Serif 400 | Tiro Devanagari Hindi | 120–168 (cover), 88–110 (inner) | 0.95 (Latin) / 1.22 (Hindi) | Hindi at **0.9×** the Latin size, because matras need room. Track −1% (Latin only). Never fake-italic Hindi |
| Title | Instrument Serif 400 | Tiro Devanagari Hindi | 64–80 | 1.05 / 1.28 | Max 2 lines, then shrink to the min (fitLines) |
| Body | Inter Tight 500 | Mukta 500 | 34–40 | 1.3 / 1.45 | Max 3 lines per block |
| Label (caps) | Inter Tight 600, +12% tracking | Mukta 600, **no tracking** | 24–28 | 1.2 | Letter-spacing breaks the shirorekha, so Hindi labels are never spaced. Min text size on any canvas is **26 px** |
| Price | Inter Tight 600 tabular (`tnum`) | same (₹ and digits stay Latin) | 44–64; 120–200 on Offer | 1.0 | ₹ sits at 0.8× with a 4 px gap. Indian grouping (1,20,000) from the field as typed |
| Hand | Caveat 600 | Kalam 500 | 44–56 | 1.1 | Only Customer love uses it |

**Colour from the kit.** One brand colour **B** comes from the logo (or the user picks one). Everything else is derived on the device in OKLCH:
- **Paper** #F6F1E9.
- **Stone** #E7DFD3.
- **Ink** #1B1714 (warm near-black).
- **Ground** = B pulled to L 94–96%, chroma ≤ 0.03 (a tint), or Paper if B is grey or brown.
- **Accent** = B at full strength, with chroma clamped to ≤ 0.16 so neon logos don't scream.
- **Deep look:** ground = B darkened to L 22–28%, ink = Paper.

**One loud thing per slide:** the accent goes on exactly one element (price pill, stamp, rule or quote mark).

Contrast:
- body ≥ 7:1
- labels ≥ 4.5:1
- text on the accent is picked by `onColour`

Every template has 3 looks: **Paper** (tint ground), **Deep** (dark ground) and **Bold** (accent ground with Paper ink, only when B passes contrast).

**Ugly-photo kit (the bedsheet test).** Every photo slot uses at least two of these:
1. **Matted window.** The photo sits in an arch, rounded rect (radius 36) or circle, inside a 48 px Paper/Stone mat. The ground takes over from the bedsheet.
2. **Subject crop.** The existing focus/crop zooms 1.15–1.3× toward the subject, so the cluttered edges drop out.
3. **House grade.** 10% multiply of Ground over the photo, black point lifted to 6% (matte), white balance nudged 150 K warmer. Applied by default and switchable in Filters.
4. **Echo fill.** Behind the window, the same photo blurred 60 px at 25% over the ground. Colours match, junk disappears.
5. **Auto-mat.** If quality.ts scores a photo soft or dark, a full-bleed look switches that slot to the matted variant automatically, with a hint chip ("Framed to look sharper").
6. **Grain** at 3% over everything, so phone noise reads as texture.

**QA set.** 12 real-world "ugly" product photos are needed: bedsheet, dark kitchen, tube light, cluttered counter, hand-held, on the floor. Every shop template ships only after a contact sheet of all 12 passes the owner's eye.

**Motion grammar (Status/Reel versions).**
- `--ease-out` for entrances, `--spring` only for stamps and pills.
- Nothing moves after 0.8 s except one loop (breathe 1.5% or Ken Burns 4%).
- Frame 0 already shows the product name and price (skip-rate rule).
- The last frame equals the first frame (seamless loop).
- Beats only from Postique beats (own generated + CC0: commercial-safe, confirmed by the lead).

### 9.1 New in (carousel 4:5, 3–6 slides + Status version)
- **Cover**
  - Masthead: shop name in caps label, 26 px, y 96.
  - Arch window: x 180–900, y 200–1010 (a 720 × 810 arch with a 360 px top radius), on a Stone mat.
  - Product name in Display 140 below the arch: y 1040–1190, left-aligned at x 72, max 2 lines.
  - Price pill (accent) top-right of the name block: 56 px tall, radius 28.
  - "NEW IN" label above the arch, centred.
- **Detail slides (1–4):** the same photo reframed, wide → mid → close (Reels study "one photo, many shots"). Each has one Body line (detail field), set at x 72, y 1180. A thin 2 px accent rule is above it.
- **Last slide: How to order**
  - Three numbered rows with Display 88 numerals and Body text: "WhatsApp 98xxx · Pay by UPI or COD · Delivered in 2 days (city list)".
  - The kit logo sits at the bottom, 96 px tall.
- **Drops grid look (replaces the separate "This week's drops" template)**
  - 2×2 or 2×3 cells of 456 × 380 with 24 px gutters.
  - Each cell has a code + price tag: Mono 26 "#12", Price 44.
  - Footer: "Reply with the code".
- **Status version (generic adapter):**
  - the cover card scaled to 840 wide, centred at y 960 on Ground
  - shop name at y 300
  - CTA pill at y 1560
  - 6 s: push-in 4%, the pill pops at 0.4 s
- **Hindi:** the name sets in Tiro at 126 (0.9 × 140). Label: "नया आया".

### 9.2 Product Reel (9:16 Reel/Status, beat, 4–6 photos) *(new in round 2)*
- **Frame 0 (hook, must read with the sound off):**
  - Photo 1 in a full-height arch window: x 120–960, y 260–1400.
  - Product name in Display 150 at y 1220–1400 (2 lines max) over a bottom shade of 30% Ink, gradient over 220 px.
  - Price pill already visible.
- **Build (bars 1–2):** one shot per beat. Alternate beats reframe the same photo (wide → close at 1.35×). Each bar types on one benefit word from 3 fields ("Eggless", "Fresh daily", "1 kg ₹1,200"), in Title 72 at `REELS_CX`.
- **Drop (the first hit or downbeat of bar 3, B-048/B-050):**
  - The hero photo goes full-bleed if it passes quality; otherwise it stays in the arch.
  - The price pill springs in at 1.15×, then settles.
  - The logo appears at the top, 96 px, y 250.
- **End (last bar):**
  - It returns to the frame 0 composition (seamless loop), with a CTA line at y 1420: "Order on WhatsApp · 98xxx…" for Status, or "DM 'CAKE'" for Instagram (chosen at Share).
  - Nothing sits below y 1482 or in the right strip.
- **Ugly photos:** the arch is the default. Full-bleed only for photos that pass quality.
- **Collab look:** see §8.
- **Hindi:** the name in Tiro at 135. Benefit words in Mukta 600 at 66.

### 9.3 Price list / Menu / Rate card (4:5 + 9:16, 1–3 slides)
- **Masthead:**
  - Shop name in Display 96 centred at y 150.
  - 2 px Ink rule, 240 px wide, at y 230.
  - "Menu · December" label (date-aware) at y 270.
- **Rows** (up to 12 per slide, 3 slides = 36 items):
  - Item name in Body 38, left at x 96.
  - Dotted leader in Stone (3 px dots, 12 px apart).
  - Price at the right edge, x 984, tabular.
  - Row pitch 72.
  - An optional sub-line in Body 28 at 60% ink ("eggless available").
  - Section heads in Label 26 caps with the accent rule before them.
- **Optional photo band** at the top: 936 × 300, rounded 36, house grade.
- **The list is stored in the kit**, not in the draft:
  - Items have an on/off toggle (seasonal menus without retyping).
  - Up to 3 named lists ("Regular", "Diwali", "Party orders").
- **Status version:** the same masthead; rows at 1.1× size; 8 rows per frame; more rows → 2 frames.
- **Hindi:** item names in Mukta 500 at 38 with row pitch 80; prices stay Latin digits.

### 9.4 Offer (9:16 first + 4:5)
- **Hero:**
  - The number "20% OFF" or "₹499" in Display 200, centred, y 520–760.
  - A 2 px hairline frame inset 48 px around the whole canvas, in accent. This is the one loud thing, instead of a red burst.
- **Product:** a circle window of 560 diameter at y 820–1380 with a Paper mat of 24.
- **Copy:**
  - Title 64: "on all Rakhi hampers".
  - "Ends Sunday 18 Aug", from datecopy and the end-date field.
  - CTA pill at y 1560.
- **Motion:** the number rolls up from 0 in 0.7 s (ease-out). A sheen sweeps the frame once at 1.2 s. Then a hold.
- **Ugly photos:** circle crop + mat.
- **Hindi:** "20% छूट" in Tiro at 180.

### 9.5 Customer love (4:5 carousel 2–5 slides + Status)
- **Cover:**
  - Accent quote mark, 240 px, at the top left.
  - Header in Hand 56: "Kind words from Pune ♡" (city from the kit).
  - Counter in Label: "12 orders this week" (editable, never invented).
- **Inner slides:** 1–2 screenshots per slide.
  - Auto-crop: chat bubbles only. The top 12% of a WhatsApp/Instagram screenshot (name, number, avatar) is cut by default.
  - A blur box can be dragged onto any remaining name.
  - Each sits on a Paper card (radius 24, soft shadow), rotated −2° / +1.5°.
- **Last slide:** "Your turn? Order on WhatsApp".
- **Motion (Status):** cards drop and settle one per beat (`--spring`).
- **Privacy:** cropping happens on the device; nothing leaves the phone (D-004).
- **Hindi:** header in Kalam at 52.

### 9.6 Restock / Last few / Sold out (9:16 Status + 4:5)
- **Photo:** the product photo, full-bleed if it passes quality, else in an arch window as in 9.2.
- **Stamp:**
  - Roundel, 380 diameter, at the top right (x 700, y 320), in the accent.
  - Text set on a circle with `ringText`, in Label 30.
  - Centre word in Display 84: "BACK" / "3 LEFT" / "SOLD OUT".
- **Sub-line:** Title 64 at y 1450: "Restocked, order before it goes" or "Thank you, Pune ♡".
- **One field switches the variant.** Copy for each comes from phrase banks.
- **Motion:** the stamp lands at 1.2× with a 4° rotation and a spring to 1.0, then a 1 s hold and loop.
- **Hindi:** "वापस आ गया" / "सिर्फ़ 3 बचे" / "सब बिक गया".

### 9.7 Before / after (rework of w1-beforeafter: 4:5 carousel + 9:16 Reel)
- **4:5:**
  - Split at x 540 with a 4 px Paper divider.
  - "BEFORE" / "AFTER" labels in Label 26 on Ink pills at y 96.
  - Slide 2 is the full "after", with the service name (Title 72) and price.
- **Reel:**
  - The "before" fills the frame.
  - A vertical wipe line (4 px Paper with a 56 px knob) sweeps from left to right on the downbeat of bar 2, revealing the "after".
  - It holds through the drop, with the service + price card at y 1300.
  - The loop returns to "before".
- **Ugly photos:** both halves get the same house grade, so lighting differences between the shots read as the result, not as noise.

### 9.8 Festival + order (rework of w1-festive: 4:5 + Status)
- **Motif frame:** the existing jharokha, diya and kite motif sets, with **the product inside the motif window**.
- **Copy:**
  - Greeting in Display 110.
  - Order line in Body 38: "Rakhi orders open till 8 Aug", with the date from datecopy.
  - WhatsApp number in Label.
- **Colour:** motif lines in the accent at 2 px. Ground is the Deep look by default for evening festivals (Diwali), Paper for Holi and Rakhi.
- **Motion:** a shimmer runs along the motif line for 1.2 s; the greeting writes on.
- **Hindi:** the greeting in Tiro at 100. Ships with Hindi copy first for Hindi kits.

### 9.9 Reference looks per vertical (aim at qualities, never copy)
These descriptions are from memory of their public feeds. The designer checks the current feeds before mockups (**I**).
- **Bakers and cafés**
  - **Subko** (Mumbai coffee and bakehouse): warm film-like photos, earthy browns, small editorial type, a lot of empty space. *Take:* restraint and warmth.
  - **Bombay Sweet Shop**: confident flat colour blocks, playful illustration, the product huge. *Take:* one bold colour per post, product as hero.
  - **Le15 Patisserie**: soft pastel grounds, centred product, clean type. *Take:* tinted grounds from the brand colour.
- **Boutiques and jewellery**
  - **Nicobar**: muted natural palette, generous white space, calm sans, product on plain grounds. *Take:* calm.
  - **Suta**: handloom pastels, handwritten warmth, people in the frame. *Take:* the Hand role, used sparingly.
  - **Outhouse** (jewellery): dark grounds, dramatic light, minimal type. *Take:* the Deep look for jewellery.
- **Beauty**
  - **Kama Ayurveda**: deep heritage colours, botanical detail, serif with a metallic accent. *Take:* Deep look plus serif.
  - **Minimalist** (skincare): white, clinical sans, claims in numbers. *Take:* clarity for price lists and services.
  - **SUGAR Cosmetics**: black plus one pop colour, bold sans, energy. *Take:* the Bold look and before/after Reels.

### 9.10 Collab label (used by the Collab look)
- **Pill**
  - Label 26 caps (Mukta 600 for Hindi, no tracking).
  - Paper text on Ink at 85%, 52 px tall, radius 26.
  - Position x 72, y 262: under the Story/Status/Reels top bands, never in the right strip.
- **Text:** "PAID PARTNERSHIP · @brand", "FREE GIFT · @brand" or "AD · @brand". In Hindi: "विज्ञापन · @brand".
- **Visibility:** on every frame and every slide. Its contrast is checked like any other text (≥ 4.5:1).
- **Locked:** the user can switch the label word but cannot remove the label while Collab is on.

## 10. Pressure test: "Today" and the product shelf
**Would a baker keep a shelf of product photos current? No (I).**
- Cakes are made to order and each one is different.
- A boutique adds 10–40 SKUs a week.
- Menus change with the season.

A curated shelf goes stale within a week, and a "Today" post showing last month's cake is worse than no post. **Round 1's shelf is cut.**

**The simplest model that survives 40 SKUs, daily new stock and seasonal menus:**
1. **Recent, automatic, no upkeep.** Every photo the user puts into any Postique post is remembered on the device: newest first, up to 60, gone after 30 days. Home previews use these, so the feed still looks like "your shop" from day 1. Setup asks for 3 photos only to seed Recent.
2. **Star, optional.** Long-press a Recent photo to keep it (bestsellers, shop front, logo shots). Up to 12. Starred photos never expire.
3. **Today asks for today's photo.** Slot 1 of every Today post opens highlighted ("Add today's photo"). One tap opens the **Android Photo Picker**, which shows the newest photos first and allows multi-select (V, [Android docs](https://developer.android.com/training/data-storage/shared/photopicker)). Skipping it uses the newest Recent photo, with a chip: "Using your photo from Tue".
   - We **do not** ask for gallery-wide permission. Play allows READ_MEDIA_IMAGES only when the system pickers aren't enough for core use, with gallery apps as the example (V, [Play policy](https://support.google.com/googleplay/android-developer/answer/14115180)). So we can't and won't watch the gallery for new stock.
4. **Lists, not products.** Postique stores **price lists** in the kit:
   - up to 3 named lists, 36 items each
   - an on/off toggle per item for seasonal menus
   - **no product database or inventory.** That is the WhatsApp Business catalog's job; a stock database is the wrong product for a template app.
5. **Today's rotation reads the device, not a calendar.**
   - New photos added in Postique in the last 48 h → **New in** or **Product Reel**.
   - An occasion within 7 days → **Festival + order**.
   - Otherwise it cycles **Offer → Customer love → Prices → Restock**.
   - The user can always take another one from a chip.

**The honest tap count for Today:** notification → editor (filled) → Add today's photo → pick → Share → Status. **5 taps, about 15–20 s.** Round 1 said 3 taps. The extra 2 are the price of a fresh photo, and fresh beats stale.

## 11. R1 after round 2 (replaces §4.2 MUST; SHOULD and LATER as in §4.2 unless noted)
1. **M1 Kit (shop or creator), on the device only.**
   - Name, logo, colour taken from the logo, WhatsApp number, @handle, city, language, the watermark default (off), up to 3 price lists.
   - Plus **Recent/Star** photos (§10), replacing round 1's "shelf".
   - A creator kit adds an avatar and a niche.
2. **M2 Business feed.** The Creator side is renamed (owner question 2) and renders with the user's kit and Recent photos.
   - Chips: *Today · New in · Reels · Offers · Prices · Reviews · Restock · Festivals · Collab*.
3. **M3 Eight templates (§9).**
   - New in · **Product Reel** · Price list · Offer · Customer love · Restock · Before/after · Festival + order.
   - 3 have beat videos; the rest get the automatic Status loop.
   - **Collab look** on Product Reel and New in (§8, §9.10).
4. **M4 Share by target.**
   - Targets: Status · Instagram post · Story · Reel · Save.
   - Ready caption in the post's language. Collab posts start with "Ad · @brand".
   - B-038 size guard and direct share to WhatsApp.
5. **M5 Today** as in §10.

**Moved from LATER to SHOULD:** the brand-deal pack's Reel cover check (3:4 crop lint), because it's cheap and qa/safezones.mjs already does the band maths.

**Pilot:** 15 shops (5 per vertical) + 5 nano creators (beauty/fashion), recruited by the owner. Same pass line as §4.5. For creators, the extra test is "posted at least 1 Collab post with the label kept".

## 12. Pre-mortem, round 2: "June 2027, the revised plan failed. Why?"
| Failure story | Fix (now in the plan) |
|---|---|
| **Reels looked like slideshows.** Four photos cut to a beat read as "made with an app", and skip rate was high. | The Product Reel follows the Reels study's "one photo, many shots" and section-aware hits (drop, roll). Frame 0 carries the product name and price. The loop is seamless. A Reel ships only after an owner check on the phone, **with sound off** (does frame 0 tell the story?). |
| **The automatic Status version looked like a lazy shrink** of the 4:5 post. | The adapter has its own composition (name top, card middle, CTA pill bottom, gentle motion), and it gets its own contact sheet in QA. If 2 of 5 adapted versions fail the owner's eye, the adapter is dropped and those templates get drawn 9:16 versions (cost: about +40% design time). |
| **Collab labels annoyed creators** ("ugly pill on my aesthetic post"), so they turned Collab off, posted without the label, and blamed Postique for ASCI trouble. | The pill is designed as part of the look (§9.10), not slapped on. Copy explains that it's the law, with the ASCI rule in one line. It can't be removed while Collab is on. We never claim legal compliance; we say "follows ASCI's label guidelines". |
| **Creators wanted their face** (talking-head clips) and left for Edits. | Expected. We only promise the product half of a deal. Video clips come with Reels study Part C. The pilot's 5 creators tell us if that half is worth it (§11). |
| **Recent photos filled up with unrelated photos** (a selfie used in a Personal post shows up as a shop product). | Recent is kept **per side**: Business posts feed Business Recent only. |
| **Today asked for a photo every day,** and users skipped it and got stale photos. | The skip chip shows the date of the photo used, so staleness is visible. After 3 skips in a row, Today switches to photo-free jobs (Prices, Offer type-led, Customer love screenshots) until a new photo arrives. |
| **Price lists with 36 items set too small** to read on Status. | 8 rows per Status frame; overflow goes to extra frames automatically (§9.3). Min text 26 px is linted. |
| **Hindi kits got English-first designs,** and Tiro at 0.9× still clipped matras in 2-line names. | Every brief has Hindi sizes and leading (§9.0). The QA set includes a 2-line Hindi product name ("गुलाब पिस्ता केक") on every template. Text fitting already logs shrinks (`fitLines`). |
| **8 templates took 8 builder-weeks.** Shop launched in March, after the festival season. | 3 of the 8 are reworks. Build order puts Today-critical templates first (New in, Offer, Restock, Price list), and the pilot starts when those 4 + M1/M2/M4/M5 are ready. The factory (study A) is used only if its pilots have landed; never block on it. |
| **Owner taste vs seller taste.** The owner loved the elegant looks; sellers wanted louder. | Each template has a **Bold** look (§9.0). The pilot measures which look gets shared, not which one we like. Verdicts go into the scout ledger the same way. |

## 13. Final owner questions (≤4; these replace §6)
1. **Who R1 is for.** Owner-run aesthetic shops (bakers, boutiques/jewellery, beauty), with nano creators served through a Collab look for brand deals (paid or barter) that carries the ASCI-style "Paid partnership / Free gift" label.
   *Recommend: yes.* Shops have the daily need and the willingness to pay. Creators get the product half of their deals, made compliant.
2. **Rename Home's Creator side to "Business" (बिज़नेस)** and make it render with the user's kit and recent photos. Personal stays as it is, with only scout-approved seasonal drops for about 6 weeks.
   *Recommend: yes.*
3. **Watermark and money.** Kit posts default to no Postique watermark (the user's logo or name instead). R1 is free. A later Pro (several kits, packs) has a clear price and **no autopay trials**.
   *Recommend: yes.* Instagram's own guidance says watermarked Reels aren't recommended (§7), and autopay is the poster apps' #1 complaint.
4. **Measurement and pilot.** Extend the anonymous counter (D-042) with {job, share target, kit yes/no}; there is still no device id. You recruit 15 shops + 5 nano creators for a 2-week pilot using a build that times open→share on the phone.
   *Recommend: yes.* There is a kill line: under 30% sharing 3+ posts in week 2 means we stop and re-interview.
