# Review DA: Ek Dor (w3-ekdor), branch feat/season-1-kite @ a4ba872
Reviewer: Review DA, 2026-12-18. Report to: the lead. Spec: features/season-1.md (DA outcome MUST 4). Design: scout/2026-12 travel-kite.*.
Line numbers are for `src/templates/wave3/ekdor.ts` @ a4ba872 unless another file is named.

## Verdict
The engine work is solid: draw() is pure, the camera is cached per plan, there is no panorama bitmap, and exports and perf are fine.
The problems are in **timing and look**. In Short (the Home card and the default export) every photo rests for well under a second, the caption cannot be read, and the print sits off-centre, clipped at the right screen edge. The kite is about 2.5× smaller than in the approved mockup.

## MUST (3)

**M1 Short is too fast to read, and the camera never settles (MUST 4 k ≥ 2, AC4 "photo rest centred", mockup rest 1.0 s).**
`scene()` gives Short only ~1–2 beats a station (`pitch = free/5`, :231; `unit` 0.5 / 0, :233; rest = max(0.6·gap, gap−1), :242).
From `node qa/ekdor.mjs` (schedule lines):

| Short | stations at beats | rest per photo |
|---|---|---|
| no music (Home card, default) | 2, 3.5, 5, 6, 7.5 | 0.48–0.72 s |
| 90 BPM | 2, 3.5, 5, 6, 7.5 | 0.40–0.60 s |
| 120 BPM | every 2 beats | 0.60 s |
| 60 BPM | every 0.8 beat (not on beats) | 0.48 s |
| 45 BPM | every 0.4 beat | 0.32 s |

The mockup holds each photo for 1.0 s (`rest:1.0`, stations every 1.5 s, travel-kite.video.html:143,146).
- The caption is at full opacity only from tL+0.3 to tRest−0.05 (:622): 0.37 s at no music, 0.05 s at 90 BPM, and never at 45 BPM.
- The spring (w = 12, :252) has not arrived when the rest ends. Measured left/right mat margin at mid-rest, 360 px frame: Short no music 6/0, 5/0, 9/0…; 60 BPM 7/0, 0/0, 0/0; 120 BPM 5/0…8/0. The right edge of the mat is cut at **every** Short rest. Long is centred (2/2 ± 1).
- Before the first photo there are 1.6 s of empty sky (2 beats at 0.8 s); the mockup lands photo 1 at 0.5 s.

