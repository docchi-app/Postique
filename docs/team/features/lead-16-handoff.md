# Lead 16: owner's change of plan, 25 Dec 2026 (not yet in decisions.md / NOW.md; move it there first)
Owner, word for word: "Lets hide or stop working on Reels for now. So music also goes. We make the carousal's freaking awesome and then we move to Reels and its engine and supported parts." Asked for the details and the to-do list; the plan below was sent in chat. Replaces D-120 and the "then beats" part of D-121; lifts the hold on carousels (D-112).

## Order
1. Brand kit (features/brand-build.md) and leftover bugs batch 1, both running.
2. Hide Reels and music (small, over the air). Goes live after the owner's OK on the list below.
3. Carousels: fix what is weak, then batch 2 with the engine, owner approves each batch of about 12.
4. Only then Reels: beats, automatic cuts, reels from data, songs. engines.md keeps the notes.

## Hide list (proposed; code stays)
- `MUSIC_TAB_DEFAULT` false in src/ui/shellFlags.ts takes the song card, tab bar and Music screen. Checked in the code: the start-with-photos button is then full width.
- Reel cards out of Home: w3-wrapped12-reel (both sides), w3-ekdor, w2-beatdump, flashcut, countdown (Creator, "Announcement"); the "Reels with music" row goes.
- Still to check, not looked at: the music bar in the editor for new posts, "new designs" notifications naming a reel, start with your photos, Settings words, the page title and description in index.html ("ready-made Reels"), qa scripts and CI that expect the tab.
- Drafts already made with a reel or a song must open, play and save as before.
- Questions sent to the owner: hide "Announcement" too (recommended yes); keep saving a carousel as a swipe video, without song choice (recommended yes).

## Carousels, first list
Weak with 3 photos (D-110, more designs must shrink to 3 or 4); lookalike rule compares only photo boxes; a face cut at the far right in Photo on photo; prints over faces; long Hindi captions cut with "…"; Hindi native read; slow scroll on Home; real phone pass. Then batch 2.

## Lead's own limit
.claude/hooks/context-limit.py counts lead 16 as a child (its first message quotes the "Report to" words) and blocks it from 200K. Asked the owner: compact here. Until then only git, this file and messages work.
