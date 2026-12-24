# feat/hide-join: handoff 4. Points 1, 2 and 3 of "Left" are done
Branch at bf5b468 plus QA and notes only (no app code changed) against origin/main f91bebe, which is NOT merged here (it has newer drafts/db.ts, queue.ts, Editor.tsx: rerun hide-old-drafts after the merge).

**Point 3, old drafts: pass.** `qa/hide-old-drafts.mjs`, picture `docs/team/research/hide-old-drafts.jpg`. Drafts made on main, opened with all three switches '0'; main measured twice.
| Draft | Result |
|---|---|
| sb: Scrapbook, 3 slides, 7 photos, a Hindi word | 16/16; saved pictures byte-equal to main; the word is kept |
| pd: Photo dump, 8 photos | 17/17; byte-equal |
| hi: the same, made with the app in Hindi (extra case) | 17/17; byte-equal; the app around it is now in English |
| fc: Flash-cut Reel | 11/11; 288 = 288 frames, worst frame 1.07 levels off (main twice: 1.40) |
| fcm: the same with a song | 13/13; 277 = 277 frames, 1.13 (main twice: 1.07); sound equal to main, song kept after an edit |
Preview pictures are compared at quarter size with a fixed limit (24 levels): photos are drawn slightly sharper or softer by load time, on main too. One edited word fails that limit (control). For Reels the preview compared is the last frame. The Music tool stays on old Reels, as H5 says. Not covered: the swipe video, "My song" uploads, the Android app.

**Point 1, wave1-editor:** changed as planned; the Scrapbook checks pass. 53 ok, 3 FAIL (main, its own script: 48 ok, 5 FAIL). The 3 are red on main too: season card first, "storage blocked" (wants 23 cards), Hindi Home. The Hindi Home check also wants the old "3 or 7 photos" of Scrapbook, which this branch changes on purpose: update it with the first-card name.
**Point 2, wave0-editor:** "Hindi Tips" was the script: Words was sometimes already open and its tap closed it. It failed on main too. Now taps only when closed: 3 runs of 3, 25 ok, 3 FAIL, all red on main too (season card first, Tips two-line boxes, Hindi names first).
Not run: 4, 5, 6 of "Left", and "Added by the lead" 2 (c) to (f).

---
(Handoff 3, older. Its point 3 is done.)

# feat/hide-join: handoff 3 (token limit). NOT ready for review
Session 3a, points 1, 2, 3 and 7 of "Left" below. Done: origin/main (21df662f) merged, no conflicts, tsc and build pass; point 7. **NOT started: point 3 (old drafts, the most important), then 1 and 2.**
origin/feat/hide-reels (7097e62e) is NOT merged: it edits datecopy and other scripts of session 3b.

## Point 7: result
Pictures: `docs/team/research/home-join-390.jpg`, `home-join-360.jpg`, `sharein-join-390.jpg` (branch next to main).
| Real person's Home, 390 and 360 | Branch | Main |
|---|---|---|
| Cards Personal / Creator | 37 / 12 | 49 / 15 |
| Reel, music, song or Hindi words in the page text | none | many |
| Wider than the screen, page errors, cards not drawn | none | none |
No lone heading, no one-card row; the two columns end at different heights, as columns of uneven cards do. Settings was not opened.
Only with Creator R1 on (off for everyone; share-in needs it too), nothing changed in the app:
- Creator Home still offers "Product reel", the one way left to start a Reel; the setup card says "Trips, friends, Reels" (creator/strings-a.ts).
- Share-in, "For me": no Reel or music words with 1 or 5 photos, but 2 cards in a row made for 3, so a gap on the right.
- Share-in, shop side: the row still says "Photo dump · Trip" (`notShopSub`, strings-d.ts); the cards are now Album pages and Two days in Udaipur.

