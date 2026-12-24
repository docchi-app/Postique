# Leftover bugs, batch 1: Plan DA result (24 Dec)
Checked on fa06c81, dev server, Chromium. "Run" = seen happening. "Read" = cause found in the code, not seen in the app. Nothing was tried on a real phone.

**MUST (5): A4, A5, B3, A2, B1. SHOULD: A1, A3, B2, B5 (hint). LATER / drop: B4, B5 (chips).**

## Builder A
**A4 MUST. Proven by run.** Typed, waited, reloaded: lost after 30 ms and 300 ms, kept after 700 ms and 1.5 s. Earlier words and the single draft stayed. Page hidden and then reloaded 150 ms later: lost after 30 ms, kept after 300 ms and 700 ms. Killing the tab or app was not tested (my script hung).
- Cause: `DEBOUNCE = 800` (`src/drafts/queue.ts:23`). `flushSoon` (:117, called from `App.tsx:227-235`) does start on leaving, but several waits come before the database write (:158-195), and the page is gone by then. A shorter debounce only narrows the gap.
- Fix: in `flushSoon`, before `flush()`, write each waiting draft to localStorage **in the same tick**: the full record without the picture, one key a draft, only when all its photos are already stored. Remove the key after a successful write, and in `forget` and delete. At start, before drafts are listed, put a key back if it is newer than the stored draft, then remove it.
- Can break: a deleted draft coming back; an older tab writing over a newer one (compare `updated`); a full localStorage (catch it, carry on as today); `sweep` and the count limit; a new draft not stored yet; the stored picture (`putDraft` keeps the old one, good). Not on every key press: that would slow typing.
- Check: type, reload after 0, 30 and 300 ms, on a stored and on a brand-new draft: words there, one draft. Delete then reload: stays deleted. localStorage throwing: no error. Then drafts, drafts-ui, drafts-back, drafts-perf.

**A5 MUST. Read.** `ShareSheet.tsx:274-283`: a pick is kept per kind of target and the chips write only the lead's kind (:479). Story and Post look up their own kind, find nothing, and use their default (Story video, Post photo). Save does follow the chips, and :492 labels it when it differs.
- It was built on purpose ("kept per kind of target", :272), so it is a changed rule, not a slip.
- Fix: once the person has **tapped** a chip, that pick counts for every target that can be a clip. Before a tap the defaults stay. Any tile that will give something else than the chips show (Post before a tap, or a format that cannot move) gets the small "Photo" / "Video" label Save already has.
- Can break: a Post now becomes a clip after Video is tapped, which is slower and bigger; the Reel tile must stay a Reel; what Save remembers (:353) must not change.
- Check: with a Status on screen, for no tap, Photo and Video: file type from Story, Post and Save matches the chip or the tile's label. Then creator-share.

**A2 MUST. Proven by run** (screen frames, computer slowed 3x): blank paper for about 0.55 s, photos fade in next, words last, about 1 s after opening. The canvas itself is drawn from the first frame, so a "has it been drawn" check passes on main: the check must look at the picture.
- Cause (read): the design's opening motion is held at its first frame, which is empty paper, until the screen change ends (`LiveCanvas.tsx:369`, :716-732).
- Fix: for a post opened from "Start with your photos", draw the resting frame first and do not play the opening by itself; Preview still plays it. Pass this from the opening in `App.tsx:695-706`; do not change the hold for Home cards or other templates.
- Can break: the hand-over from the held frame, the clock of designs with music, the design's "Another design" change. Saved files must be the same (`qa/same.mjs`).
- Check: frames from opening to 1 s; every one shows a photo where the first slide has one.

**A1 SHOULD. Cause read, place measured.** It is not on first opening (no toast there). It is the 4 s toast after **Another design** when words were typed or a photo was placed ("as a new draft"), and the two failure toasts: `Editor.tsx:727-737` puts it 8 px above the half sheet, which is where the chips are (y 318 to 362 at 360x640). My run did not reach that toast.
- Taps already pass through it (`pointer-events:none`, `platform/toast.ts`): the fault is that the chips cannot be **seen**.
- Fix: anchor to the top of the chip row and line instead of the top of the sheet. Check that it does not then hide the words on the card at 360x640; if it does, use the sheet's own status line.
- Check: toast box and chip row do not overlap, 360x640 and 390x844, half and full sheet, both languages.

