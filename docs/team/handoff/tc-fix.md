# Hand-off: transitions-core fix round (branch feat/tc-fix, from feat/creator-r1-fix3 @ 0dd564aa)
Report to: lead. Findings: da/tc-review (tc-review-da.md).

## Done
- SF1: strips draw `roll` spans, plus a `fill` span only inside the last 1.5 s of the picked section with 3+ hits. One shared helper `endFills` in `engine/beat/plan.ts`, used by `compilePlan` and `SectionPicker` (same numbers, no copy). The picker's section end is start+seconds (the plan's is the end card; they differ only by the outro). qa/tc-s4.mjs:20 now counts roll hits only (this song's map has no fills).
- SF2: Creator (`!tpl.beat`) gets no `.mu-fill` (SectionPicker `fills="off"`). Creator frames keep bar-length changes. tc-s4 checks 0 strips.
- SF3: `hasVideo` also needs `look.motion !== 'none'` (tools.tsx). A 4:5 post (fmt feed45) keeps the tool and shows one line at the top of the panel: "Music plays in Reel and Story" / Hindi "संगीत रील और स्टोरी में चलता है" (`feedOnly` string, MusicPanel prop, Editor passes it). tc-s4 checks the note (en+hi) and hasVideo none/lively.
- N1 `MIN_CONF` in motion.ts. N3 strips at 35% opacity on Calm (`.mu-fill.dim`, no layout change). N5 tc-s3-equal wait 120 s. N6 mkey no longer has reel.motion/tr.
- Skipped as told: N2, N4, SF4.

## Gates (this branch)
tsc -b clean, vite build ok, trans 59447 ok, tc-s2 6757 ok, beat 4319 ok, tc-s4 36 ok, tc-s3-equal 12 cases 0 frames differ vs 0dd564aa, creator-check docs 990/990 exit 0, beat-marks 88 ok exit 0.
Not tested in UI: Calm dim (class only), Look Motion None hiding the tool (tested on `hasVideo` only).
Screens (390/360, en+hi): design/transitions-core s5/.
