# Review of `fix/left-out` (284e856), 30 Dec 2026

**Verdict: READY.** No MUST. One SHOULD (a decision for the lead), four LATER.
Checked on the dev server with touch taps, 390x844 and 360x640, Chromium only.

## MUST
None.

## SHOULD
1. **"Faces were not checked" still hides that photos were left out, on the first screen.** Seen. `src/engine/design/line.ts:55-57` (row 3 before row 10), and "Arrange again" keeps rows 1 to 3 (`src/ui/useAgain.ts:245`).
   - On the branch as it is, 20 photos: "Faces in 6 photos were not checked" with 1 photo left out, and it stays through "Arrange again" and Undo.
   - How big it can get: with `from: 17` put on December (throwaway) and 16 photos, the first post said "Faces in 6 photos were not checked" with 7 of 16 not in it. After "Check again" the line said 7 did not fit, which is right.
   - The plan says rows 1 to 3 stay first, so the code is to spec. But many photos on a slow phone is just when both can be true.
   - What softens it: the Photos header ("9 in, 7 not used") and the count on the tray are right, and Photos is open at the start.
   - Choice: leave it, or put row 10 before row 3 and keep the "Check again" button some other way (it hangs on row 3, `src/ui/Editor.tsx:854`).

## LATER
2. **"Only the first 20 photos are used." is not true when one of the 20 is left out.** Seen: 23 picked, 19 in, 1 not used; the line never changes (row 2, `line.ts:54`, `useAgain.ts:37`). Older than this branch. The Photos header is right.
3. **Back at the first order, the line goes empty while a photo is still left out.** Seen: 10 photos, Another design three times, tap a spare photo to place it (the line goes, as planned), Arrange again nine times. Presses 1 to 8 say "1 photo did not fit", press 9 (back to the first) says nothing with 1 still not used. `useAgain.ts:246` gives back the line remembered from before, which was empty. Older than this branch; nothing false is said.
4. **"Check again" cannot work on a `from` design with fewer photos than its number.** Read, not seen. `useAgain.ts:327` asks for the open design through `pageSets`, which is empty below `from`, so each press would say "That did not work". I found no way there: removing a photo clears the line and its button. Only a photo file that stops being readable between opening and the press would do it.
5. **`from` is not checked against what the design holds** (`src/engine/design/validate.ts:153`). `from: 17` on a design with 8 spots passes and is then never offered to anyone (it needs room for half the photos). A mistake in a new design would be silent.

## The questions asked
- **Is the line ever false or stale?** Not in anything tried, apart from 2 above. In every step that said "did not fit" the number was the number of photos not in the post, by the stored draft (or the tray, where the draft was still being saved). Tried with 10, 16, 17, 18, 20 and 23 photos: Another design up to 5 times and round to the first again, Undo up to 3 times, Arrange again, place and drop a spare, remove and add photos, reopen the draft. A change of photos clears the line. It is not stored, so a reopened draft has none and no old draft can show an old one.
- **360 wide:** one line, no overflow, English and Hindi.
- **Does it hide the moved rows' news?** Yes, the reason for a move is not said when a photo is also left out. I think that is right: the order is on screen, a missing photo is not. With no photo left out the moved rows are as before.
- **`from: 17` open with fewer** (throwaway on December, not committed): started with 17, removed one. Arrange again works; five presses of Another design gave five other designs, not December; Undo works; reopening the draft works, then Arrange again and Another design. Add a photo, 17 again: December is offered again. No crash, no dead button, no page error. Opened from Home there is no pick, so neither button shows (read).
- **Plain words, older drafts:** the plain version carries `from` (test P8, and December is one). A design without the field counts as 0 (`src/engine/design/pages.ts`, `allowed`). `from` is not written in drafts.
- **Job 2, old against new:** 24 offered designs, 1 to 20 photos: the 480 lists of sets are the same, and so is the set chosen in 7,680 runs of `pickPages` with every pattern of faults in the first three sets. No live choice changes, as the builder says.
- **Do the new tests fail on the old code?** Yes. Old `src`, new tests: `line` 2 fail (the changed pair, and the new one), `pages` 2 fail (P7, P8), the others pass.

## Run
- `node --test` arrange, line, pages, again: 47 of 47. Build: passes.
- `small-editor.mjs swap` at 360: 8 of 8. `first-photo.mjs pick` at 360: 23 of 23.

## Good to know
With 19 or 20 photos only December is offered, so "Another design" is grey there; the same on main.

## Not checked
A real phone, other browsers, `test:trending`, the two coming designs themselves, a file that cannot be opened (row 1) in the app, "make room": I found no button of that name, and took it as placing a spare photo, which adds a slide.
