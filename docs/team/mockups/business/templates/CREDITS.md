# Credits: Business template mockups

Photos stand in for a shop's own photos. Each slot name used in `_renderer/photos.js` (`k1-cake` …) maps to one source below.
Wikimedia Commons files were fetched as 960-px thumbnails on 2026-12-19, then only cropped and graded (and, for the UGLY set, degraded on purpose).
Only CC0, public-domain and CC BY (no ShareAlike) files are used. CC BY files need this credit wherever the mockups are shown.

| Slot | Source | Author | Licence |
|---|---|---|---|
| `k1-brownie` | [Crumbl Cookies French Toast Cookie - November 2025 - Sarah Stierch.jpg](https://commons.wikimedia.org/wiki/File:Crumbl_Cookies_French_Toast_Cookie_-_November_2025_-_Sarah_Stierch.jpg) | Missvain | CC0 |
| `k1-bueno` | [Bueno Cookie - Milfey Patisserie 2026-02-14.jpg](https://commons.wikimedia.org/wiki/File:Bueno_Cookie_-_Milfey_Patisserie_2026-02-14.jpg) | Andy Li | CC0 |
| `k1-cake` | [Piece of chocolate cake on a white plate decorated with chocolate sauce.jpg](https://commons.wikimedia.org/wiki/File:Piece_of_chocolate_cake_on_a_white_plate_decorated_with_chocolate_sauce.jpg) | Daria Yakovleva (minor edits by Subsidiary account) | CC0 |
| `k1-dough` | [Spice Cookies in New Orleans kitchen October 2020.jpg](https://commons.wikimedia.org/wiki/File:Spice_Cookies_in_New_Orleans_kitchen_October_2020.jpg) | Infrogmation of New Orleans | CC BY 2.0 |
| `k1-earlgrey` | [5-25-2025 Earl grey cookies with extra orange rind - 001.jpg](https://commons.wikimedia.org/wiki/File:5-25-2025_Earl_grey_cookies_with_extra_orange_rind_-_001.jpg) | Wheeler Cowperthwaite | CC BY 2.0 |
| `k1-pista` | [Pistachio & Chocolate Cookie - Ikigai Coffee 2026-02-02.jpg](https://commons.wikimedia.org/wiki/File:Pistachio_%26_Chocolate_Cookie_-_Ikigai_Coffee_2026-02-02.jpg) | Andy Li | CC0 |
| `k1-plate` | [Cookies made by students of Baozhong Junior High School at the culinary class 20121123.jpg](https://commons.wikimedia.org/wiki/File:Cookies_made_by_students_of_Baozhong_Junior_High_School_at_the_culinary_class_20121123.jpg) | 褒忠國中 雲端網 | CC BY 2.0 |
| `k1-plum` | [Orange and chocolate cake - Dyke Road Park Cafe 2025-10-10.jpg](https://commons.wikimedia.org/wiki/File:Orange_and_chocolate_cake_-_Dyke_Road_Park_Cafe_2025-10-10.jpg) | Andy Li | CC0 |
| `k1-stack` | [Cookie stack.jpg](https://commons.wikimedia.org/wiki/File:Cookie_stack.jpg) | Lisa Fotios | CC0 |
| `k2-close` | [Bandhani (8356667237).jpg](https://commons.wikimedia.org/wiki/File:Bandhani_(8356667237).jpg) | Piyush Kumar | CC BY 2.0 |
| `k2-drape` | [Bandhani (8357739114).jpg](https://commons.wikimedia.org/wiki/File:Bandhani_(8357739114).jpg) | Piyush Kumar | CC BY 2.0 |
| `k2-drying` | [Bandhani tie-dye dresses drying in Jaipur (exact title not confirmed; Commons search was rate-limited)](https://commons.wikimedia.org/w/index.php?search=Bandhani+tie-dye+dresses+drying+in+Jaipur&ns6=1) | Jon Connell from Cambridge, UK | CC BY 2.0 |
| `k2-indigo` | [Bandhani Dupatta (7034542551).jpg](https://commons.wikimedia.org/wiki/File:Bandhani_Dupatta_(7034542551).jpg) | RubyGoes | CC BY 2.0 |
| `k2-redblue` | [Bandhani (8356680599).jpg](https://commons.wikimedia.org/wiki/File:Bandhani_(8356680599).jpg) | Piyush Kumar | CC BY 2.0 |
| `k2-shop` | [Bandhani (15944150614).jpg](https://commons.wikimedia.org/wiki/File:Bandhani_(15944150614).jpg) | Abigail Becker | CC BY 2.0 |
| `k3-hand1` | [Henna (6652759971).jpg](https://commons.wikimedia.org/wiki/File:Henna_(6652759971).jpg) | Michael Day | CC BY 2.0 |
| `k3-hand2` | [Girl hand with mehendi design,Chitwan, Nepal (33046791480).jpg](https://commons.wikimedia.org/wiki/File:Girl_hand_with_mehendi_design,Chitwan,_Nepal_(33046791480).jpg) | Jonny | CC BY 2.0 |
| `k3-hand5` | [Henna hand.jpg](https://commons.wikimedia.org/wiki/File:Henna_hand.jpg) | peter klashorst | CC BY 2.0 |

From the app's own sample set (Unsplash Licence, credited in `public/samples/CREDITS.md`):

- `k3-hand3`: `mehendi-hands`
- `k3-hand4`: `bangles-hands`

## Fix pass photos (Unsplash, fetched 2026-12-19)

From [Unsplash](https://unsplash.com) under the [Unsplash License](https://unsplash.com/license). No Unsplash+ image is used.
Fetched from the CDN at 2000 px wide (`images.unsplash.com/{photoPath}?fm=jpg&q=85&w=2000&fit=max`).
The hero slots are only re-encoded. The `u-*` slots are real scenes (bed, bedsheet, dark room, cluttered counter). `prep2.py` makes from them
a budget-phone capture (`<slot>.ugly.jpg`: tilt, colour cast, underexposure, softness, noise, heavy JPEG) and the kit's auto fix of that capture (`<slot>.fix.jpg`).

| Slot | Source (photoPath) | Photographer | Used in |
|---|---|---|---|
| `k1-cake2` | https://images.unsplash.com/photo-1713274786002-fc911a7939e5 | Olga Petnyunene | New in K1, Offer K1 (Reel) |
| `k1-cookies` | https://images.unsplash.com/photo-1558961363-fa8fdf82db35 | Mae Mu | Product Reel K1 (the one shot), Offer K1, Customer love K1 |
| `k1-brownies` | https://images.unsplash.com/photo-1769434128994-fa6634bf6310 | Mila | Restock K1, Offer K1 |
| `k3-bridal` | https://images.unsplash.com/photo-1525135850648-b42365991054 | Vitaliy Lyubezhanin | Restock K3, Product Reel K3 |
| `k3-hands` | https://images.unsplash.com/photo-1730003873829-09b4b16444c1 | anik das | New in K3 |
| `k3-paste` | https://images.unsplash.com/photo-1566644500975-b5ea36c6594e | Mee Nee | Before/after K3 "before"; `k3-stain` (the "after") is this photo recoloured, a MOCK |
| `u-bedcookies` | https://images.unsplash.com/photo-1757256267890-93ccefd8a340 | Jovan Vasiljević | ugly: Product Reel K1 |
| `u-sheetcookies` | https://images.unsplash.com/photo-1766186157154-467e3f45da81 | Stacy | ugly: Offer K1 |
| `u-bedtray` | https://images.unsplash.com/photo-1721522291144-4c712d48d371 | Lisa Anna | ugly: Festival K1 |
| `u-box` | https://images.unsplash.com/photo-1622467827417-bbe2237067a9 | Conor Brown | ugly: Restock K1 |
| `u-cloths` | https://images.unsplash.com/photo-1717585679395-bbe39b5fb6bc | Jainica Dhingra | ugly: New in K2 |
| `u-mehndi` | https://images.unsplash.com/photo-1782876224837-e7163083c4c7 | Sudhan Chitgopkar | ugly: New in K3 |
| `u-hands` | https://images.unsplash.com/photo-1732118400647-a81e3b37be87 | Faama Rajpoot | ugly: Restock K3 |

Music in the Reel cuts: Postique's own beats from `music/v1` (see `music/v1/CREDITS.md`).

Fonts: Instrument Serif, Inter Tight, Caveat, Tiro Devanagari Hindi, Mukta, Kalam (Google Fonts, SIL Open Font License).

Shops, people, handles, phone numbers and reviews are fictional. No faces appear.