**A3 SHOULD, smaller than written. Proven by run (engine).** 150 made-up sets of 4 photos with faces: the design that opens **never** repeated a photo. The repeat is only reached with "Another design", where these two already come last (7th and 8th of 8).
- No page can be dropped: with 4 photos the smallest set has 5 spots in Two days in Udaipur and 7 in Just one photo. Ranking them lower changes nothing either.
- Fix: leave them out at 4: in `pageSets` (`design/pages.ts`, `fits`) allow at most m spots when m is 4. "Another design" then has 6 designs, not 8. This overrides the limit of 2 spots a photo in start-with-photos-logic.md section 1 step 6; write that down there.
- Do not apply it to 2 photos (hold-my-hand would go; 3 is already free of repeats) or to 5 and more.
- Check: for 4, no design in the list has more spots than photos; for 2, 3 and 5 to 20 the lists are the same as on main. Then pages, arrange, again tests.
- **Owner's choice:** fewer designs (recommended) or keep a small repeated print.

## Builder B
**B3 MUST. Cause read; the same markup in a bare page does it (run).** The switch is a `<button>` inside the `<label>` (`Editor.tsx:2060-2067`, `panels/words.tsx:95-104`). A tap on a label presses the first control in it, and that is the switch, not the text box.
- **Worse, same cause:** "Hidden · tap to add" (:2069) turns the line on, then the label presses the switch and turns it off again. In the bare page it ended off, so the line probably cannot be brought back that way. "Put back" (:2062) comes before the switch, so while it shows, a tap on the word presses that instead. Confirm both in the app first.
- Fix: tie the label to its box with `htmlFor` and an id. A tap on the word then goes to the box; a tap on "tap to add" must still turn the line on when no box is there. The panel is also mounted as an unseen copy for measuring: ids must differ (`useId`).
- Check: tap the word, the switch and "tap to add"; only the last two change it, once each. Then word-creator, creator-a, creator-editor-layout.

**B1 MUST (small). Proven by run at 320.** English "Photos" has 41 px and needs 52. Hindi fits (56 of 56). Cause: "All photos" (89 px) and three 44 px buttons in one row, title set to shrink (`Editor.tsx:2845-2862`, `editor-v2.css:626`).
- Fix: at 340 px and under, less padding and gap for "All photos" (11 px is enough). Keep the 44 px height and the three round buttons. Do not hide a button.
- Check: title's scroll width is not above its width at 320, 360 and 390, both languages, also with Undo showing and the "N photos" small line; every button 44 px or more.

**B2 SHOULD. Read.** Both numbers are true: `SongSheet.tsx:247` is the song's length, :261 is the time left in the preview, and only a screen reader is told so (`timeLeft`).
- Fix: words, no change to the player: "Preview 0:30" beside the player, Hindi "प्रीव्यू". Check it fits at 320 beside the wave, and own songs and songs shorter than the preview.
- Check: visible text names the preview in both languages. Then music-song, music-copy.

**B5 SHOULD (hint), LATER (chips). Read.** The hint (`panels/items.tsx:219`) is drawn after the cut row, at the end of the photo tools. It is also marked as shown (`pq.cutAsk`, :69-71) when the panel opens, seen or not, so a person who misses it never gets it again.
- Fix: put the hint above the cut row, right under the photo. If it is still below the fold at 390x844, use the sheet's status line; do not scroll the panel by itself. Mark it as shown only once it is on screen.
- Chips over the full sheet: would need a second chip row inside the sheet or a lower full height, for every template. Not a small fix, needs its own mockup. Don't build.
- Check: short chat photo, half sheet, 390x844: hint's box is inside the visible sheet, both languages, and shows only once.

**B4 LATER. Not reproduced in 3 tries:** two small photos and one blurred one gave the same badges when added and after a reload (2 and 2). A fourth, large blurred photo gave none both times. By the rule in the spec: leave the code alone.
- Idea if it is seen again: sharpness arrives late from a worker (`quality.ts:181-200`), or the crop moves after faces are found, which changes the enlargement. Ask for the photo and the template.

## Do A and B collide?
Same file, different places: `Editor.tsx` (A: 727-737; B: 2060-2110 and 2845-2862) and possibly `editor-v2.css` (B only, if A1 is done in code). A alone: `LiveCanvas.tsx`, `App.tsx`, `drafts/*`, `design/pages.ts`, `ShareSheet.tsx`. B alone: `words.tsx`, `items.tsx`, `SongSheet.tsx`, strings. **No item needs to move.**
- A is the heavier half: order A4, A5, A2, then A1, A3. If A runs long, A5 can go to B, which touches nothing near it.
- Merge one branch, then run the other's checks again on top: A2 and B1 both change what the first screen of the editor looks like.

## Changes to the spec
1. A1: "tapped at once" is already true; ask for "seen". Name the toast.
2. A3: "drop a page" and "rank lower" do nothing here; ask for "not offered at 4".
3. A2: the check looks at the picture, not at whether the canvas was drawn.
4. B3: add "Hidden · tap to add" works. 5. B4: drop.
