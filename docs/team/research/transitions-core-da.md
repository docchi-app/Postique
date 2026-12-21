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

---

# Round 2 (after D-087: Creator WITH music; Personal gets Look Motion)
Code read: fix-3 @ f12bee3 (`creator/share/render.ts`, `ShareSheet.tsx`, `tools.tsx`, `MotionPlay.tsx`, `export.ts`), feat/music-tags @ 9d32a91, mockup design/transitions-core (`render.py`, `index.md`).

## R2-1 Creator with music: attack and design

### What exists already (don't rebuild it)
- A Creator **Reel** (`reel916`) is already a beat template with music: `renderDraft` → `reelMusic(dv, kind)` → `exportVideo(..., audio)` (`share/render.ts:114-122, 143-155`). The draft's own song when it has one (`dv.reel?.music`), else the kit kind's music/v1 default. Offer starts on its default via `setPendingReel` (`creator/draft.ts:69-70`).
- The **silent** path is only the Creator **motion video**: Status / Story 9:16 (one clip, all frames) and 4:5 "Video" (one clip per slide) through `exportMotion` (`export.ts:988-1040`), chosen when `motionFor(target)` says video (`ShareSheet.tsx:318-330`; Status/Story/Reel default video, IG post default photo, `:259-261`).
- So "Creator with music" = **the motion video gets the draft's song and beat timing**. The Reel path is already done.

### Problems the plan must solve
1. **Where the song lives**: `normalizeReel` returns undefined unless `tpl.beat` (`beat/choice.ts:29`). The Creator Status/Story template has no `beat`, so a song chosen there would be dropped on save. The Music tool also only shows for `tpl.beat` (`tools.tsx:40`).
2. **One post, two videos**: the Reel and the Status video are siblings of ONE draft (`variantOf` spreads `d`, `share/render.ts:45-53`). They must use the same song, or the person picks a song and the Status plays a different one.
3. **Frame timing**: `frameSeconds(n)` 5/4/3/2.4 s (`motion.ts:25`) is not a beat multiple. With music, each frame must be whole beats, landing on a downbeat.
4. **Export with audio**: `exportMotion` calls `record()` without music. Reels already pass `{src, start, vol}` into `record` (`export.ts:966`) and through the native transcode (wav). The same call works for motion clips.
5. **Preview**: `MotionPlay` is wall-clock and has no audio (`MotionPlay.tsx`, no audio refs). The Personal reel preview already plays the song (`useMusic`). Preview without the song can't show "lands on the beat".
6. **Share flow**: the caption is copied first, inside the tap (`ShareSheet.tsx:320-322`); a song fetch adds latency after that, which is fine, but a failed song must never fail the share (`reelMusic` already returns null on failure).
7. **Size cap**: `MAX_VIDEO_BYTES` check (`ShareSheet.tsx:334`). 24 s at the video rate was 13.6 MB (M1 note). AAC at 128 kbps adds about 0.4 MB, so cap risk is small; measure it.
8. **4:5 Video** = one 5 s clip per slide, n = 1, no change points. With music, each slide clip would restart the song. Instagram carousel videos play audio per slide, so the song restarts every slide.
9. **Ask-once** (WhatsApp number, `ShareSheet.tsx:192-194`) is orthogonal: the number changes the kit, so a re-render of the video is needed anyway. Cache key `${number}|${fmt}` (`:248`) must also take the song and the Look Motion level, or a cached silent/old-strength video is sent.

