# hide-reels handoff (builder at token limit)
Branch feat/hide-reels, code commit af9aecbb (H1-H7). No PR, not merged.
Passed: tsc, build, build:native, notify-ids (5 noted), notify-copy (55 names), creator-check (1263/1263), trending-ids --check.
notify-copy.mjs now counts hidden cards too (old drafts are still nudged by name).
Left:
1. H8 (spec on main), own commit. Hindi is paused (D-124): no new Hindi words or pictures.
2. C1 word walk, English, 320/360/390/412 (first run timed out, no result). Script copy below if the container is gone: rewrite.
3. C2, C3, C4: given to a helper agent, result not in yet.
4. code-review on the diff: given to an agent, result not in yet.
5. C6 pictures and Home before/after at 390 (qa-shots): not made. 'Before' = origin/main build.
Note: new strings-reel key licMedia3Plain has a Hindi twin (no Reel or music word in it).

## code-review result (source reading only, nothing run): no user-facing bug with default flags
- qa/home-tabs.mjs:125 throws with Reels off; music-editor:70, drafts-music:61, beat-marks:86, music-common:15, music-add, same:167 need postique.dev.reels='1'.
- music-home:30, creator-a:110,234,423 need postique.dev.music='1'; notify-ui:620 expects New chips on hidden reels; harness.ts:261 now skips the 5 reels silently.
- Creator preview only: src/creator/draft.ts:81 still gives a new Offer Reel a song.
- Nit for re-enable: src/notify/seen.ts:13 baseline is the filtered list, so new installs would later see old reels as "new".
The C2-C4 helper may have left uncommitted qa/ edits in the old container; check `git log` before redoing them.
