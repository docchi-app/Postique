# Hide Reels and music (D-122)
Owner OK to go live 25 Dec (D-123); a carousel saved as a swipe video stays, without a song.
Owner, 25 Dec: "Lets hide or stop working on Reels for now. So music also goes." Hidden, not deleted: the code, files and tests stay, and one line each brings them back. Over the air, no new APK. Goes live only after the owner's OK on the list. Branch `feat/hide-reels` from main; one builder (sonnet medium), then a Review DA together with the leftover bugs or alone.

## What goes
| # | Where | Change |
|---|---|---|
| H1 | `src/ui/shellFlags.ts` | `MUSIC_TAB_DEFAULT` false: song card, tab bar, Music screen and the "Reels with music" row go; "Start with your photos" is full width. The dev override stays |
| H2 | `src/ui/homeSplit.ts` | A second flag `REELS_DEFAULT = false` (same file as the first, dev override `postique.dev.reels`) filters rows with `kind: 'reel'` out of both sides: w3-wrapped12-reel, w3-ekdor, w2-beatdump, flashcut, countdown ("Announcement") |
| H3 | Users of `SPLIT` that must still know a hidden reel | `src/drafts/store.ts` and `homeNameOf` / `notifNameOf`: an old reel draft keeps its name. Notifications never announce a hidden reel, and one already planned for a hidden reel is dropped or opens Home, never an empty screen (`src/notify/run.ts`, `seen.ts`, `plan.ts`) |
| H4 | `src/creator/Intake.tsx` | The share-into-Postique choice that makes a `w2-beatdump` reel goes |
| H5 | Editor, Creator tools (`hasVideo`) | A NEW post never shows the Music tool. A draft that is a reel or already has a song keeps it |
| H6 | Settings, index.html | "About" music line only with the flag; title and description no longer promise Reels: "Postique — photo carousels and Stories" / "Pick a template, add your photos, post. Carousels, Stories and Status." |
| H7 | Counters and links | Any "N templates" number, "See all", trending list and `#` link: no hidden reel, no gap in the grid, no empty section title |

## What stays
Carousels, stories, saving a carousel as a swipe video (no song choice), single-slide video. Names of places such as "Reels, Shorts, Status" under a video. My songs and downloaded songs stay on the phone.

## Done when
- C1 Fresh install, both sides, both languages, 320/360/390/412: no Reel, no song, no music word anywhere a new user can reach (a script walks Home, Settings, editor, save sheet, share-in and lists the visible words).
- C2 Drafts made on main before this (reel with a song, reel without, creator post with a song, story, carousel) open, play, can be edited and save the same file as before.
- C3 Update over an existing install that sat on the Music tab, had a song playing, or has a planned notification about a reel: Home opens, nothing breaks, Back works.
- C4 Both flags on = today's app (qa/home-tabs, music-home, back pass with the overrides). QA scripts that expect the tab set the override; none is removed or weakened.
- C5 qa/notify-ids.mjs passes with a note for each hidden id ("hidden, D-122"), notify-copy, creator-check, trending-ids --check, tsc, build, build:native.
- C6 Pictures looked at: Home top, both sides, 360 and 390, English (no Hindi, D-124).

## H8 Hindi switch (owner OK 25 Dec, D-124)
- `HINDI_DEFAULT = false` in src/ui/shellFlags.ts, override `localStorage['postique.dev.hindi']`, like the other flags. Off: no language switch anywhere it is offered (Settings, Home, first run), and the app shows English even when `postique.lang` is `hi`.
- One place answers "which language": every reader of `postique.lang` goes through it (App.tsx, engine/doc/compile.ts, music/strings.ts, notifications, the opening in index.html if it reads it). Search for all of them.
- Do not change or clear the saved `postique.lang`: people get Hindi back when the flag is on.
- Typing Hindi in a post, and old drafts with Hindi words, look and save exactly as before.
- Check: with `postique.lang` = `hi` saved, flag off, Home, editor, Settings and a Hindi draft: app words English, draft words unchanged. Flag on: as today. Existing Hindi tests run with the flag on; none skipped or removed.