### Design (MUST for the Creator slice)
- **Song store**: `draft.reel` (ReelChoice v:1) becomes allowed on any draft whose post has a video output (`tpl.beat` OR a Creator draft with a 9:16 motion sibling). Same field, same codec. Both siblings read it, and the Reel's existing default-by-kind stays as the fallback. No new draft version.
- **Music tool**: shown in Creator when the post has any video format (`tools.tsx:40`: `d.tpl.beat || hasVideoSibling(d)`). The song choice is post-wide.
- **No song chosen**: the motion video uses the same fallback as the Reel (`reelMusic`: the kit kind's default). "No music" in the Music tool = silent, template timing. *(Lead call, recommendation; the alternative keeps today's silent Status by default.)*
- **Timing with music**: frame length in beats = the bar multiple (4 × unit) nearest `frameSeconds(n)`; each frame starts on a downbeat; the clip is cut to the last downbeat ≤ 24 s, so fewer frames → each still ≥ 1 bar. The loop seam (last → frame 0) lands on the final downbeat and the audio fades out over the last 0.5 s. Without music: today's `frameSeconds`, with a "virtual beat" of 0.75 s so Lively Auto = a 9-frame fade = today's 0.3 s dissolve, pixel-equal.
- **4:5 Video**: stays silent with template timing (no change points). Music on per-slide carousel clips is LATER.
- **Export**: `exportMotion(input, progress, music?, opts)` passes music into `record()` exactly like `exportVideo`. `renderDraft`'s motion branch loads `reelMusic` too.
- **Preview**: `MotionPlay` plays the song (reuse `useMusic`'s player) and paints from the AUDIO clock (`currentTime − start`), not rAF time, so preview frames = export frames at the same t. Muted phone: clock falls back to rAF.
- **Cache**: the ShareSheet render cache key adds `songId|start|level|tr`.

## R2-2 Personal Look Motion row
- **Store**: `reel.motion?: 'calm'|'lively'|'bold'` in ReelChoice (v:1; unknown → undefined → resolved). One resolver `strengthOf(d)`: Creator `look.motion` (none → no video, unchanged); Personal `reel.motion ?? song.motion ?? 'lively'`.
- **Song tag dependency**: the M2 tags are only on `feat/music-tags` @ 9d32a91 (`music/v1/index.json` `"motion": "calm"`, unmerged); the `Song` type has no `motion` field on main. Slice 1 must merge or port it first. Own songs ("mine") have no tag → Lively.
- **Placement**: the FIRST row of the Reel panel, above Transitions (`ReelPanel.tsx:31`). Label "Motion" (same word and chips as Creator, no None for Personal: a Personal reel is always video). The default chip shows "Auto · Lively" style hint only when it came from the song tag (so the person sees why). Not in the type-style sheet: that already has "Animation" (`d.type.motion`, `typestyle.ts:24`, Editor `:1540`). Two "motion" words in one sheet would be confusing. Builder must name the field `reel.motion`, never `type.motion`.
- **Effect**: changes window lengths for every choice (named too) and Auto's pool. Tapping a chip plays the preview from the previous change point (D-082 "plays right away").

## R2-3 Mockup numbers: attack and final values
Mockup (`render.py:104-108`): LEN calm ½ beat (min 4 f), lively 0.4 (min 4 f), bold 0.18 (min 3 f); pools calm [fade,slide,fade,fade,slide], lively [slide,zoom,fade,whip,zoom], bold [whip,zoom,glitch,flash,whip,zoom]; index (i·7+3) % len; Auto adds a small camera drift so it never equals a named one.

Attacks:
- No upper cap: Calm at 60 BPM = 15 f, fine; but at unit 2 (> 150 BPM) the length must come from the BEAT, not the unit, or Bold stops being a snap. A ½-beat length on a 9-frame segment (min seg) eats the photo → the 0.45-gap clamp must stay.
- Bold 0.18 beat at 150 BPM = 2 f → the 3 f floor does all the work; fine, but flash/zoom need their tail (mockup has none: impact ends on the beat, reads late on 2b). Add tail.
- Pools have repeats next to each other through the (i·7+3) walk (bold: index 3,0,… gives whip→whip at some steps). Add "never the same type twice in a row".
- The drift is the only thing making Auto-Calm ≠ Fade-Calm where the pool hits fade. It must be a defined, tested part of Auto, not mockup polish.
- Countdown mockup is 8→1, one number per 2 beats; the app's countdown is 3·2·1 one per beat (`countdown.ts:16`, `outroAt: 4`). The owner saw a different template. Clip 4b's punch on every number assumes `scope: 'full'`. For the real countdown the number IS the whole screen → full is right; say so in the template's declaration.
- Creator 3b used the Personal Lively pool (slides, zooms, whips). R4 says Creator Auto = today's dissolve. Pick one; recommendation below.

**Final numbers** (frames at 30 fps; b = frames per beat, from the real beat, not the unit):

| Strength | len | min | max | tail (flash, zoom, glitch only) |
|---|---|---|---|---|
| Calm | round(0.5 b) | 6 | 18 | 0 |
| Lively | round(0.4 b) | 5 | 12 | 2 |
| Bold | round(0.18 b) | 3 | 6 | 3 |
Then `len ≤ floor(0.45 × frames since previous land)`, and `len + tail` never crosses the next window. No music: b = the template's grid beat (Personal 0.8 s / cutEvery; Creator 0.75 s → Lively = 9 f = today's dissolve).

