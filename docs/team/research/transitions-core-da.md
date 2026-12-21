# Transitions core: Plan DA round 1
Date 2026-12-21 · Spec: features/transitions-core.md · Decisions D-085, D-086 · Code read: main @ 90897e4, feat/creator-r1-fix3 @ f12bee3.
Scope: map, module shape, AC attack, pre-mortem, migration order. No build.

## (a) Where transitions and cut timing live today

### Personal beat engine (main)
| What | Where | Note |
|---|---|---|
| Plan spec (cutEvery, outro, noCuts, autoPref) | `src/engine/beat/types.ts:10-28` | template data, but only photo cuts + end card |
| Cut grid + hits (roll/accent/drop), MIN_SEG_FRAMES 9 | `src/engine/beat/plan.ts:22-78, 112-176` | cuts ON a beat frame (good); `noCuts` skips all cuts and hits (`:150,158`) |
| No-music grid: 0.8 s per cut | `plan.ts:5, 107-108` | |
| Transition points = cuts + end card | `plan.ts boundaries() :169-175` | the only list every consumer reads |
| Auto pick | `src/engine/beat/auto.ts:16-24` | downbeat (`beat % 4`) → `autoPref`, else pool[(ci·7+3)%4] by bpm/energy |
| Windows 0–250 ms, straddling the cut (pre + post), clamped to 40 % of segment | `src/engine/beat/transitions.ts:10-18, 48-67` | **centred on the cut, not before it** |
| Mix painters (fade, slide, whip, glitch), zoom scale, flash wash | `transitions.ts:118-179, 96-110` | incoming side is a FROZEN frame (one render per cut) |
| Frozen / scratch helper canvases | `transitions.ts:183-235` | |
| Wiring into the frame painter | `src/engine/render.ts:92-167` | `live` gate: off for stills, views, strips, dry runs (`:95`) |
| Draft value `reel.tr`, v:1, 8 ids | `src/engine/beat/choice.ts:8-37` | |
| UI row + tile preview | `src/ui/reels/TransitionRow.tsx`, `ReelPanel.tsx:31`, `Editor.tsx:1779` | row shown when `tpl.beat`, not by output type |
| Reduced motion: preview Auto → Fade | `src/ui/LiveCanvas.tsx:356-359` | **intentional preview ≠ export** |
| Templates with `beat` | flashcut (cutEvery 2, outro 4), beatdump (cutEvery 1, 8 slots), countdown (noCuts, outroAt 4), wave3/wrapped12reel (noCuts, own month schedule in `wrapped12reel.plan.ts`, half-beat starts), wave3/ekdor (noCuts, NO end card → **zero** transition points, not one) | only 5 Reel templates |

### Export (main)
- One path: `src/engine/export.ts:966` → `record(c, dur, t => renderFrame(..., video=true))` (WebCodecs rungs A/B, MediaRecorder fallback). Same `renderFrame` as preview, so transitions are shared already.
- Native Android (`android/.../VideoTranscodePlugin.java`, `src/platform/transcode.ts`) only transcodes webm+wav → mp4. **No transition code on the native side**; R5's "native Media3 path" needs nothing beyond the JS frames. Keep it that way.
- Status video slide pan (`export.ts:~1040-1065`) renders with a view → transitions are off there by the `live` gate.

### Creator motion engine (fix-3)
| What | Where | Note |
|---|---|---|
| Fixed timing: `frameSeconds(n)` 5/4/3/2.4 s, ≤24 s | `src/engine/doc/motion.ts:23-31` | no beat grid at all |
| `CUT = 0.3` s dissolve | `motion.ts:21`, painter `export.ts:1003-1028` | window wholly BEFORE the frame start (already "lands on the change"); both sides LIVE (2 renders/frame), incoming runs its own motion at `lt − T` |
| Loop: last frame dissolves into frame 0 at rest | `export.ts:1013, 1020` | a seam transition Personal does not have |
| Look Motion `look.motion` calm/lively/bold/none | `motion.ts:12-17`, `creator/panels/look.tsx:199-205` | Creator only. 'none' = no video |
| Preview Play | `creator/MotionPlay.tsx:89,123` | same `motionPainter` (good), wall-clock |
| Music | none: "Silent (music is added by the Share sheet's own path)" `export.ts:988-990` | **Creator frames cannot land on beats today: the song is chosen after the frames are timed** |
| 4:5 feed | one clip per slide (`motionPlan`) | no change points → no transitions |

## (b) The one module

