# Music R1: build specs W1 (Look step 1) + W2 (Engine), outline W3
Status: SPEC APPROVED by lead 2026-12-16 (OQ1–OQ3 = defaults yes; OQ4 default) · was Plan DA · Tier: T2 · Branches: feat/look-home (W1), feat/beat-engine (W2) · Date: 2026-12-16
Report to: session_01DKV8rijNRxuo9iTK1T4AXY (lead #7)   (builders: use this id with send_message, not "@parent", unless your own brief names a different lead)
Sources: features/music.md, features/reels-v1.md, D-044..D-050, qa.md "UI polish", mockup design/music-flow/index.html (branch design/music-flow; opened headless at 390×844).

The lead moves this into `docs/team/features/` (builders never edit INDEX/NOW/decisions).

---

## 0. Plan DA verdict (read first)

The plan is sound, with five weak spots. Each is fixed in the specs below:

1. **Only one existing template is shaped like a Reel.**
   - Almost every story template is an intro animation, then a hold (`prog(t, start, dur)`).
   - Only `flashcut` is a run of full-frame cuts.
   - `countdown` works as an accent template: ticks on the beat, reveal on a downbeat.
   - Collage templates (booth, dump, dayinlife) have no full-frame cuts, so transitions would do nothing on them.
   - → W2 converts `flashcut` and `countdown` only. A third template should be the mockup's "Photo dump: a cut on every beat", added as a new template (owner question OQ2), not a forced conversion.
2. **Draft compatibility.**
   - Bumping the codec `VERSION` to 2 makes every new draft show "can't open" in any older bundle: a failed or slow OTA, an old cached web tab, a rollback.
   - → Keep `VERSION = 1`. Add one optional, self-versioned field: `reel: { v: 1, len, tr }`. Old builds ignore it. A newer `reel.v` falls back to defaults; it never throws `CantOpen`. (W2 AC9)
3. **"frame = beat×60/BPM×30" assumes a constant tempo.**
   - Postique beats have a constant tempo; My songs (W3) drift.
   - → The engine takes a beat-time array (seconds) and falls back to constant BPM. Each beat's frame is rounded from its absolute time, never accumulated, so the error stays ≤ 0.5 frame. W3 then needs no engine change.
4. **Transition cost on mid-range phones.**
   - The mockup draws both the outgoing and incoming frame live during a transition, which doubles the render cost.
   - In the mockup the "other" side is already frozen (c−ε / c+ε), so it can be cached once per cut.
   - → MUST: each frame costs at most one live template render, plus one cached bitmap and a composite. (W2 AC6)
   - The current mockup Zoom window is 260 ms, which breaks the 120–250 ms rule. Fixed to 50/200 ms.
5. **Tab bar vs back, and vs the feed's scroll speed.**
   - A translucent `backdrop-filter` bar over a grid of live canvases re-blurs every scroll frame on mid-range Android.
   - → The bar is opaque, with no backdrop-filter (the same rule as the sticky header).
   - Back rules are spelled out in W1 §Back, with history entries, so web back and Android back behave the same.

OTA-only: W1 and W2 are pure web (Canvas 2D, CSS, existing WebCodecs and Mediabunny). No Capacitor plugin, no `NATIVE_API` bump, no `android/` change. A builder who thinks they need one stops and asks the lead.
Avoid `ctx.filter` in transitions: support is uneven across Android WebView versions and missing on iOS.

**MUST summary.**
- W1:
  - tab bar + flag;
  - back/history rules;
  - Home restyle keeping every feature;
  - opaque bar, no jank regression;
  - UI polish pass.
- W2:
  - beat-plan compiler;
  - Short/Long + 0.8 s grid;
  - 8 transitions, cached-frame compositor;
  - `reel` draft field, forward-compatible;
  - 8–20 s export ≤15 MB, with flashcut + countdown converted.

---

## 1. File ownership (no overlap)

| Area | W1 Look (feat/look-home) | W2 Engine (feat/beat-engine) |
|---|---|---|
| App shell | `src/App.tsx`, new `src/ui/TabBar.tsx`, new `src/ui/MusicTab.tsx` (placeholder), new `src/ui/shellFlags.ts` | – |
| Home | `src/ui/Home.tsx`, `src/ui/homeSplit.ts`, `src/ui/DraftRow.tsx` (styling only), `src/ui/Credits.tsx` (position only) | – |
| Styles | `src/styles.css` | `src/ui/editor-v2.css` (only new rules for the reel controls) and new `src/ui/reels/reels.css` |
| Strings | `src/i18n.ts` | new `src/ui/reels/strings.ts` (en + hi; the lead folds it into i18n.ts after both merge) |
| Toast/back | `src/platform/toast.ts` (lift above the bar), `src/platform/back.ts` (only if needed) | – |
| Engine | – | new `src/engine/beat/` (`plan.ts`, `clock.ts`, `transitions.ts`, `auto.ts`, `types.ts`), `src/engine/types.ts`, `src/engine/render.ts`, `src/engine/export.ts`, `src/engine/videoBudget.ts` |
| Editor/preview | – | `src/ui/Editor.tsx`, `src/ui/LiveCanvas.tsx`, `src/ui/ExportSheet.tsx`, `src/ui/Preview.tsx`, `src/ui/draftEdits.ts`, new `src/ui/reels/` (LengthSplit.tsx, TransitionRow.tsx) |
| Drafts | – | `src/drafts/codec.ts` |
| Templates | – | `src/templates/flashcut.ts`, `src/templates/countdown.ts` (+ `src/templates/wave2/beatdump.ts` and its line in `src/templates/index.ts` only if OQ2 = yes) |
| QA | `qa/back.mjs`, `qa/audit-ui.mjs`, `qa/feed.mjs`, new `qa/home-tabs.mjs` | `qa/video.mjs`, `qa/bitrate.mjs`, `qa/editor-perf.mjs` (additive), `qa/harness.ts`/`harness.html` (additive), new `qa/beat.mjs`, `qa/transitions.mjs`, `qa/reels-ui.mjs`, `qa/drafts-reel.mjs` |

**Cross-package rules:**
- W1 never edits LiveCanvas, render or Editor.
- W2 never edits App, Home or styles.css.
- `RenderInput.reel` is optional. A Home card that sends none gets the Short, no-music plan, so W1 needs nothing from W2.
- Either branch may merge first. The second rebases on main.
- After both merge, the lead does one T0 pass:
  - mark W2's beat templates `kind: 'reel'` in homeSplit;
  - fold `reels/strings.ts` into i18n.

---

## 2. W1: Look step 1 (Home in the mockup look + tab bar)

### Goal
Home moves to the mockup's look and gains a bottom tab bar, Templates | Music.
The Music tab and the "Start with a song" card stay off behind a flag until W3 ships, so users never see an empty tab. Every current Home feature keeps working.

### Design notes from the mockup (390×844 shot checked)
- **Header** (unchanged structure):
  - italic serif "Postique" + breathing lime dot;
  - settings gear in a 44 px raised circle (`.gb`, `--raised`);
  - opaque `--bg`, with a 1 px divider once scrolled (as today).
- **Order down the page:**
  1. header;
  2. **Continue editing** (DraftRow, as today);
  3. **hero "Start with a song"** (flag only);
  4. Personal | Creator split;
  5. section head;
  6. grid;
  7. footer (credits + version).
  - Drafts stay above the hero: they are the person's own work (OQ4 default).
- **Hero** (flag only):
  - full width minus 16 gutters, radius 20, padding 16;
  - gradient `135deg #1f2410 → #161618 60%`, border `1px #2f3818`;
  - left: a stack of 3 covers (48 px, radius 10, rotated −8/2/10°);
  - middle: title 17/22 600 "Start with a song" + 13/18 muted sub "Pick a song, then a template. Your photos cut on its beat.";
  - right: a 36 px lime circle with an arrow.
  - Tap → Music tab. Press scale .98.
  - In W1 the covers are neutral gradient tiles, not song art: no fake data (D-044).
- **Split:**
  - keep today's component (pill slides with `--spring`, counts in `<small>`);
  - margin `0 16px 12px`;
  - keep 44 px buttons (the mockup's 40 px is below the 44 px tap rule; that rule wins).
- **Section head replaces the 28 px tagline:**
  - `.sechead`: 36 px row, `h2` 15/600, optional `.tag.lime` on the right;
  - the text is today's `tagline` / `taglineCreator` (existing en + hi strings), so no new copy is needed;
  - this frees about 70 px above the fold;
  - with the flag on, W3 adds a "Reels with music" section above it (not in W1).
- **Grid:** keep the masonry (stories 9:16 and carousels 4:5 mix; the mockup's uniform 9:16 grid only fits Reels). Keep:
  - card radius 16;
  - name 15/600, sub 13 muted;
  - the badge top-left (black 55% + blur);
  - "New" / "Trending" chips as today;
  - press scale .97.
- **Reel badge:**
  - cards with `kind: 'reel'` show a small play glyph + "Reel" in the badge (mockup: ♪ Reel);
  - use the play glyph, not the note, until music exists: the note would promise sound we don't save yet.
- **Tab bar** (`TabBar.tsx`, flag only):
  - fixed bottom, height `60px + env(safe-area-inset-bottom)`, padding `0 8px safe-area`;
  - `border-top: 1px var(--line)`, background **opaque `--bg`** (no backdrop-filter, DA fix 5);
  - two equal buttons: icon 22 (grid / music note, from the mockup's SVG paths) + label 11/600;
  - inactive `--muted`; active `--text` with the icon in `--accent`; `aria-current="page"` on the active tab;
  - `view-transition-name: tabbar`, so it holds still during the card → editor transition, then leaves with Home;
  - z-index above the grid, below every sheet, dialog and Settings.
  - Labels: en "Templates" / "Music"; hi "टेम्पलेट" / "म्यूज़िक".
- **Music tab placeholder** (`MusicTab.tsx`; only reachable with the flag on, which users never have):
  - header "Music" (h1 26/600);
  - a centred empty state: icon, one line "Music is on its way", no button.
  - W3 replaces it.
- **Desktop 1280:** the bar spans the full width, with the buttons centred in a 480 px group; Home keeps max-width 1280.
- **Spacing:** the scale 4/8/12/16/24 only; radii from design-system.md.
  - Home bottom padding = bar height + safe area + 24 when the bar shows, else 40 (as today).

### Flag
- `src/ui/shellFlags.ts` exports `musicTab(): boolean`.
  - Default `false`, compiled in (OTA ships it; no remote switch in R1).
  - QA/dev override: `localStorage['postique.dev.music'] = '1'`, read once at boot.
- Flag **off**: no tab bar, no hero, no `{tab}` history entries. Home = header + drafts + split + section head + grid. This is what users get when W1 merges.
- Flag **on**: tab bar + hero + Music placeholder. W3 flips the default.

### Back and history (MUST; extends features/android-back.md)
- **History entries:**
  - The Templates tab has no history entry (as Home today).
  - Going Templates → Music pushes `{tab: 'music'}`.
  - Tapping Templates while on Music calls `history.back()`, never a push, so the stack never grows from tab hopping.
  - Tapping the tab you are already on scrolls that tab to the top (smooth; `auto` under reduced motion). The Instagram pattern.
- **Back order** (Android button = browser back):
  1. an open overlay (sheet, dialog, Settings level) closes;
  2. the editor leaves (existing flow; returns to the tab it was opened from);
  3. Music tab → Templates tab;
  4. Templates → `App.minimizeApp()`.
- **Scroll:**
  - each tab keeps its own scroll position;
  - Templates restores its scroll after a Music round trip and after an editor round trip (today's behaviour).
  - Home stays mounted while Music shows (`hidden`). LiveCanvas's IntersectionObserver then stops card drawing; verify it (AC5), don't change LiveCanvas.
- **Refresh:**
  - On a `{tab:'music'}` entry with the flag on: show Music.
  - With the flag off: `history.back()` (same pattern as App.tsx line 30 for editor/settings).
- **Notification tap, "new designs" (reveal):**
  - forces the Templates tab first: if on Music, `history.back()`, wait for popstate, then reveal (same settle pattern as App.tsx 431–439);
  - then picks the side and scrolls to the card.
- **Draft notification tap from Music:** opens the editor on top; leaving returns to Music.
- **`[postique] screen` log:** stays `home` for the Templates tab, so android/ci/smoke.sh keeps passing; add `music` for the Music tab.
- No swipe between tabs (no popular app does it on bottom tabs, and it would fight the horizontal draft row).

### Risks
- **App.tsx back code is fragile** (opening/leave/sview/notification paths). Mitigation:
  - add tab handling as one more branch of `requestLeave` and `onPop`; do not restructure;
  - qa/back.mjs must cover every row of the back table.
- **Scroll jank:** a fixed bar over live canvases. Mitigation: opaque bar; qa/feed.mjs p95 must not regress.
- **Toasts and sheets vs the bar:**
  - toasts sit at `bottom: 60 + safe + 16` while the bar shows;
  - sheets cover the bar;
  - the undo toast must not hide behind the bar.
- **Hindi at 360:** "टेम्पलेट"/"म्यूज़िक" fit, but check the hero copy in hi (2 lines max, line-clamp).
- **View transition:** the bar must not flash or jump when a card opens the editor (it has its own `view-transition-name`).

### Acceptance criteria (MUST; each testable by a qa script)
- **AC1** `npm run build` clean.
  - Flag off, `qa/home-tabs.mjs` asserts:
    - no `.tabs` element;
    - no hero;
    - the section head shows the side's tagline;
    - the tagline `<p>` is gone;
    - drafts row, Personal/Creator with counts, New/Trending chips, gear → Settings and EN/हिं all work;
    - every card from `SPLIT` renders in order.
- **AC2** Flag on (localStorage override), `qa/home-tabs.mjs` asserts:
  - the bar is visible with 2 tabs, `aria-current` on Templates;
  - each tab ≥ 44×44;
  - bar height = 60 + safe area;
  - opaque background (computed `backdrop-filter: none`, alpha 1);
  - the hero opens Music;
  - the Music placeholder shows with no buttons;
  - tapping the active tab scrolls to top.
- **AC3** `qa/back.mjs` (extended), web and simulated native (`listenNativeBack` handler), asserts:
  - (a) Templates, nothing open, back → minimise called;
  - (b) Music → back → Templates with its scroll restored to ±2 px; back again → minimise;
  - (c) Templates → Music → Templates via tab taps leaves `history.length` unchanged from the start;
  - (d) editor opened from Music: back → Music;
  - (e) Music + Settings open: back closes Settings first;
  - (f) refresh on Music: flag on → Music, flag off → Templates with one back = minimise;
  - (g) "new designs" notification tap while on Music → Templates, right side, card in view;
  - (h) every existing back.mjs case still passes.
- **AC4** Overlays: NotifySheet, CapHost, the Settings overlay and the export sheet each cover the bar (`elementFromPoint` at the bar centre hits the overlay). A toast fired on Home with the bar shown sits entirely above the bar (rect check).
- **AC5** Performance:
  - `qa/feed.mjs` at 4× CPU throttle: Home scroll p95 frame time with the bar ≤ main's p95 + 10%;
  - with Music showing, 0 card frames drawn over 2 s (measure hook / jank counter).
- **AC6** UI polish (qa.md), checked by `qa/audit-ui.mjs`:
  - no ring or pill within 2 px of a clipping edge;
  - hero text not cut in hi at 360;
  - left edges of the header logo, section head, split and grid align at 16;
  - footer credits fully above the bar;
  - 0 console errors.
- **AC7** `qa/same.mjs`: 0 render diffs (W1 changes no drawing). android/ci/smoke.sh still sees `screen home`.

### Screenshots required
- 390×844 and 360×800 @2x, dark, en + hi:
  - flag off: Home Personal top; Home Creator top; Home scrolled (divider under the header); with and without a draft in the row.
  - flag on: Templates tab top (hero + bar); scrolled with the bar over cards; Music placeholder; toast above the bar; NotifySheet over the bar; Settings open.
- 1280×800: flag off and flag on.
- Before/after pair of Home Personal top (main vs branch) for the owner.

### Out of scope (W1)
- Music tab content, song rows, the picker, the "Reels with music" section (W3).
- Editor and Settings in the new look (Look steps 2–3).
- Changing the order or content of the Home lists (templates-v2 decisions).
- Swipe between tabs; predictive back animation.
- Remote flag switching.

---

## 3. W2: Engine (beat plan, Short/Long, transitions, codec, 8–20 s export)

### Goal
- Reel templates are timed in beats, not seconds: Short 8–10 s or Long 15–20 s, snapped to whole bars, on a fixed 0.8 s grid when there is no music.
- Eight beat-peaking transitions apply to the whole Reel.
- The draft remembers the length and the transition.
- Export makes 8–20 s MP4s inside the ≤15 MB guard.
- No audio. S2 (spike/audio-export) decides how W3 adds it.

### Model (put this in `src/engine/beat/types.ts`)
```ts
export type ReelLen = 'short' | 'long';
export type TransitionId = 'auto' | 'cut' | 'flash' | 'zoom' | 'slide' | 'whip' | 'glitch' | 'fade';

/** A template's timing, in beats. Bars are 4 beats. */
export type BeatPlanSpec = {
  cutEvery: { short: number; long: number };      // beats between full-frame changes (photo segments)
  outroBeats?: { short: number; long: number };   // beats at the end that hold the end card (no cuts)
  accents: 'beat' | 'bar' | 'half';                // where text pops / flashes land
  autoPref: Exclude<TransitionId, 'auto' | 'cut'>; // Auto's choice on downbeat cuts
  lengths?: ReelLen[];                             // default both
};

/** Music timing; W3 fills it. Missing = no music = fixed 0.8 s grid. */
export type BeatSource = { bpm: number; beats?: number[]; energy?: number /* 0..1 */ };

/** Compiled plan, all in frames at 30 fps. */
export type BeatTiming = {
  len: ReelLen; fixed: boolean; bpm: number; bars: number;
  frames: number;          // total; seconds = frames / 30
  beatFrames: number[];    // frame of beat 0..nb (last = frames)
  cutFrames: number[];     // start frame of each segment; [0] = 0
  outroFrame: number;      // first frame of the end card (= frames if none)
  accentFrames: number[];
};
```
- `Template` gains `beat?: BeatPlanSpec`.
  - `duration` stays and is used only by templates without `beat`.
  - For beat templates, set `duration` to their Short fixed length, for any old reader.
- `RenderInput` gains `reel?: { len: ReelLen; tr: TransitionId; music?: BeatSource }`.
- `DrawArgs` gains `beat?: BeatClock`, which render.ts fills for beat templates on every frame:
  `{ timing, seg, segT, segLen, photo, beatIdx, sinceBeat, down, accent, outro, outroT }`
  - `photo = seg % slots`;
  - times in seconds, from frame math.
- One helper, `inputSeconds(input)`, replaces every `template.duration` read on the video path:
  - export.ts `exportVideo`;
  - LiveCanvas loop;
  - ExportSheet `videoSub`;
  - Editor `replayAt`.

### Compile rules (`plan.ts`, pure, unit-tested)
- **No music:**
  - `beatSec = 0.8 / cutEvery[len]`, so every cut is exactly 0.8 s = 24 frames.
- **With music:**
  - `beatSec = 60 / bpm`;
  - if a `beats` array is given, beat i sits at `round(beats[i] × 30)`;
  - otherwise `round(i × beatSec × 30)`.
  - Always rounded from the absolute time, so the error is ≤ 0.5 frame and never accumulates.
- **Length:**
  - choose a whole number of bars n (bar = 4 beats);
  - Short targets 9 s and must land in [8, 10]; Long targets 17.5 s and must land in [15, 20];
  - pick the n whose length falls in the range closest to the target;
  - if no n fits (only very slow tempos, e.g. 70 BPM Short: 6.86 or 10.29 s), take the nearest, capped at Short ≤ 10.5 s and Long ≤ 20 s.
  - Worked examples (fixed, cutEvery 2): Short 6 bars = 9.6 s (288 frames); Long 11 bars = 17.6 s (528 frames).
- **Cuts:**
  - every `cutEvery` beats from 0 until `outroFrame`;
  - minimum segment 300 ms: a cut that would make a shorter segment is dropped.
- **Ending:** the last frame is the frame before `frames`. The preview loops with **hold 0** for beat templates (the end card is inside the plan; a hold would break bar alignment once music loops).

### Transitions (`transitions.ts`, `auto.ts`)
- **Composer:** `compose(ctx, w, h, type, dtSec, drawOut, drawIn, seed, cache)`.
  - Each type is a pure function of `(dtSec, pre, post, seed)` + the two sides.
  - `dt < 0` is before the cut, `dt = 0` is the cut frame, which is the beat frame.
  - **Peak on the beat:** the strongest frame (brightest flash, biggest zoom/offset, most glitch) is the cut frame or the frame right after it.
- **Windows (pre / post, ms; total within 120–250):**

  | Type | Pre | Post | Look |
  |---|---|---|---|
  | Cut | 0 | 0 | hard cut |
  | Flash | 40 | 180 | white wash, peaking at the cut |
  | Zoom punch | 50 | 200 | incoming at 1.22×, settles; light wash |
  | Slide | 110 | 110 | push left, ease in-out |
  | Whip | 85 | 85 | push plus a 6-tap motion smear |
  | Glitch | 30 | 200 | slices, RGB offset, seeded |
  | Fade | 125 | 125 | crossfade |

  - Each window is clamped to ≤ 40% of the neighbouring segment.
  - No transition on frame 0 or across the loop seam.
- **Cost rule (MUST):**
  - Flash and Zoom need one side only.
  - Slide, Whip, Fade and Glitch need the live side + the **frozen** other side:
    - before the cut, the frozen side is the incoming frame at `cut`;
    - after the cut, the outgoing frame at `cut − 1`.
  - The frozen frame is rendered **once per cut** into a cached canvas (keyed by cut index + size), reused for every frame of that window, and freed after it.
  - At most 2 offscreen canvases at output size.
  - No `ctx.filter`. Seeded RNG only: same input → same pixels.
- **Auto** (deterministic per cut index):
  - downbeat cut (a cut on a bar start) → the template's `autoPref`;
  - other cuts take from a pool by tempo, index `(ci×7+3) % 4`:
    - ≥115 BPM: [cut, whip, glitch, zoom];
    - ≤88: [fade, slide, cut, fade];
    - else: [cut, slide, zoom, cut].
  - `energy ≥ 0.7` moves one pool up, `≤ 0.3` one down.
  - No music: the middle pool.
- **Reduced motion** (SHOULD): the preview shows Auto as Cut/Fade only. Export is unaffected.

### Editor controls (minimal; the editor restyle is Look step 2)
- Beat templates get two blocks at the top of the existing **Look** panel. They are standalone components in `src/ui/reels/`, so W3 can move LengthSplit into its music bar.
  - **LengthSplit:**
    - the two-option split (mockup `.split.tall`, 48 px);
    - "Short" / "Long" with a `<small>` line from the compiled plan: "9.6 s" (no music; W3 adds "· 16 beats");
    - a length the template doesn't offer is not shown.
  - **TransitionRow:**
    - title "Transitions" + right note "On the beat · whole Reel";
    - a horizontal scroller of 8 tiles, 72×96 (radius 12, label under);
    - each tile animates its effect on two sample frames, looping every 1.1 s, with a lime dot on the beat;
    - selected = 2 px lime ring, ≥ 2 px clear of the scroller edge;
    - one hint line under it describing the selected effect.
    - Scroller: start/end padding 16, the last tile fully reachable, a peek of the next.
- Templates without `beat` show neither block (today's Look panel, unchanged).
- The tiles animate only while the Look panel is open and visible: one rAF loop, small canvases, DPR ≤ 2.
- Both controls autosave like every other edit: `draftEdits.sameEdits` includes `reel`.

### Draft codec (MUST, DA fix 2)
- `Draft` gains `reel?: { len: ReelLen; tr: TransitionId }`; W3 adds the song reference later inside the same object.
- **Stored:** `reel: { v: 1, len, tr }`, written only for beat templates. `VERSION` stays 1.
- **Read:**
  - a missing `reel` → `{ len: 'short', tr: 'auto' }`;
  - `reel.v > 1` or unknown values → the same defaults (never `CantOpen`);
  - a template that loses `beat` later → `reel` is ignored.
- An older build reading a new record opens it and drops `reel` on its next save. Accepted: it falls back to Short/Auto.

### Templates (beat plans first)
- **flashcut (Flash-cut Reel)** → Short + Long.
  - `cutEvery 2/2`, `outroBeats 4/4`, `accents 'beat'`, `autoPref 'flash'`.
  - The 5 photos cycle; each pass after the first flips the zoom direction and the word tilt, so repeats don't look copied.
  - Beat words cycle with the photos.
  - The `CUT = 0.72` constant goes; everything comes from `beat`.
- **countdown (Announcement)** → Short + Long.
  - The 3·2·1 ticks land on beats 0, 1, 2 (with music) or the 0.8 s grid; the reveal lands on the next downbeat; text pops on accents.
  - Long holds the reveal with a per-bar zoom pulse.
  - One transition: at the reveal, `autoPref 'zoom'`.
- **Not converted:** booth, dump, dayinlife, monthrecap (collage or carousel; no full-frame cuts).
- **OQ2:** add `w2-beatdump`, the mockup's "Photo dump: a cut on every beat" (full-frame photo per cut, "photo dump" title pop, k/N counter), as the third template and the transitions showcase.
  - If yes, it goes in `src/templates/wave2/` (pattern: wave1), its id goes in `qa/notify-known-ids.json`, and the owner approves its rendered webm before merge.

### Export (MUST)
- `exportVideo` encodes `inputSeconds(input) × 30` frames (240–600) at the existing exact timestamps.
- Bitrate comes from `videoBitrate(seconds)` (20 s ≈ 5.5 Mbps), with the existing one retry at 80%.
- SHOULD (prep for W3): `videoBitrate(seconds, audioBps = 0)` subtracts audio from the budget; `qa/bitrate.mjs` covers 0 and 128 kbps.
- MediaRecorder fallback: still real time, so it takes 8–20 s. It is not frame-exact; report its measured late-frame count.

### Risks
- **Export time:** 600 frames at 1080×1920 on a mid-range phone may take 30–40 s. Mitigation: cached frozen side; the progress UI already exists. Report encode fps from `noteRecording`.
- **Bitrate:** glitch and flash frames are high-entropy at 5.5 Mbps; a block-artefact risk. Check at 20 s with Glitch forced on every cut.
- **Preview jank** during transition windows at device DPR: the cost rule plus `maxDpr2`. qa/transitions.mjs measures it.
- **Existing flashcut drafts** change from 6 s to 9.6 s Short on update. This is expected and owner-visible: mention it in the report.
- **Hot spots** (`render.ts`, `export.ts`, `Editor.tsx`, `ExportSheet.tsx`): no other builder may touch them while W2 runs.

### Acceptance criteria (MUST; each testable by a qa script)
- **AC1** `npm run build` clean. `qa/same.mjs` gives 0 render diffs for every template without `beat` (all but flashcut, countdown, beatdump).
- **AC2** `qa/beat.mjs`, unit tests of `plan.ts`:
  - **no music:** every cut gap = 24 frames exactly; Short and Long in range; frames = whole bars;
  - **BPM 70, 75, 88, 90, 100, 110, 120, 128, 140, 160, 175, 180** × Short/Long:
    - lengths within range (or the documented cap for 70);
    - whole bars;
    - every `beatFrames[i]` within 0.5 frame of `beat × 60/bpm × 30`;
    - total-frame error vs exact ≤ 0.5 frame;
  - **a drifting beats array** (±3% jitter) gives frames from absolute times, with no accumulated drift;
  - **min segment:** no segment under 9 frames;
  - **Auto:** returns the same types for the same inputs (snapshot table).
- **AC3** `qa/transitions.mjs` (harness renders frames around a cut, for each of the 8 types):
  - the window in frames matches the table (± 1 frame; 120–250 ms; Cut 0);
  - outside the window the pixels equal the plain render (0 diff);
  - the peak metric (mean luma for Flash, scale/offset or frame-diff energy for the others) is highest at the cut frame or cut+1;
  - two runs give identical frame hashes (seeded);
  - frames c−4..c+8 written to a contact sheet.
- **AC4** `qa/video.mjs`, extended:
  - cases: flashcut and countdown × Short/Long × {no music, synthetic BeatSource at 90/128/175 BPM};
  - each file has exactly `frames` frames, constant 30 fps PTS, H.264 1080×1920, ≤ 15,000,000 bytes;
  - with `tr: 'cut'`, frame-diff spikes land exactly on `cutFrames`;
  - a 20 s Long with `tr: 'glitch'` stays ≤ 15 MB (first try or after the one retry; report which).
- **AC5** Editor (`qa/reels-ui.mjs`):
  - on flashcut, the Look panel shows LengthSplit + TransitionRow;
  - on a non-beat template, neither shows;
  - switching Short ↔ Long changes the preview loop length (`inputSeconds`) and the export sheet's duration text;
  - selecting each transition updates the preview;
  - the first and last tiles are fully visible after scrolling, with the ring ≥ 2 px from the edges;
  - tiles ≥ 44 px;
  - en + hi; 0 console errors.
- **AC6** Performance (cost rule):
  - an instrumented render counter shows ≤ 1 template `draw()` per output frame, plus ≤ 1 frozen render per cut, over a full flashcut Long export;
  - `qa/editor-perf.mjs` at 4× CPU throttle: preview p95 frame time during transition windows ≤ 1.25× p95 outside them;
  - 3 back-to-back 20 s exports show no heap growth > 10% (the seq-memory pattern).
- **AC7** Home cards of beat templates play their Short no-music plan and loop with no hold; Home scroll p95 unchanged (`qa/feed.mjs`).
- **AC8** `qa/exports.mjs` and `qa/safezones.mjs` still pass (2 known long-text cases).
  - Beat templates are checked at Short and Long: text inside the Reels safe zone (12% / 22% + right strip) on every accent frame.
- **AC9** `qa/drafts-reel.mjs`:
  - round trip with `{long, glitch}`;
  - an old record without `reel` → Short/Auto;
  - a record with `reel.v: 2` or `tr: 'bogus'` → defaults, no CantOpen;
  - the **main-branch codec** (served build A, as in same.mjs) opens a W2-written record;
  - `sameEdits` sees a length change as an edit (autosave fires).

### Screenshots required
- 390×844 and 360×800 @2x, dark, en + hi:
  - flashcut editor, Look panel at each sheet detent, Short and Long selected;
  - TransitionRow scrolled to the start and the end;
  - each transition selected (8 shots, or 1 contact sheet);
  - the countdown editor;
  - the export sheet showing the new duration;
  - a non-beat template's Look panel (unchanged).
- Contact sheets of frames c−4..c+8 for all 8 transitions, at 1080×1920 scaled.
- Exported MP4s/webm for the owner page: flashcut Short and Long, no music; flashcut Long at 128 BPM (silent; beat markers burned into a debug copy only); countdown Short; beatdump Short and Long if OQ2.

### Out of scope (W2)
- Audio decode, mixing or muxing; AudioEncoder (S2 decides; W3 builds).
- Beat detection, songs, the music bar, the section picker, the Music tool in the dock.
- More photo slots for Long: photos cycle in R1 (OQ1). Variable counts come with wave V1.
- Converting collage templates; new templates beyond OQ2.
- The editor restyle (Look step 2); per-cut transition choice; video clips (reels-v1 Part C).

---

## 4. W3 outline (spec after S2; not for build now)
- **Music tab** (replaces W1's placeholder):
  - search + Postique beats | My songs (trending segment hidden, D-049);
  - vibe chips, rows with ▶ preview, a song sheet;
  - "Templates for this song" (beat templates, Short/Long at the top);
  - flip `musicTab()` on, and add the "Reels with music" Home section + real hero covers.
- **Picker sheet** ("Add music") from the editor: the same list, with Use. Tall detent, page locked, Back closes.
- **Editor music bar:**
  - a Music tool in the dock;
  - song row + Change;
  - LengthSplit (moved from W2) with "· N beats";
  - section picker (drag a box on the waveform, snapped to a downbeat);
  - Synced-to-beat switch, volume;
  - preview plays the section in a loop with the cuts.
- **My songs:**
  - file input `audio/*`, stored in IndexedDB beside drafts;
  - beat detection in a Worker (tempo 70–180, phase, downbeat), cached per song;
  - errors: too short, can't decode.
- **Postique beats library:** music/v1/ on Pages, loaded on first use (not in the OTA bundle); beat-map JSON per track (feeds `BeatSource.beats`); owner listening page first (S3).
- **Audio in the export** (per S2):
  - AAC via WebCodecs AudioEncoder + a Mediabunny audio track, or the MediaRecorder mixed-track fallback;
  - fade the last 300 ms;
  - `videoBitrate(s, 128k)`;
  - A/V sync ≤ 1 frame (qa/video.mjs);
  - share sheet "Saved with music"; "Also save a silent copy" for My songs.
- **Draft:** `reel.music = { src: 'own' | 'mine', id, start }`, with `reel.v` still 1 if additive.

---

## 5. Open questions for the owner (builders proceed on the defaults)
- **OQ1. Long with a fixed photo count repeats photos.** Flashcut's 5 photos show about 4 times in 17.6 s, with variation.
  - Default: OK for R1; "add more photos for Long" comes with wave V1.
- **OQ2. Third beat template.** Only flashcut is Reel-shaped today. Add the mockup's "Photo dump: a cut on every beat" as a new template in W2?
  - Default: yes, owner approves its webm before merge.
- **OQ3. Ship Short/Long + transitions on beat templates before music lands?**
  - Default: yes, after owner shots; it is useful without music, and W3 then only adds songs.
- **OQ4 (lead can decide).** Home order: Continue editing above the "Start with a song" hero.
  - Default: yes.

## 6. Process notes for the lead
- Run W1 and W2 in parallel; the file split above is exhaustive. Anything outside a builder's list → ask the lead.
- W2 is the bigger package (≈2× W1). Status pings every 15 min.
- Review DA for W1 focuses on the back table; for W2, on the frame math, the cost rule and codec compatibility.
- Owner shots: W1 flag-off Home (what ships) plus flag-on (preview of W3's shell); W2 artifact page with the MP4s.
