# Small faults, round 5 (branch `fix/small-faults-5`)

No look, design or template file changed. Check for the fixes: `qa/small-faults-5.mjs` (dev server; parts `hole back edit over month`).

| # | What was wrong | What changed | Check |
|---|---|---|---|
| 1 | Arrange again with a photo spot left empty filled it with a photo already in the post. | The button is off (the grey look it has already) while a counted photo spot is empty (`useAgain.ts`). | `hole` |
| 2 | A tap on one spare, with no empty spot, adds a slide and can take two spares. | **Nothing** (see below). | |
| 3 | Back from a post opened from the Drafts list went to Home. | The list shows again. Home keeps its scroll place. A tapped notification still leads on from Home (`App.tsx`; tried once with the fake app shell, not in a committed check). | `back` |
| 4 | Another design could write over an edit not yet redrawn (both ways: same draft, new draft). Check again and Arrange again were already safe. | Another design makes its change only on the post it was worked out for; else the press says it did not work, and a copy made for it is removed (`useAgain.ts`). | `edit` |
| 5a | "Not checked" without Check again after Another design with a photo behind the post. | **Nothing**: not reachable today (see below). | |
| 5b | Over 20 picked: faces not checked was never said. | The line says the first-20 sentence and then the existing "Faces in N photos were not checked." with Check again; the first 20 stay said afterwards (`line.ts`, `Editor.tsx`, `useAgain.ts`). | `over` |
| 6 | A month the app had filled in ("March 2027", "MAR '27", "MARCH") was listed as an example word. | Left out like a date of today (`ExampleWords.tsx`). This ends the note in first-time-2-ui.md that a month stays listed. | `month` |

## Why 2 is left
The new slide takes its spots' worth of spares, the tapped one first; with one spare and two spots one spot stays empty. Nothing on screen says otherwise: the strip moves to the new slide, the spare count drops, Undo takes it all back.
Taking one only would leave an empty spot, which is saved as a repeat of another photo. A one-photo slide is not there in every design, and picking it would break the order of the design's pages.

## Why 5a is left
Only a slot held behind the post hides the button there, and only `d-out-all-day` has a photo behind. It is not one of the designs "Start with your photos" or Another design offers (`forAny`). When such a design is made to work with them, `checkable` in `useAgain.ts` should count only the slides' spots.

## Check scripts
- `first-save.mjs words`: the successors of two retired designs. `scroll-lock.mjs`: asks whether the tapped card is where it was. `drafts.mjs` and `back.mjs`: Back from a post opened from the list expects the list. `design-engine/swp-again.mjs`: the first-20 line may be followed by the faces sentence.
- `line.test.mjs`: two expectations gained `late` on row 2.
- `nativesave.mjs`: not changed, its old discard lines were brought up to date before this round; it passes.

## Left
- **App fault, `scroll-lock.mjs` is red for it (on main too):** after the first draft, Back to Home shows the tapped card about 140 px lower.
- `scroll-lock.mjs` also fails on main: CREDITS does not come back to its place, and the `cap` case stops the script (no word box found), so `cap` does not run.
- Check again's tap target is 22 px high in effect: the page chips lie over its lower part (on main too).
- A file that did not open (row 1) still hides "faces not checked".
- The Drafts list comes back at its top and sorted by date.
