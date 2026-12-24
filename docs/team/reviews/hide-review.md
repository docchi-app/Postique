# Review: feat/hide-join at 6e074b89 against origin/main
**Verdict: GO, on one condition.** No MUST found. Condition: the old drafts run (other session) is green on this exact commit. This review stopped at its token
limit before opening old drafts in a browser, so point 2 below rests on reading the code and on that run.

Both commits were built (production build, no dev switches set) and driven in Chromium, touch, reduced motion.

## MUST
None found.

## SHOULD
None proved.

## LATER
1. Scrapbook's Home badge reads "⇆ 1 slide": a swipe arrow on a post with one slide. src/ui/homeSplit.ts:206 (cardLine). See: Home, Personal. New on this branch (main offers 1 or 3 slides).
2. The two Home columns end further apart than on main. Creator at 390: right column 300 px shorter (main 17); at 360: left 212 px shorter (main 90).
   Personal: 191 / 140 px (main 61 / 91). It is only the end of the list, no hole inside it. See the picture.
3. An update that lands while the editor is open on top of a song page: Home shows correctly, but the history still holds the old Music and song entries
   (src/App.tsx:44 steps back once). Seen: `history.state` stays {tab: 'music', song}. No Music screen appeared and the next template opened.
   Cost expected from the code: one back press in a browser that does nothing.
4. Words left on purpose or by design, listed so nobody is surprised: "Reels" as a safe-zone name in the editor (hide-reels.md keeps place names);
   "Aa आ" on the Type chips; Hindi default words in "2026 in twelve frames" and "Three lights" (part of the design). By reading only: "Type in Hindi or English"
   under Type (src/ui/Editor.tsx:2239), "Reels, Shorts, Status" under a video in Save. All of these are on main too.

## What was run
| Point | Result |
|---|---|
| 1 Offers | All 42 offered templates opened, 3 photos added, each tool in the bar opened at its first height; visible text, labels and field values searched for Reel, music, song, Hindi, Devanagari. No Music tool anywhere; only the words in LATER 4. Home (both sides) and Settings: none |
| 3 Hindi person | Same browser, main in Hindi then this build, reloaded from inside the editor: all English, page language "en", no Hindi letters on Home, saved `postique.lang` still "hi", a template opens, no page errors |
| 4 Music tab, song | Same browser, left on the Music tab, and in the editor over a song page, then updated: Home both times, forward does not bring Music back, no page errors |
| 6 Home | 360 and 390, Personal 37 (main 49), Creator 12 (main 15): one heading per side, nothing wider than the screen, no cut card text, every card drawn. Picture: docs/team/research/hide-review-home.jpg |

## By reading only
- 2 Old drafts: no file under src/templates changed except the new retired.ts, and the draft codec is untouched; in src/engine only an input hint in doc/compile.ts
  changed. Hidden ids stay in TEMPLATES, so `templateOf` finds them; names come from the full list (`cardOf`). A 3-slide Scrapbook draft keeps its look, chip and
  words while it is open. If the person changes it to 1 slide and leaves, the 3-slide choice is gone the next time; its words stay in the draft.
- 4 Notifications: a tap for a hidden "new design" finds no card and stays on Home (src/ui/Home.tsx:107-127); a draft of a hidden template still opens by its id.
- 5 Switches: music, reels and hindi are false by default. No code in src writes `postique.dev.music`, `.reels` or `.hindi`, so only someone who set them by hand has
  them. The one switch the app itself writes is `postique.dev.creator` (hidden Creator preview, on main too).

## Not checked
- Opening, comparing or saving any old draft in the browser (Reel, song, Hindi words, the 8 hidden carousels, 3-slide Scrapbook). hide-old-drafts covers
  Scrapbook, Photo dump and Flash-cut; the other hidden carousels and Reels were opened by nobody in this review.
- The Save sheet, the tools at full height, the how-to pages, the drafts list and empty states other than Settings.
- Back out of the editor: one browser back right after opening a template left the editor open (probably the first-open hint closing first). Not compared with main.
- Share-in and onboarding (only with Creator R1 on), notification taps, the switches set to '1', the Android app, the service worker update, desktop width.
