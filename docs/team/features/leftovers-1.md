# Leftover bugs, batch 1 (spec, after the Plan DA, 24 Dec)
Bug fixes only: no new features, no new templates. Live designs are frozen (a changed photo spot or word key needs a new id).
Every item starts with a repro on main. Not reproduced in 3 tries = write that down and leave the code alone.
Out of scope: engines (D-117), carousel batch 2, video + photos, Personal filters, removing a song, shop logo, brand kit, birthdays, going back into the editor after a reload.

## Lead's decisions after the Plan DA (these win over the tables below; causes and fixes: leftovers-1-da.md)
- Builder A does A4, A2, A1. Builder B does B3, A5, B1, B2, B5 (hint only).
- A1: the chips must be seen; the toast is the one after "Another design". A2: check the picture, not that the canvas was drawn. B3: "Hidden · tap to add" must work too.
- A3 decided (D-119): the two designs are not offered at exactly 4 photos; builder A, last. B4 dropped, not reproduced. B5 chips: not built.
- A5: before a chip is tapped nothing changes; after a tap it counts for every target that can do it; a tile that gives something else says so.

## Builder A: branch fix/left-a
| # | Seen | Wanted |
|---|---|---|
| A1 | Start with your photos: the toast sits on the slide chips for about 4 s | Chips can be seen and tapped at once, at 360x640 and 390x844, both languages |
| A2 | Start with your photos: the card is blank for about 0.4 s when it opens | Never an empty card: the picture or its stand-in from the first frame. No spinner |
| A3 | Two days in Udaipur and Just one photo show one photo twice when 4 are given | No photo twice while another choice exists: drop a page (start-with-photos-logic.md) or rank the design lower. Picks for 5 or more photos stay the same |
| A4 | Reload within a moment of typing: the last words are lost | Words typed are in the draft after a reload, a swipe-away or a switch of app. Still one draft, no slower typing |
| A5 | With a Status on screen, the Story and Post tiles ignore the Photo / Video choice | The file saved is the kind chosen, or the choice isn't shown |

## Builder B: branch fix/left-b
| # | Seen | Wanted |
|---|---|---|
| B1 | 320 px wide: the photo sheet's title is cut to "Pho…" | Whole title at 320, English and Hindi; the buttons beside it stay 44 px to tap |
| B2 | Song sheet says 0:37 at the top and 0:30 beside its player | One length, or words that say what each one is |
| B3 | Creator, Words: tapping the word "Price" turns the price off | Only its switch turns it off |
| B4 | A soft photo's amber "!" shows after a draft is reopened, not when the photo was added | The same both times |
| B5 | Customer love, Items: the hint about cutting is below the fold at half sheet; the full sheet hides the page chips | The hint is seen without scrolling at 390x844. Chips: say what it costs first, don't build |

## Done when
A check in qa/ for each fix that fails on main and passes on the branch; tsc, build, trending ids, test:trending, and the older suites that touch the same screen pass; pictures looked at 360 and 390, English and Hindi; saved files unchanged where nothing was meant to change (qa/same.mjs).
