# Review of feat/faces-a (three safer photo carousels)

Verdict: fix 1 and 2, then it can go to the owner. Switch steps were applied locally only.

## Findings
1. **Should fix: Photo on photo cuts ordinary captions.** On the tall print's white foot, "our last evening there" and "we stayed until sunrise" (4 words) end in "..."; the old design shows both whole. 2 to 3 words fit, smaller. On the first print only a 5-word caption is newly cut.
   Try in `over.ts`, `safe` only: `onPrint(tallP, { size: 15, w: tallP.w - 10 })`, same for `inst` (text width 78 to 86, 80 to 88). The print does not move, so faces are unchanged. NOT proved: my try probably drew from the old server.
2. **Should fix: `qa/seq-saved.mjs` has a new red line**: "59 templates are flagged (62)"; base 270ae64a gives 59. Fix: line 144, 12 to 15 (three more written in code). The handoff says no edit was needed.
3. **Owner's choice: the cover of Prints on photos is weaker.** The print goes from 214x274 to 116x140; with the sample photos the cover is mostly dark grey. In `w5-inset-b-faces18.jpg` it still covers part of the man's face. Show the owner this cover beside the old one.
4. **Note: uneven gaps, Prints on photos slide 5.** About 10 px between the first two prints, about 45 and 17 after. Try moving the second print from x 48 to 58.
5. **Note, not this branch:** `seq-saved.mjs` also fails on base: 4 `d-out-all-day` lines, then a stop waiting for the editor (Long view, Save sheet).

## Passed
- Editor, new ids, 360x800: open, add photos, word, crop, swap photos, add and remove slide, back, reopen. Same slides and photos; at most 92 of about 500,000 pixels per slide differ (old Prints on photos: 74).
- There is no control to reorder a slide in this editor; photos were swapped instead.
- Preview against saved file, cover and slide 3, all three: same picture by eye, mean difference 2 to 5 of 255 at 90 px wide (old Prints on photos: 3 to 4).
- Old `w5-over` draft across the switch, same profile (different build confirmed): opens, same id and name, all 6 saved files byte-equal.
- Template pages of Photo on photo and Long view: right text, no old id in "more like this", `Use this` opens the `-b` id. Home shows each once. Home has no search box.
- 10 slides with landscape photos, looked at small: no print touches another by accident.

## Not run
- Old drafts of `w5-long-view` and `w5-inset` across a real switch (my one Long view run did not switch builds).
- 5 photos: drawn, not looked at. `hidden.mjs` for finding 1. Phone covers not opened. The Save sheet part of `seq-saved.mjs`.