Location `src/engine/trans/` (pure, no DOM except `render.ts` adapter). Four parts, types only:

```ts
// 1. Change points: template DATA (or a pure function of the grid for templates that schedule themselves)
type ChangeKind = 'photo' | 'frame' | 'text' | 'step' | 'end';       // step = month, countdown number
type ChangeScope = 'full' | 'local';                                    // full = whole picture changes; local = only text/one element
type ChangeDecl = {
  kind: ChangeKind; scope: ChangeScope;
  /** Where it falls with no music, in the template's own units (beats of its fixed grid, or seconds for Creator). */
  at: number;
  /** Must this change be shown at all? (12 months: yes. An extra photo pass: no.) */
  keep: 'must' | 'may';
  /** Template-preferred landing: on a bar's first beat (end card, reveal) or any beat. */
  land?: 'down' | 'beat';
};
type ChangeSource =
  | { kind: 'grid'; every: { short: number; long: number } }           // photo cuts as today
  | { kind: 'list'; points: (g: Grid) => ChangeDecl[] };               // countdown, wrapped12, ekdor, Creator frames

// 2. Grid = the time base the scheduler lands on
type Grid = {
  fixed: boolean; bpm: number; frames: number;
  beatFrames: number[]; downbeats?: number[];                           // use the song's downbeats (music/types.ts has them; unused today)
  unit: 1 | 2;                                                          // 2 = every 2nd beat (> 150 BPM, D-086)
  conf?: number;                                                        // < threshold → treat as no music (beat unclear)
};

// 3. Scheduler output: what every consumer reads (replaces boundaries())
type Change = {
  i: number; kind: ChangeKind; scope: ChangeScope;
  land: number;        // frame where the new picture is fully in (on a beat unless offGrid)
  len: number;         // transition frames, all BEFORE `land` (tail allowed only by the type, see `tail`)
  type: Concrete;      // resolved (Auto already picked)
  offGrid?: 'half' | 'squeezed';                                        // could not land on a whole beat, and why
};
type Schedule = { changes: Change[]; frames: number; loopSeam?: Change };
declare function schedule(src: ChangeSource, grid: Grid, choice: TrChoice, strength: Strength, seed: number): Schedule;

// 4. Renderer: one painter, two kinds of "incoming"
type Strength = 'calm' | 'lively' | 'bold';
type TrChoice = TransitionId;                                           // unchanged ids, so old drafts keep working
type Side = { paint(cv: HTMLCanvasElement, frame: number): void; live: boolean }; // Personal: frozen incoming; Creator: live incoming with own motion
declare function paintChange(ctx: CanvasRenderingContext2D, c: Change, f: number, out: Side, inn: Side): void;
declare function lengthOf(type: Concrete, strength: Strength, beatFrames: number): { len: number; tail: number }; // Calm ½ beat, Lively ⅓–½, Bold snap 2–4 f + tail
declare function autoMix(points: Change[], strength: Strength, templateSeed: number): Concrete[];
declare function rowVisible(output: 'reel' | 'status-video' | 'story-video' | 'post' | 'carousel' | 'still' | 'creator-feed45'): boolean;
```

Rules the scheduler implements:
1. Beat unit: `unit = bpm > 150 ? 2 : 1` (reported tempo; this also fixes double-tempo detections of 75–80 BPM songs).
2. Each `ChangeDecl` maps to the nearest allowed beat (downbeat if `land: 'down'`); ties go later. Two changes never share a beat.
3. Too many `must` changes for the beats (wrapped12 at 160 BPM Short: 13 changes in ~12 beat units): drop to `unit 1`, then half beats, marked `offGrid: 'half'`. Never drop a `must` change. `may` changes (extra photo passes) are dropped first.
4. Too few changes for the beats (5 photos, 24 beats): stride = cutEvery × unit, photos cycle as today (`seg % slots`).
5. Transition sits in `[land − len, land)`. Punch types (flash, zoom, glitch) may keep a short `tail` (≤ 3 f) after `land`, because an impact that ENDS on the beat reads late. `len ≤ 0.45 × gap to previous land` (replaces the 40 % clamp).
6. No music or `conf` low: template timing (`at`), same length rules on the fixed grid.
7. `scope: 'local'` changes get the timing only; the chosen full-frame transition is not painted over the whole frame (a slide of the whole Reel for a countdown digit looks broken). The template animates its own element, landing on `land`.

## (c) Attack on the draft ACs

