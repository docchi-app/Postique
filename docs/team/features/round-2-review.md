# Review of `fix/small-2` (442400ed), 27 Dec 2026

**Result: nothing found that must be fixed before release.** One small new fault, one trade-off to know about, three older ones.
Checked on the dev server (new version against `origin/main`), 360 wide unless said, Chromium only. Probes: `qa/round2/`.

## Must fix before release
None found.

## Can wait
1. **Home still moves 12 px with bigger text and a draft that can't be opened.** Seen. New (on main the whole row jumps in, so this is still better than main).
   - Steps: `W=412 ZOOM=1.3 node qa/round2/home.mjs brokenMix` (text 130%, one draft of a removed design and two normal ones), reload Home.
   - Happens: kept row 133 px, real row 145 px, so the page moves 12 px. In Hindi with only that draft it moves 3 px the other way.
   - Should: no move. Why: `RowSpace` has one-line texts (`src/ui/DraftRow.tsx:105`); a "can't open" card may wrap to two lines (`.dc.broken` in `src/ui/drafts.css`). At normal text size it does not happen.
2. **A drafts list slower than 2 s moves Home twice; one that never answers moves it once.** Seen; it is the chosen 2 s limit, not a slip.
   - Steps: `node qa/round2/home.mjs late,hang`. Late (3 s): 206, then 64 at 2.6 s, then 206 at 3.6 s. Main would move once (late) or never (hang). `ROW_WAIT`, `src/ui/DraftRow.tsx:102`.
   - Should: your call. How often a real phone needs over 2 s was not measured.

## Old, same on main
3. **Two quick taps on Undo open what is under the message.** Seen on both versions: the message lets touches through at once, so the second tap opened a design. The draft does come back. `node qa/round2/undo.mjs twice`; `src/ui/undoToast.ts:27`.
4. **A tap where Undo was, after the app was in the background, opens the card under it.** Seen on the new version. The offer is gone, as A4 asked; the tap goes to the page.
5. **Phone turned sideways: the tool panel's body has no height** (panel 50 px, body 0) for a carousel with 130% text. Seen on both versions. Single and Creator posts do the same on the new version; not run on main.

## Tried, and it held
- **Saved images are the same as on main**, equal hashes, each saved twice in a row: carousel with 3 photos, the same with the Mono filter, "One long sentence" with 1, Profile puzzle (six 2160x2880 files). The editor's picture was unchanged after saving.
- **Cancel** on a 6-photo carousel with its video, at 0, 60, 150, 300, 500, 800, 1200, 2000 and 3000 ms, Save pressed again straight after each: no error, no warning. The 5 images saved after that are the same as on main. Bitmaps left open afterwards: 0 (main: 78).
- **Home's space**, no move: 0, 1, 4 and 10 drafts, all saved, mixed, removed design, newer version, Hindi; 130% text with normal cards. First start after the update, or storage blocked: one move, as on main.
- **Undo**: after a delete, after a reload at once (the draft is gone and the row note says none), after coming back from the background (no dead button).
- **The copy from "Another design"**: after Undo and leaving, one post is left. If the copy was opened in a second tab, or its card was tapped the moment Home came back, it stayed and typed words were stored. I did not find out what keeps it in those cases; the check in `dropTwin` (`src/ui/useAgain.ts:85`) and the delete are separate steps, so a tiny gap remains (read only).
- **Tool panel**, 130% text, carousel, single, Creator: no measuring copy left, every tool starts at its top, same size after a turn and back, after a keyboard-sized window, and after a made-up "fonts loaded" event.
- **How a saved draft looks**: nothing in the diff touches drawing or the stored format, and the image hashes agree. One new storage key, `pq.draftrow.v1`, holds one digit.

## Not proven, though run
- **Videos**: mp4 files differ between two saves of the same version, on both versions, so hashes say nothing. Pictures inside them were not compared.
- **Two deletes in a row**, and Undo after opening another draft: my taps did not land (on main either), so these paths are untested.

## Not tried
- End slides: only read (`tailFor` gives back the same slide or none, `src/engine/doc/compile.ts:195`, so the match by slide should work). The list of designs gives every carousel one end slide, so "more than one" has no design to test. Two, none or empty words were not run.
- Cancel and the copy without sound (its own path, only read); closing the sheet or leaving during that copy; storage full; low memory.
- Two tabs deleting drafts; the ✕ on spare photos, Tips and Swap by touch (the builder's `qa/small-editor.mjs` covers these; not repeated).
- A real keyboard, a real late font, a real phone, Safari.
