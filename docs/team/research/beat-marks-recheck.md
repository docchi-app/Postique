# Beat marks: Review DA re-check (round 2)
Branch feat/beat-marks @ 55290eb vs round-1 @ 71a6512. Shots design/beat-marks r2/ @ 5fa5aa3. Report to: session_01DKV8riVgfU8UeVER97FWnd.
Ran myself: `npx tsc --noEmit` + `tsc -b` green, `npm run build` green, `node qa/beat-marks.mjs` 62 ok / 0 fail, 2 runs (360 en+hi, 412, 1280; Personal + Creator; half + full).

**Verdict: PASS**

- B1 fixed. The toast (hooks.ts) uses the same rule as MusicPanel `unclear` (no beats, or numeric conf < MIN_CONF imported from hits, not copied). New `beatUnclearToast` en "Beat unclear: ~N BPM", hi "बीट साफ़ नहीं: ~N BPM", and no "0 BPM" when bpm is 0. Shot 360-hi-*-unclear: the toast reads "बीट साफ़ नहीं: ~118 BPM" and the line reads "~118 BPM". They agree.
- B2 fixed. The note now sits under the Synced switch. At the half detent the picker track top is the same with and without the note (360: 773, 412 Personal: 858, 412 Creator: 790), so it is no worse than base. Personal at half: the track is already under the fold (736/851) in the no-note case too (pre-existing, not this diff). Creator at half: the picker is inside the sheet (checked by the script, shot 360-hi-creator-unclear-half).
  Note for the lead: at 360 the note itself (y 912) sits below the fold at both detents until you scroll. The toast now says "unclear" up front, so I accept this.
- S1 fixed. Lime ticks use `< t1 - eps` and are clamped to the box's inner edges [ceil(boxX)+2, floor(boxX+boxW)-2]. Script: 0 lime px outside the box at the start, middle and end, at every viewport.
- S2 fixed. The box-start tick is clamped just inside the 2 px border and is visible in the shots.
- S3 fixed (synthetic). The script taps the output with a 120 BPM click track: 10/10 flashes, flash minus click median 17 ms (range 0..34 ms, i.e. within 1–2 frames). It also makes an audible clip. Nobody has checked on a real phone with BT earbuds yet; that is still the owner's eye/ear check, not a blocker.
- S4 fixed. Colours are read once per (w, song.id) into a ref. That effect is declared before the draw effect, so it runs first. Drag no longer calls getComputedStyle.
- S6 fixed. Edge checks at start, middle and end, with the ring 2 px clear.
- Not asked and still open: S5 (`--tick` / `--tick-on` not defined in CSS; JS fallbacks used). Low risk; it can go to the backlog.
- Regressions: none found. Diff is limited to strings, hooks toast, the note move and the SectionPicker draw. Postique and confident songs show no note. 0 console errors at all viewports.