| AC | Problem (evidence) | Corrected |
|---|---|---|
| AC1 "≥ visible change count" | Counts are not defined per template; ekdor has 0 points today, not 1; Twelve frames has cover + 12 months + end = 13 changes, not 12+1. | **AC1** Each Reel template declares its changes in data; QA lists them per template and the count equals the spec table (flashcut, beatdump, countdown 3·2·1+reveal, wrapped12 cover→12 months→end, ekdor stations, each Creator frame + loop seam). |
| AC2 "within 1 frame of a beat, downbeat preferred; ends exactly at the change" | (i) wrapped12 starts months on half beats by design (`wrapped12reel.plan.ts` header) → fails at fast tempos; (ii) frame rounding of 30 fps vs song beats already ±0.5 f; (iii) "ends exactly" is wrong for flash/zoom impacts; (iv) "downbeat preferred" untestable without saying when. | **AC2** With music (conf ok): every `land` is a beat frame of the grid's unit (±0 f after rounding), except changes marked `offGrid`, which are on a half beat; `land: 'down'` changes (end card, reveal) are on a downbeat. The transition occupies `[land − len, land + tail)`, `tail` 0 for mix types, ≤ 3 f for punch types. >150 BPM: no two lands closer than 2 beats unless `offGrid`. |
| AC3 "each named visibly different from Auto, frame diff" | Auto is a mix of the same types, so at any single point it IS one named type; per-frame diff fails by construction. Today countdown's only point is a downbeat → Auto = autoPref zoom = Zoom (proof of the bug). | **AC3** Over a whole Reel with ≥ 3 changes, Auto uses ≥ 2 types and its sequence differs from every named choice; Auto lengths/params come from strength, so Auto-Calm ≠ Fade timing. With 1–2 changes Auto uses a type ≠ the template's most common named pick. Named types: pairwise frame-diff over the window > threshold on a fixed fixture. |
| AC4 "Preview = export" | (i) Reduced motion maps Auto→Fade in preview only (`LiveCanvas.tsx:356`) — deliberate; (ii) preview paints fractional frames; (iii) Creator preview is wall-clock. | **AC4** At every whole frame, `renderFrame(video)` pixels (preview path) = export pixels, Personal and Creator, reduced motion off. Reduced motion is a stated exception. Same `Schedule` object feeds both (hash equal). |
| AC5 bundle | Three ACs in one. "Export time +10 %" with windows growing from ≤ 250 ms to ½ beat (500 ms at 60 BPM) and Creator's 2 live renders per window frame is at risk. | **AC5** Row: hidden for post, carousel, still, Creator 4:5 feed, Look Motion none. **AC6** Existing beat, safezones, transitions, loop, export suites pass (expected golden diffs listed). **AC7** Export time ≤ +10 % on Short flashcut 120 BPM and a 6-frame Creator 9:16 Lively, mid phone profile. **AC8** Old drafts with `reel.tr` (v:1) open and export with the same id; no draft fails. |

## Pre-mortem
1. **Half / double tempo**: a 160 BPM tag on an 80 BPM song → unit 2 lands on the real beat (good). A 75 BPM tag on a 150 song → changes every 0.8 s, fine. Needs nothing extra; test both.
2. **Beats denser than photos** (beatdump 8 slots, cutEvery 1, 140 BPM → 0.43 s photos): the ">150 BPM" rule doesn't trigger, yet the owner's "each photo ≥ ~0.8 s" is broken from 75 BPM up. Owner question below.
3. **More photos/changes than beats**: wrapped12 Short at 160 BPM, ekdor at slow tempo. `must` vs `may` and `offGrid` handle it; without it the scheduler silently drops months.
4. **Text-only changes**: countdown digits, wrapped12 month labels. Painting a full-frame Slide over them looks broken → `scope: 'local'`.
5. **End card**: must land on a downbeat; today `outroFrame` is beat-aligned but not downbeat-aligned when `outroBeats` is 2 (wrapped12 Short).
6. **Preview ≠ export drift**: two schedulers (Personal `boundaries`, Creator `frameAt`) is the main drift source; ONE `Schedule` consumed by preview, export, tiles and QA removes it. Frozen keys (`render.ts:125`) must include schedule hash, else a music change keeps a stale frozen frame.
7. **Export time**: longer windows; Creator live-incoming = 2 renders. Keep Personal's frozen-incoming; let Creator choose live only when the incoming frame has entrance motion inside the window.
8. **Old drafts**: ids unchanged → no codec change. The look of an old Auto draft WILL change on re-export (new mix). Accept and say so to the owner.
9. **Creator frames with own motion**: incoming entrance moves would play under the transition then restart at `land` if the module freezes it. Creator `Side.live = true`, incoming clock starts at `land`, negative before (as today `lt − T`).
10. **Creator + music**: Creator export is silent; music is added at Share. Beat landing for Creator needs the song known before frames are timed. Without that, Creator = template timing only.
11. **Loop seam**: Creator loops (last → frame 0); Personal does not. The schedule needs an optional `loopSeam`.
12. **No Look Motion on Personal**: R4 "strength from Look Motion" has no source for Personal templates (`look.motion` is Creator-only). The M2 music tags (calm/lively/bold, feat/music-tags) or a template default must fill it.

