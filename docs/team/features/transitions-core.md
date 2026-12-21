# Transitions core (one engine, beat-landed)
Status: spec round 2 (mockup sent; build after fix-3 merges) · Tier: T2 · Branch: feat/transitions-core (later) · Decisions: D-085, D-086
Report to: session_01DKV8riVgfU8UeVER97FWnd

## Goal
One transition engine for every time-based template (Personal + Creator; modes are only labels). Each template declares its change points; the chosen transition plays at every one,
timed like an editing app: the new photo/screen/text lands ON the beat, the transition fills the time before it. Reusable by the template factory.

## Non-goals
Posts, carousels, stills (row hidden). No manual per-cut editing. No new transition types in this round.

## Known today (lead + investigator 2026-12-21)
- engine/beat/plan.ts boundaries(): only cutFrames + end card. noCuts templates (wave3/wrapped12reel, countdown, wave3/ekdor) get ONE transition at the end card.
- engine/beat/transitions.ts: windows ≤250 ms, clamped 40% of segment; auto.ts autoFor = one pick per Reel (equals a named one on some templates).
- Creator motion engine (feat/creator-r1-fix3, M1: motion frames, Look Motion row look.motion, fixed 0.3 s dissolve) is a separate system.

## Rules (owner)
R1 Change points: photo cut, text change, screen/frame change, template steps (month, countdown number), end card. Declared by the template (data), not code per template.
R2 With music: change lands on a beat; transition length from the beat grid (Calm ≈ ½ beat, Lively ≈ ⅓–½, Bold = short snap before the beat). No fixed seconds cap. > ~150 BPM: change every 2nd beat (each photo ≥ ~0.8 s). Without music: template timing.
R3 Row shown only for video output (Reels, Status video), by output type.
R4 Auto = per-template varied mix, strength from Look Motion (Calm fades / Lively mix / Bold punch+whip); never pixel-identical to a named transition. Creator's 0.3 s dissolve = Creator Auto.
R5 Reuse: one module used by Personal beat engine, Creator motion engine and export (WebCodecs + native Media3 path); templates only supply change points.

## Acceptance criteria (draft; Plan DA attacks, ≥2 rounds)
AC1 Every Reel template has ≥ its visible change count of transition points (Twelve frames: 12 months + end card).
AC2 With music, every change frame is within 1 frame of a beat (downbeat preferred); transition ends exactly at the change.
AC3 Each named transition is visibly different from Auto and from each other on every Reel template (frame diff > threshold).
AC4 Preview = export (same frames), Personal and Creator.
AC5 Row hidden for non-video; no regression in existing suites; export time within +10%.

## DA round 1 (research/transitions-core-da.md on da/transitions-core bc68125)
MUST taken all 5: one Schedule {land,len,type} for preview/export/tiles/QA (replaces boundaries() + Creator frameAt/CUT); change points as data {kind,scope,keep,land}; window wholly before land, length from beat grid + strength, punch ≤3 f tail, clamp 0.45 gap; tempo/overflow rules (unit 2 >150 BPM, must never dropped, low conf = no music); Auto strength mix never equal to a named one. Owner answers D-087 (Creator with music IN this round; Personal gets Look Motion).

## Fills / rolls (owner 2026-12-21, D-089)
Fast fills (tak-tak-tak) must drive very fast changes. Reuse music/hits.ts rolls (plan.ts already cuts on Hit[]): in a roll, Lively/Bold change on each roll hit (hard cut or ≤2 f flash; window clamp makes long transitions impossible), Calm ignores rolls. Extend the roll rule: a fill that ends at the END CARD / end of the chosen section counts like one before a drop (today: no drop after = no roll). Out of photos → repeat-punch on the current photo (zoom/flash steps), never a black or repeated-wrong frame. Mockup clip 5 used only the beat grid (missed the end fill).

## Mockup (owner asked first, before build)
Clips 9:16 for: Twelve frames (Personal noCuts), one Personal photo-cut Reel, one Creator template, Countdown. Before vs after, with music, a beat marker overlay. On design/transitions-core; owner review page.

## Owner calls (D-090)
- Creator Status: no song by default; without music, changes use a steady rhythm (Lively no-music = 9 f fade, as today).
- Creator Auto: mostly dissolves, occasional zoom/slide on strong beats.
- 4:5 music and beat-landed transitions: LATER; 9:16 only this round.

## Fill strips on the waveform (D-091)
- SectionPicker shows a short bright strip under the ticks for every roll/fill (music/hits.ts), across the whole song. Same roll list the Schedule uses, so what the user sees = where changes speed up. Unclear beat: no strips. Slice S4 (UI+QA); QA: strip x-range matches the roll times (±1 px), none for Calm-irrelevant songs without rolls.