## Point 3: how to do it (plan only, nothing written or run)
1. Build main in a worktree. `vite preview --outDir <copy of dist>`: branch on 4173, main on 4174.
2. On main, by hand of the script: Scrapbook page with 3 slides and 7 photos; Photo dump; Flash-cut Reel; the same Reel with a song (qa/drafts-music.mjs has the steps). Type a Hindi word in one.
3. Copy the `drafts` and `photos` records (blobs as base64) into the branch's database, music / reels / hindi all '0'. Do not import shell-on or drafts-lib (it turns them on).
4. Open from Home, compare the preview, save, compare the files. `seedGrain` in qa/drafts-export.mjs makes two page loads byte-equal; serve `**/music/v1/**` as qa/music-common.mjs does. Compare Reels by frames (ffmpeg is installed).

---
(Handoff 2, older. Its point 7 is done, and main is merged.)

Merged: origin/feat/hide-reels (Hindi switch) and origin/fix/left-join. `qa/shell-on.mjs` turns Reels, music and Hindi on for a script; drafts-lib and music-common import it, so everything on them (beat-marks, notify-ui too) has the switches.
App code was not changed after the merges.

## Results (branch / origin/main)
| Check | Branch | Main |
|---|---|---|
| tsc -b, build, build:native | pass | builds pass |
| test:trending, trending-ids --check, notify-ids, notify-copy | pass | not run |
| retired (dev server) | 22/22 | does not exist there |
| drafts-back | 24/26 once (3 scripts at the same time), then 26/26 twice | 26/26 three times |
| wave0-editor | red, stops at "Hindi Tips" | 5 FAIL |
| wave1-editor | red, stops at Scrapbook chips | 5 FAIL |

- drafts-back "add + remove a slide": a timing miss, no fault of this branch found. Back to Home takes about 2.0-2.3 s on both builds (12 timings each; one 7.7 s on the branch, not seen again); the script waits 1.2 s. The same steps also missed once on main. Test left as it is.
- Counts, from the lists: 37 | 12 as people see it, 41 | 14 with Reels on. wave0/wave1-editor run with Reels on, so they now expect 41 | 14. Changed after the runs above, NOT rerun.
- Both wave scripts still want "2026 in twelve frames" as the first card; it is "Just one photo", on main too. Main also fails "Tips: two-line boxes" and "storage blocked".

## Left
1. wave1-editor: "Scrapbook page" is offered again, so take it out of the not-listed names (and the scrapbook|festive count is 2). The Scrapbook block expects both chips on a new post: open a saved `sb-3` draft for them, and check that a new scrapbook has 1 slide and no Layout tab.
2. wave0-editor "Hindi Tips: headings" + `.copyset` timeout: passes on main, fails here in the script. Opened by itself, Hindi Tips shows all 5 headings and the switch on both builds. Cause not found; rerun alone first (three scripts were running), then look at the steps before it (openOld).
3. Old drafts test (3-slide sb-3 scrapbook, another hidden carousel, a Reel, one with a song: open, same look, save). drafts-lib has all switches ON: this test must set `postique.dev.reels|music|hindi` to '0' itself. Look at the scrapbook card in the editor.
4. Switches: share-choice, first-user-c2, datecopy (`homeIds` in harness.ts) do not import shell-on. Then RUN every script that opens a Reel, music or Hindi; none has been run.
5. creator-share D2 thumbnail and B1, both sides (line 124, 137; dev server).
6. Not run since the merges: scroll-lock, seq-editor, creator-check, drafts, drafts-last, drafts-export, creator-share. drafts-export needs DIST= a copy of dist (its default folder does not exist).
7. Home at 360 and 390 (scroll Creator so its cards draw) and the share-in screen with 1 and 5 photos: not looked at; no new pictures.

## Added by the lead after this handoff (nothing here is started)
1. Merge origin/feat/hide-reels again (final at 7097e62e) and origin/main (522fea3 or later, holds fix/left-join). More QA scripts get the switches there: recheck Left 4 after it. Then run everything on the merged commit.
2. Prove, or say plainly it could not be proved: (a) Hindi words in an old draft survive with the switch hidden; (b) an old draft with a song and an old Reel draft, both made on main, open, play and save, and the saved file is the same as main's; (c) share-in shows no Reel or music words; (d) Home cards beyond the first 2 per side; (e) a planned Reel notification made before the update; (f) notify-ui, drafts, drafts-ui.
3. Leave creator/draft.ts:81 (a new Offer Reel gets a song): Reels are hidden for new work.
