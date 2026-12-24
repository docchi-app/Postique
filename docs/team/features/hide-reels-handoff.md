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

## C1 walk (English, 320/360/390/412)
Fresh Home, Settings, licences: no music or Reel word; card counts matched, no overflow, no tab bar or song card. The only hit is the bare word "Reels" in the editor
(probably the safe-zone place name, `safeReels` in i18n.ts: confirm, and decide if it stays). Unproved: the save sheet and share-in (a 5s click timed out on
w0-dump, booth, w3-threelights / w1-festive; likely the walk's own selector, not checked).

## Finisher (H8 done, proofs run)
H8 in: `hindi()` / `appLang()` in ui/shellFlags.ts. QA scripts that need hidden features import qa/shell-on.mjs. Shots: branch design/hide-reels-shots.
- C1 walk: English + saved hi, 320-412, Home, Settings, 2 cards per side with every tool and save sheet: only hit "Aa आ" (Type tool sample). Not walked: the other cards, share-in.
- C2: NOT proven (same saved file for main drafts). A main-made Ek Dor draft opens with its Music tool.
- C3: Music tab + saved hi on main, then branch on same origin: English Home, no tab, Settings and Back fine, no errors. NOT checked: song playing, planned reel notification.
- C4: home-tabs 94 ok; back and seq-editor pass with `.first()` on the file input (broken the same way on main; temp copy only). music-half, music-home, music-tab pass.
- Fail the same as main: wave0/1-editor, ekdor-ui, editor-v2, music-editor, reels-ui, drafts-music (build error), drafts-reel, creator-share B1.
- Review: no faults with shipped flags. For re-enable: ui/shellFlags.ts:28 (music on, reels off: song picker has no templates); notify/seen.ts:13 (old Reels announced as new).
- Open for lead: creator/draft.ts:81 gives a new Offer Reel a song (Creator preview only). notify-ui, drafts, drafts-ui not run.
