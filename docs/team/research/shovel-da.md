# Plan DA: "the shovel" (Postique for people who sell on Instagram and WhatsApp)

Status: Plan DA for lead #13, 2026-12-19 · Branch: da/shovel · Attacks the lead's first draft ("say what you're posting, get a pro post in every format in ~60 s").
Method: read START, NOW, market-2026-12, scout ledger, decisions (D-001, D-004/D-042, D-040, D-059), design-system, backlog, studies A (template factory) and B (Reels), homeSplit.ts, catalogue/tips templates.
Fresh web research on 2026-12-19, done by two helper agents plus my own checks:
- Play Store listings for 14+ apps, and about 6,700 recent reviews from the IN store, with the one- and two-star ones classified by keyword.
- Meta, Canva, Jio and Instagram primary pages.
Each claim is marked **V** (verified from a source) or **I** (my inference). Numbers without a source are not used.

---

## TL;DR
1. **The draft's core idea (a brand kit on every template) is not new in India. It is the main feature of a category with tens of millions of installs.** Brands.live (10M+ installs, ₹199/mo), Kaagaz (10M+), Festival Poster Maker (5M+), AdBanao (4.7M, ₹3,249/yr) and others put your name, logo and number on daily festival and business posts (V). People already pay for that. **What none of them sell is taste.** Their designs are loud and every shop gets the same ones. Their reviews are about autopay traps, blurry posts and repeated designs (V).
2. **Canva is now free for millions.** Since Sep 2026 a ₹399 Jio recharge includes 12 months of Canva Pro, with resize and background removal (V). So "every format in one tap" and "background removal" don't set us apart. **Speed, phone performance and an honest price** do. Lag and hangs are the top non-money complaint for every editor app, and paywalls that appear after you start are the top complaint overall (V).
3. **One segment: owner-run shops that sell on Instagram and Status and care how they look.** These are home bakers, boutiques and jewellery sellers, salons, makeup and mehendi artists, cafés and handmade brands. Poster apps are too loud for them, and Canva is too slow for daily posting. Teaching creators come along through the Tips template, but they are not the target. D2C brands with designers, agencies and paid-promo influencers are LATER (reasons in §1.1).
4. **Positioning: "Look like a big brand. Post in 15 seconds." Elegant posts with your name, your products and your colours, ready every day, made on your phone, no autopay tricks.**
5. **The 10x moment is not a 60-second flow. It is the moment after setup when the whole Shop feed already shows your logo, your colours and your products.** From then on, a "Today" post is ready each morning: tap it, then Share, then Status. That is under 15 s and 3 taps.
6. **R1 MUST (5):** Shop kit (on device), a personalised Shop feed, 8 shop-job templates (4:5 plus an automatic Status/Story version), a Share sheet that writes the caption for you, and a daily "Today" post.
7. **Cut from the draft:** the "What do you want to post?" gate screen, all four formats for every template, the weekly planner, the "on-device AI later" promise (Gemini Nano runs only on flagship phones, V), and "Life" as a job on the business side.
8. **Fix now:** no Postique watermark on shop posts. Instagram's recommendation rules ask for no watermarks, while your own logo is fine (V). Postique's watermark is on by default today.
9. **Proof metric:** a 20-seller pilot. Pass = in week 2, at least 60% share at least 3 Postique posts, and the median time from open to share is under 20 s. Anonymous counters back this up (owner question 4).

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

### 4.2 R1 scope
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

### 4.4 Templates, described for a designer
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

## 6. Owner questions (≤4, each with a recommendation)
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
