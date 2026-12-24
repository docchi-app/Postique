# First-user test, Creator side, part 3 (tester B3, 24 Dec)

Build of main, `vite preview`, Playwright Chromium, 390x844 touch. Creator switched on with 7 taps on "About and privacy". Shop: a sweets shop, kind Food, repo sample photo. Found, not fixed. Continues `first-user-b.md` (da/first-user-b); its rows are not repeated. Each row was seen at least twice.

| # | Screen | Taps | Expected | What happened | How bad | Likely file |
|---|---|---|---|---|---|---|
| 1 | Offer card | Creator > Offer > add a photo > Share > Save (type nothing) | The card shows an offer, or the app asks for the number before saving | No discount anywhere. Card and saved Status video show shop name, "SPECIAL OFFER", photo and an empty lower third. No warning. In Words, "Offer %" reads "15" as if filled, but it is only a hint; the number appears after typing one | blocks | creator/panels/words.tsx, share/ShareSheet.tsx, strings-b2.ts |
| 2 | Offer, Words, "Until" | Creator > Offer > Words > scroll to Until (on 24 Dec) | A date still to come, or no date | Box reads "Till Sunday, 21 Dec", three days past. Fixed text; looks like a value (not printed on the card) | annoys | creator/strings-b2.ts:53 (`endsHint`) |
| 3 | Editor, Share | Open an Offer draft > double tap Share (tried 90 ms and 250 ms apart) | Share sheet opens | Ends with no sheet: looks as if Share did nothing (the second tap likely closes it) | annoys | creator/share/ShareSheet.tsx |
| 4 | Settings, Licences | Settings > Open-source licences > phone back | Licences close, still on Settings | Lands on Home: both closed. Drafts > back returns to Settings correctly | annoys | Settings page, licences sheet |
| 5 | Any Creator editor | Open a draft > Words > reload the page | Same draft, still open | Home. Draft is under "Continue editing"; text typed 1.2 s before the reload was kept | annoys | App.tsx |
| 6 | Festival, Items | Creator > Festival > tap the words "Add a photo" under the + box | Photo picker | Nothing. Only the + box itself responds | polish | creator/panels/items.tsx (`ci-cap`) |
| 7 | Festival, Words | Creator > Festival > Words > scroll to Greeting | The chip for the current greeting is visible and marked | Row starts at "Happy Diwali"; current "Merry Christmas" is off screen. After picking a chip it is shown and marked | polish | creator/panels/words.tsx, chips.tsx |
| 8 | Festival, Words | Creator > Festival > Words | Greeting first: it is what a festival post is for | Panel opens on "Slide 1 · Item", "Name: Product name" and "Price"; Greeting is further down | polish | creator/panels/words.tsx |
| 9 | Offer, format chips | Offer with one photo > "Reel 9:16" | Still one item | "Items · 4": three empty "Add a photo" boxes, header still "1 of 1 photo". Status shows "Items · 1" again | polish | creator/panels/items.tsx, model.ts |

## Seen as fine (only what was done)
- Festival opened with "Merry Christmas" on 24 Dec; changing to "Happy New Year" held in Status and in the draft. Status (1080x1920) and Post (1080x1350) saved, both 5 s MP4 with the greeting and photo. No large wasted area in either file I looked at.
- Offer: typed number and "What it covers" line, and the photo, survived Post > Reel > Status.
- Double tap on Save gave one file; double tap on a card opened one editor.
- Phone back closed only the sheet for: Share, How to use, Words, Look, Music.

## Not checked
- Moving or resizing words: a synthetic touch drag moved neither "20%" nor the second line, so no conclusion either way. A−/A+ and the size slider not tried.
- Saving the Offer as Post or Reel, or with typed words; the price list card.
- Back on: Items sheet, Safe zones, "Continue your post / Start new" sheet, draft "More options", Your shop sheets (B found one).
- Reload within a fraction of a second of typing: the last words were lost once (tried once).
- Hindi: home, Settings, licences and an English-made Offer draft looked at; a Hindi-made draft switched to English not tried.
- Reminders: the web build shows no Reminders row. "Your shop" row not reopened (B covered it). Privacy page opens the live site in a new tab; its content not read.
- Real phone, Android app, native Hindi.