## MUST (≤5)
1. **One `Schedule` (change list with `land`, `len`, `type`) is the only thing preview, export, tiles and QA read**; `boundaries()` and Creator `frameAt/CUT` become adapters, then go. Evidence: two separate timings today (`plan.ts:169`, `motion.ts:25-31`, `export.ts:1012-1018`).
2. **Change points declared as data with `kind`, `scope`, `keep`, `land`**; noCuts templates declare theirs (countdown, wrapped12, ekdor). Evidence: ekdor has 0 points, wrapped12/countdown 1 (`plan.ts:158,169`).
3. **Window moves wholly before `land`, length from the beat grid and strength, punch types get a ≤ 3 f tail**; clamp by gap (0.45), not 250 ms. Evidence: today windows straddle the cut (`transitions.ts:10-18,61-66`); Creator's already sit before (`export.ts:1016`).
4. **Overflow and tempo rules**: unit 2 above 150 BPM, `must` changes never dropped (fall back to unit 1, then half beat, flagged `offGrid`), `may` dropped first, low beat confidence = no music. Evidence: wrapped12 half-beat schedule, beatdump at 120–150 BPM.
5. **Auto = strength-driven mix that can't equal a named choice over a reel; strength source defined for Personal** (song tag → template default), Creator from `look.motion`. Evidence: `auto.ts:18` downbeat → `autoPref` makes countdown Auto = Zoom.

## SHOULD
- Use the song's `downbeats` (`music/types.ts:15`) instead of `beat % 4` (`auto.ts:18`, `clock.ts:45`).
- Include the schedule hash in frozen keys (`render.ts:125`).
- Row visibility from output type, not `tpl.beat` (`Editor.tsx:1779`); Creator gets a row in Look Motion's sheet only for 9:16.
- QA: a pure `schedule()` unit suite (qa/trans.mjs) across 60/80/120/150/151/170 BPM, no music, low conf, Short/Long for all 5 Reel templates + 2/6/12-frame Creator docs.
- Keep native Android transcode-only (no transition logic in Java).

## LATER
- Creator beat landing with music (needs music chosen before frame timing; owner decision whether this round).
- New transition types; per-change manual choice (non-goals).
- Factory: change points generated from template markup.

## (d) Migration order (least risk)
0. Add `src/engine/trans/` (scheduler, length, autoMix) + unit QA. Shadow mode: compare its fixed-grid output to `boundaries()` for flashcut/beatdump; no pixels change.
1. Personal photo-cut templates (flashcut, beatdump): `render.ts` reads `Schedule`; windows move before `land`. Golden frame diffs expected and listed.
2. noCuts templates declare points (countdown, wrapped12, ekdor); `scope: 'local'` for digits/labels.
3. Auto mix + strength (song tag / template default); fix Auto = Zoom on countdown.
4. Creator (after fix-3 merged): `motionPainter` gets its frame starts and dissolve from `Schedule` with template timing (no music); Creator Auto = today's 0.3 s dissolve at Lively. Pixel-equal to fix-3 at Lively is the regression check.
5. Row visibility by output type, both modes. 6. (LATER) Creator + music.

## Owner questions (each with a recommendation)
1. Beat-dense templates (beatdump, 1 beat per photo): photos under 0.8 s at 75–150 BPM. **Rec: keep the owner's 150 BPM rule only; beatdump stays rapid-fire by design (that is its look).**
2. Twelve frames at fast tempo can't fit 13 changes on every 2nd beat. **Rec: all months always show; fall back to every beat, then half beats.**
3. Creator with music this round? **Rec: no; Creator uses the module with template timing now, beat landing when music moves before frame timing.**
4. Personal Auto strength with no Look Motion. **Rec: from the song's Calm/Lively/Bold tag, else Lively.**