**Auto pools** (walk (i·7+3) % n, skip a pick equal to the previous one, end card = the pool's first entry):
- Calm: fade, slide, fade, slide-up (slide with y), fade
- Lively: slide, zoom, fade, whip, zoom
- Bold: whip, zoom, glitch, flash, whip, zoom
- Creator docs: Calm fade; Lively fade, fade, slide (≥ 3 changes; the first two keep today's dissolve look); Bold zoom, fade, whip. *(Recommendation: R4's "dissolve = Creator Auto" wins over clip 3b, because the Lively fade is the regression anchor.)*
- Auto drift: a 1.00 → 1.03 scale on the composited window frames, centred, Auto only. That makes Auto never pixel-equal to a named window, at the cost of one drawImage per window frame.
- "slide-up" is a parameter of slide (direction), not a new type (non-goal respected).
- Reduced motion: preview Auto → Calm pool, no drift (stated exception to preview = export).

## FINAL acceptance criteria
AC1 **Change points as data**: every Reel template (flashcut, beatdump, countdown, wrapped12reel, ekdor) and every Creator 9:16 motion doc declares its changes {kind, scope, keep, land}. QA prints them per template and length. Counts match this table: wrapped12 cover→12 months→end card = 13; countdown 3 numbers + reveal = 4 (scope full); ekdor = its 5 stations, no end card; flashcut and beatdump = grid cuts + end card where present; Creator n frames = n − 1 + loop seam.
AC2 **Landing**: with music (beat confidence ok), every `land` is a frame of the beat grid at the template's unit (± 0 f after rounding). Exceptions are only changes flagged `offGrid: 'half'`, which sit on a half beat. `land: 'down'` changes (end card, countdown reveal, Creator frames) sit on a downbeat from the song's `downbeats` when present. The window covers `[land − len, land + tail)` with the final-numbers table. Above 150 BPM, no two lands are closer than 2 beats unless `offGrid`. A must change is never dropped.
AC3 **Auto differs**: on each Reel template and a 6-frame Creator doc with ≥ 3 changes, Auto uses ≥ 2 types, never repeats a type twice in a row, and every Auto window frame differs from the same frame under each named choice (mean abs diff > 4/255, with drift). The named choices are pairwise different over their windows on a fixed fixture.
AC4 **Preview = export**: at every whole frame, the preview painter's pixels equal the export's (Personal `renderFrame(video)`, Creator `motionPainter`), with the same `Schedule` hash. Creator preview runs on the audio clock. Reduced motion is the only stated exception.
AC5 **Strength**: Personal Reel panel's first row is Motion (Calm/Lively/Bold), default = song tag, else Lively. Creator keeps Look → Motion (Calm/Lively/Bold/None). Both change window lengths and the Auto pool. Changing it plays the preview right away.
AC6 **Creator music**: the song chosen in a Creator post (Music tool shown for any post with a video format) is saved in `draft.reel`. The Reel AND the Status/Story motion video use it; with no choice, both use the kit kind's default; "No music" = silent template timing. The motion video exports with audio on WebCodecs and the native transcode path, and a failed song load gives a silent video, never a failed share. 4:5 Video stays silent. The ShareSheet cache key includes song, start, strength and transition.
AC7 **Row visibility**: the Transitions + Motion rows show for Reel and Status/Story video output only; they're hidden for posts, carousels, stills, 4:5 Video and Look Motion None.
AC8 **No regressions, cost**: existing beat, transitions, safezones, motion, loop and export suites pass, with expected golden diffs listed in the PR. Creator Lively with no music is pixel-equal to fix-3. Export time is ≤ +10 % on flashcut Short 120 BPM and a 6-frame Creator 9:16 Lively with music (mid phone profile). Old drafts (`reel` v:1 without `motion`) open and export.

## Build slices (≤ 4, each ≤ 60K tokens, disjoint files)
Order: S1 → S2 ‖ S3 → S4. Builders never touch another slice's files; a needed change in someone else's file goes to the lead.

| Slice | Owns (files) | Does | Done when |
|---|---|---|---|
| **S1 Core module** | NEW `src/engine/trans/{types,schedule,length,auto}.ts`, NEW `qa/trans.mjs`; `src/engine/beat/plan.ts` (boundaries → adapter), `src/engine/beat/auto.ts` (→ re-export), `src/music/types.ts` + `music/v1/index.json` + `scripts/music-index.mjs` (port the M2 `motion` tag from feat/music-tags) | Pure scheduler, length table, Auto pools + drift param, strength resolver type. `boundaries()` becomes `schedule(...).changes.map(c => c.land)`. No pixels change yet (shadow check vs old boundaries in fixed mode). | qa/trans.mjs green across 60/80/104/124/150/151/157/170 BPM, no music, low conf, Short/Long, all 5 Reel templates + 2/6/12-frame Creator docs; existing beat suite unchanged |
| **S2 Personal render + templates** | `src/engine/beat/transitions.ts`, `src/engine/render.ts` (transition block :92-167 only), `src/engine/beat/clock.ts`, `src/templates/countdown.ts`, `src/templates/wave3/{ekdor,wrapped12reel,wrapped12reel.plan}.ts`, `flashcut.ts`, `wave2/beatdump.ts` (change-point declarations only), `src/engine/beat/choice.ts` (`reel.motion`) | Window before land + tail, gap clamp, drift, frozen key includes schedule hash; noCuts templates declare points; `reel.motion` in the codec. | AC1, AC2, AC3 for Personal; golden diffs listed; preview = export frames |
| **S3 Creator motion + music** | `src/engine/doc/motion.ts`, `src/engine/export.ts` (`motionPlan`, `motionPainter`, `exportMotion` only), `src/creator/MotionPlay.tsx`, `src/creator/share/render.ts`, `src/creator/share/ShareSheet.tsx` (cache key only), `src/creator/tools.tsx` (music tool gate) | Creator frames from `Schedule` (template timing / beats), Creator pools, motion export with audio, audio-clock preview, song fallback. | AC6, AC4 (Creator), Creator Lively no-music pixel-equal to fix-3, 24 s size measured |
| **S4 UI rows + QA sweep** | `src/ui/reels/{ReelPanel,TransitionRow}.tsx`, `src/ui/Editor.tsx` (reelBlock line only), `src/creator/panels/look.tsx`, `src/ui/LiveCanvas.tsx` (reduced-motion mapping), strings files | Motion row first in the Reel panel, visibility by output type, tile previews use the new lengths, reduced-motion map → Calm pool. Full QA gate + export-time measure. | AC5, AC7, AC8; phone-real shots for the owner |

Dependencies / risks: S3 needs fix-3 merged (it edits fix-3 files). S1 ports the M2 tag, so feat/music-tags is then superseded (lead: close it or merge it first; don't do both). `render.ts` and `export.ts` are each shared by two slices: S2 owns `render.ts`; S3 owns only the motion functions in `export.ts`.

## Round 2 owner/lead calls (with recommendation)
1. Status video with no song chosen: **use the kit kind's default song (like the Reel)**, not silent.
2. Creator Auto look: **dissolve-led pools (R4)**, not clip 3b's Personal Lively mix.
3. 4:5 Video music: **LATER** (the song restarts every slide).
