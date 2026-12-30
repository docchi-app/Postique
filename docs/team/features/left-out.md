# Photos left out (start with photos): plan (lead, 30 Dec)
Found by the big sets review. Measured by the lead on live designs, 6 to 20 test photos, 4 draws each: no live design leaves out more photos than its fullest allowed set of pages does. But the line under the post often says "1 photo moved…" while 1 to 8 photos were left out.

1. **Say it (live fault).** `src/engine/design/line.ts`: row 10 ("N photos did not fit. They are under Photos.") comes before rows 4 to 9. Rows 1 to 3 stay first. `useAgain.ts` `lineFor`/`arrange` keep some lines by row number: read them and see that no true "did not fit" is hidden or kept when false. Row numbers and words do not change. Change the table order note in `start-with-photos-logic.md` section 5.
2. **Keep the photos.** `src/engine/design/pages.ts` `pickPages`: a set of pages may win over the fullest one only if it leaves out at most 2 photos more than the fullest allowed set. Filter before `LOOK` cuts the list. A design for 18 photos must never give a 4-slide post for 17. Correct section 11 rule 2 of the logic file.
3. **From how many.** A design may say `from: N` (its JSON, checked by the compiler's shape check, handed on in `Template.design`): "start with photos" and "Another design" do not offer it below N photos. Opening it from Home is untouched. No live design uses it.

Checks: `line.test.mjs`, `pages.test.mjs`, new cases for each (they must fail before), `arrange.test.mjs`, `again.test.mjs`; an old-against-new run over all OFFERED `any` designs, 3 to 20 photos, 3 draws each: list every design and count where the pages or the order differ. Expected: none or few. Build and `test:trending`.

## Built (30 Dec)
All three jobs are on `fix/left-out`. Each new test was seen to fail before its change. Old against new (from main at 1301e3a): 24 OFFERED `any` designs, 3 to 20 photos, 3 made-up draws each, with and without the full arrange: no difference in pages or order. Job 2 cannot change a live choice today: no design's first 3 sets (`LOOK`) include one that leaves out over 2 more than its fullest, for 1 to 20 photos. No live design says `from`.