Repro: `node qa/ekdor.mjs` (schedule lines). Frames: `qa.shot({id:'w3-ekdor', reel:{len:'short',tr:'auto'}, t:4.24})` shows the print clipped on the right.
Fix direction (lead to pick):
- (a) Short shows 4 stations (the spec table's "Short 4 photos"; slot 5 only in Long);
- or (b) Short gets a 1-beat intro, a ≈1.2 s pull-back and rest ≥ 75% of the gap;
- and in either case, during the rest hold the camera target at the station x (or raise w in Short) so the print is centred at rest.

Then re-check that photo area is ≥ 60% and that the safe-zone check passes.

**M2 The kite is about 2.5× smaller than the approved mockup (AC1).** `KITE_S = 0.72` (:55) gives a kite ≈ 30 px tall in a 360-wide frame. The mockup's kite is ≈ 75 px and is the hero of every frame (travel-kite.png frames 01–03).
On the 130 px Home card it is a ~10 px speck (builder shot ui/390x844-en-home.png shows no visible kite or photo).
- Fix: scale the kite to ≈ 1.6–1.8 and let its tail overlap the top mat, as the mockup does.
- Keep the photo area ≥ 60%: the kite sits over the sky strip and the mat, not the photo.
- Repro: compare probe frame t = 2.0 Short with mockup frame 01.

**M3 qa/wave0-editor.mjs is now red because of this branch (AC7).** On the branch build: `FAIL Home: Personal leads with Photo dump … (Ek Dor: the kite reel | Photo dump | …)` and the Hindi twin.
- On base feat/season-1 only the two "Personal | Creator counts" FAILs show (they are pre-existing).
- Update the Home-order assertion to the new seasonal lead. Coordinate with Wrapped, which must lead Home until ~5 Jan: homeSplit.ts:47 puts Ek Dor first on Personal today.
- Repro: `URL=<preview> node qa/wave0-editor.mjs` on both builds.

## SHOULD

- **S1 Pull-back: the small print loses contrast with long text.** With a 2–3 line closing line, `sub` and `tag` (:665–673) drop onto the bright horizon glow at y ≈ 280–310. The 9 px tag in `mix('#E9A27A', accent)` is barely readable (long EN / realhi, and 9 of 9 packs).
  - Fix: anchor the block's bottom above y ≈ 260, or extend the dark wash (:644, 0→337) under the tag.
  - Repro: `qa.shot({… text:'en', t:T−0.1})`.
- **S2 At fast tempos Long spends more time gliding than resting.** Rest is capped at 4 beats (:242), so at 175 BPM Long each station glides 1.7 s and rests 1.37 s, with mostly sky and roofs on screen.
  - Fix: cap the glide in seconds (≈ 1 s) instead of capping the rest in beats.
- **S3 Home card shows no photo.** The leading Personal card ("Reels with music" row and grid) plays live from t = 0, so it opens on sky and roofs for 1.6 s and loops back to that every 9.6 s (builder shot ui/390x844-en-home.png). Folds into M1. Otherwise start Home cards at stillBeat, or shorten the intro.
- **S4 The pull-back sprite is oversized.** `printSprite` (:339–360) builds up to k = 3 → a 1008×1302 canvas per photo (≈ 5 MB). At export k = 2.75, so 5 photos ≈ 22 MB, on top of the preview's set. That is iOS canvas-budget territory, for prints drawn at s ≤ 0.9 that end at s ≈ 0.18.
  - Fix: cap k at what the pull-back needs (e.g. 2 steps, or ≤ 1.5).
- **S5 Hindi time copy.** `t1: '14 जन · सुबह 6:40'` (wave3/index.ts DRAFT_COPY): "जन" is not a natural abbreviation; use "14 जनवरी · सुबह 6:40".
- **S6 First frame.** At t = 0 the kite is half off the left edge (probe intro-0). Start it at x ≥ 40 or fade it in.

## LATER
- The photo area at rest is 60.2% (mockup 64%), right at the AC1 floor. Any later change to the kite, captions or type will need a re-measure (keep the qa/ekdor.mjs §2 check).
- The purity check in qa/ekdor.mjs §3 uses sample photos at one scale. Add real photos plus a scale-3 render in between. My probe: still identical after a scale-3 render and another plan's render.
- `stillBeat: 2` with a 1-beat intro (nb < 8, :228): the still shows station ~2 mid-unroll at 30/45 BPM Short. Harmless.
- Words tool (Hindi shot ui/390x844-hi-words.png): the caption's highlight box shows over the roofs while the caption is faded out. This is probably generic editor behaviour; check whether the box should follow text alpha.
- Notification: "Ek Dor: the kite reel just dropped" fires as soon as this merges. Fine for 8 Jan, but not if it merges with Wrapped before 25 Dec.

## What passed (evidence)
- qa/ekdor.mjs: all ok. 16 schedules (none/30/45/60/70/90/120/175 BPM × Short/Long), photo area 60.2–60.3%, purity, safe zones in 5 text modes, no console errors.
- Purity, extra probe: real photos at the pull-back (sprite path), rendered again after a scale-3 render and after another plan's render: identical.
- `cached()` (travel.ts:210): a WeakMap per BeatTiming plus an 8-entry shape map. The camera is a Float32Array of T×240 (≤ 4.8 k floats): fine.
- qa/same.mjs (URL_A = feat/season-1 dev, URL_B = branch dev): carousels 179/179 identical, stories 117/117 identical.
- qa/video.mjs ONLY=ekdor|beatdump: all video checks passed.
  - Ek Dor Short/Long × none/70/175: frame counts as wanted, H.264 High 1080×1920.
  - Long 70 BPM 11.7 MB, Long 175 BPM 12.3 MB (cap 15).
- Perf, 4× CPU throttle (CDP), 1080 px, real photos, transition auto. p95 by run:

  | | Short run 1 | Short run 2 | Long run 1 | Long run 2 |
  |---|---|---|---|---|
  | Ek Dor | 123 ms | 121 ms | 119 ms | 121 ms |
  | w2-beatdump | 134 ms | 127 ms | 139 ms | 130 ms |

  Ek Dor's max frame is 190 ms vs 278 ms for beatdump. Ek Dor is not slower.
- Unthrottled at 540 px (qa/ekdor.mjs PERF=1): Ek Dor p95 6.8–7.4 ms vs 6.0–6.3 ms (≈ +1 ms, as the builder said).
- 9 type styles × Hindi (rest frame and pull-back), long EN, long HI: nothing clipped, Devanagari shapes correctly (spaced() handles it by word), the right strip stays clear.
- Placeholders (all 5 `ph`): grey prints with "+" at rest and in the pull-back. No errors. `photos[i % len]` with 0 photos → cover(undefined) dark box.
- qa/notify-ids.mjs and qa/notify-copy.mjs: ok (26 ids; "Ek Dor: the kite reel just dropped…" is 67 characters).
- `tsc --noEmit`: clean. Bundle: main chunk +16 KB (810 → 826 KB).
- qa/drafts.mjs: 139 of 140. The one FAIL (AC1 `.a-sheet [role=tab]` timeout) is the same on base. The draft codec does not depend on the template (reel field), so qa/drafts-reel.mjs was not re-run.
- qa/back.mjs: no FAIL lines on branch or base.
- Not run: qa/reels-exports.mjs, qa/exports.mjs (qa/video.mjs covers the Ek Dor exports), qa/safezones.mjs full sweep (qa/ekdor.mjs §4 covers the strict Reels lint), qa/reels-ui.mjs.
