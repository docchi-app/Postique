# Study: engine 2, the template factory

Status: design study (Plan DA), 2026-12-18 · Branch: study/template-factory · Report to: lead
Scope: how an agent turns an owner-approved scout idea into a working template and rendered shots in minutes, with automatic checks.
The owner still approves every template. Read-only on app code. Siblings: B (Reels direction) and C (music engine) write "schema needs"; this study owns the core schema.

## TL;DR
- Today: 50 registered templates (25 on Home, 25 hidden), about 7.5K lines of draw code plus a 366-line kit. Each one is a hand-written `draw({ctx, t, …})`.
- About **70% of them could be data** with about 45 primitives. About 25% need data plus **one small code plugin** (a vinyl disc, a punched ticket, a jharokha arch). About 2 (Countdown, Festive card) are better left as code.
- Proposal: a typed JSON **TemplateDoc**, compiled **once** into today's `Template` object (same `id`, `fields`, `layouts`, `seq`, `beat`, plus a generated `draw`). The editor, drafts, export, Home and notifications do not change at all.
- The factory loop is one command (`qa/factory.mjs <id>`) that renders key frames, a webm and contact sheets, and runs the auto checks. Target: idea → checked shots in **≤45 min** of agent time, not a builder-day.
- Ship data templates in the normal bundle (Pages + OTA). Fetching templates as remote data is possible later but **not worth it now**: OTA already delivers in one cold start.
- New templates first. Port only 3 pilots, gated by `qa/same.mjs` pixel parity. Never mass-port.

---

## 1. Survey: what today's templates are made of

### 1.1 Method
A scripted pass over every file in `src/templates` (helper imports, `defineSeq`, `layouts`, `beat`, `hidden`, local helper functions, curve and trig calls, line count), then reading 7 files in full or in part: `wave2/beatdump.ts`, `dumpgrid.ts`, `classic.ts`, `wave0/tips.ts`, `wave1/festive.ts` (head), `fonts.ts`, `wave0/kit.ts` (exports). The counts below are estimates, give or take ~5 templates.

### 1.2 Four families
| Family | Templates | Size | What they do |
|---|---|---|---|
| **G. Layout grid** | bento, classic, magrid, mosaic, sidebyside, strips, scatter, puzzle, puzzlemix, gridrun, frames, cutouts, shoreline, dump-3 (14) | 70–180 lines | `layouts` + `tile()`/`printTile()` + `drawGridBackground()`, a title at `SAFE_TOP`, an optional handle footer at `SAFE_BOTTOM`. Cells come from the editor (`ResolvedGrid`). |
| **C. Fixed composition** | bestie, birthday, booth, catalogue, chrome, cover, dayinlife, drop, dumpgrid, editorial, filmroll, filmstrip, frame, glitch, journal, monthrecap, moodboard, nowplaying, panorama, polaroidwall, recap, scrapbook, split, ticket (24) | 60–160 lines | Hard-coded boxes (`TILES` arrays), `photoIn`/`cover`, `fitFont` + `paintText`, `prog()` entrances, stickers from `draw.ts` (star, heart, tape, scribble, doodleArrow, barcode, sprockets), `grain`. |
| **R. Beat reels** | w2-beatdump, flashcut, countdown (3) | 86–123 lines | `beat: BeatPlanSpec`; draw reads `BeatClock` (`photo`, `segT`, `pass`, `accent`, `outro`). Transitions are done by `render.ts`, not the template. |
| **K. Kit carousels (wave 0/1)** | w0-dump, w0-tips, w0-wrapped, ba-3, w1-besties, w1-birthday, festive (lohri), sb-1, w1-trip (9) | 218–592 lines | The current design bar: `fitLines` with a min size and shrink log, `onColour`/`accentOn` contrast, `softShadow` sprites, `header`/`counter`, `printAt`, `rise`, `seeded`, `defineSeq` slides, plus 1–3 bespoke motifs each. |

Half the catalogue (25) is hidden and frozen. The factory's value is in **future** templates, not in the old ones.

### 1.3 The primitives (about 45)
| Kind | Primitives found in code | Where they live today |
|---|---|---|
| Frame / slots | single box, `TILES` list, layout cells (`Layout`, `ResolvedGrid`), carousel strip (`pages`, x = i·360), seq slides (head/body/tail), puzzle tiles | `layout.ts`, `seq.ts`, per file |
| Photo shapes | rect, rounded rect, circle (`circlePhoto`), print with border and caption (`print`, `printAt`), arch/window (festive), ellipse (birthday), full-bleed `cover` | `draw.ts`, `kit.ts`, local |
| Photo treatments | zoom, focus bias, Ken Burns drift, soft blur (`soft`), RGB split (`channels`), shade gradient over photo, blur ground from photos (`drawGridBackground` 'blur'), palette from photo (`palette`) | `draw.ts`, `layout.ts` |
| Text blocks | single line fit (`fitFont`), multi-line fit (`fitLines` max lines/size/min/lead), letter-spaced caps (`spaced`), ellipsis (`ellipsize`), ring text (`ringText`), counter "01 / 05" (`counter`), handle tidy | `draw.ts`, `text.ts`, `kit.ts` |
| Type roles | display, serif, hand, sans, mono (`fonts.ts` stacks → `styledFont(role)`), so every type style and Hindi works by role | `fonts.ts`, `typestyle.ts` |
| Colour roles | ground, ink, soft ink, accent, on-accent (`onColour`, `soften`, `accentOn`, `gridInk`, `deep`), light/endLight flags for the watermark | `kit.ts`, `layout.ts` |
| Shapes / stickers | pill label, star, heart, tape, scribble, doodle arrow, barcode, sprockets, highlighter swipe, sticky note, swipe button, rule line, punched ticket edge | `draw.ts`, local |
| Textures | grain, sand/paper speckle, radial glow, linear shade, soft shadow sprite | `draw.ts`, `kit.ts`, local |
| Motion presets | `prog` with easeOut / easeBack / easeInOut, fade, pop, rise (`rise`), slide-in from a side, wipe, drop-with-spin (`printTile`), stagger by index, breathe/drift (`sin(t)`), twinkle, `paintText` letter animation (`t`, `start`) | `draw.ts`, `layout.ts`, `text.ts` |
| Beat motion | photo per segment, push-in over `segT/segLen`, flip per `pass`, pop on cut, flash on accent, end card at `outro` | `beat/*`, per file |

### 1.4 What genuinely needs code (the escape hatch)
| Bespoke bit | Template | Why data is a poor fit |
|---|---|---|
| Vinyl disc with groove rings and spin | w0-wrapped | Many concentric arcs with per-ring alpha |
| Boarding ticket + plane + dotted route | w1-trip | Custom path, route points depend on slide count |
| Jharokha arch, 4 occasion motif sets, occasion by date | festive | 400 lines of motifs; date logic (`byDate`) |
| Countdown ring, digit flips, confetti physics | countdown | Simulation over time |
| Equaliser bars, vinyl, heart path | nowplaying | Bezier paths, per-bar sine |
| Bunting/scallops | w1-birthday | Repeated arcs (could become a shape) |

Estimate for the 50: **~36 data-only (72%)**, **~12 data + one plugin (24%)**, **~2 stay code (4%)**. For the 25 on Home: ~13 data-only, ~9 data + plugin, ~3 code.

---

## 2. Proposed design

### 2.1 The principle: compile to today's `Template`
`compileDoc(doc): Template` returns an ordinary `Template` (`src/engine/types.ts`). Everything that reads templates today (Home, `drafts/codec.ts templateOf`, `seq.ts`, `layout.ts`, `render.ts`, export, `qa/harness.ts`, `qa/notify-ids.mjs`) keeps working with no change. The registry just adds `...DATA_TEMPLATES` (compiled at module load) to `TEMPLATES`.
- Header fields (`id`, `name`, `fields`, `copy`, `accents`, `samples`, `layouts`, `gridArea`, `gridDefault`, `beat`, `typeDefault`) are copied straight across. They are already data.
- `seq` slides: each slide's `draw` becomes a compiled layer list. `defineSeq` is reused, so counts, bank, badge and `{n}` copy behave the same.
- `draw` is generated from the layer list.

### 2.2 The format (TS types; JSON on disk)
Files: `src/templates/data/<id>.json`, typed by `src/engine/doc/types.ts`, checked by `validateDoc()` (hand-written, no new dependency; also used by QA and any future loader).

```ts
type TemplateDoc = {
  schema: 1;                       // interpreter refuses higher
  id: string; name: [string, string]; categories: Category[]; hidden?: boolean;
  format: 'story' | 'carousel' | 'puzzle';   // a Reel is a story with `beat`
  pages?: number; slots: number; duration: number;
  light?: Light; endLight?: Light;            // { accentIs: [...] } | { accentNot: [...] } | 'auto' (luma) | boolean
  accents: string[]; samples: SampleId[]; typeDefault?: PackId;
  fields: Field[]; copy?: { hinglish?: Dict; hindi?: Dict };   // Field is today's type, unchanged
  layouts?: Layout[]; gridArea?: Box; gridDefault?: Partial<GridStyle>; gridOptions?: …; noAuto?: boolean;
  palette?: { ground?: Paint; ink?: ColourRef; soft?: ColourRef };  // colour roles, resolved per accent
  layers?: Layer[];                // single frame (story, reel, fixed carousel strip)
  slides?: SeqDoc;                 // variable carousel: head/body/tail of { fields, fixed|slots, layers }
  beat?: BeatPlanSpec & { choreo?: Cue[] };   // B extends `Cue`
  music?: MusicBinding;            // C owns; the renderer ignores it
  ext?: Record<string, unknown>;   // sibling prototypes; validator ignores, interpreter ignores
};

type Layer = { id?: string; when?: When; enter?: Enter; loop?: Loop; on?: Cue[] } & (
  | { k: 'ground'; paint: Paint }                               // colour | gradient | 'photosBlur' | 'gridBg'
  | { k: 'photo'; slot: number | 'beat'; box: Box | 'full' | { cell: number }; shape?: Shape; treat?: Treat }
  | { k: 'cells'; shape?: Shape; treat?: Treat; print?: PrintOpts }  // one tile per ResolvedGrid cell, stagger built in
  | { k: 'photos'; slots: number[]; boxes: Box[]; shape?: Shape; treat?: Treat }
  | { k: 'text'; field: string | Template; role: Role; weight: number; size: [max: number, min: number];
      box: TextBox; lines?: number; lead?: number; align?: 'left' | 'center' | 'right'; upper?: boolean;
      spacing?: number; colour: ColourRef; onPhoto?: boolean; shade?: number; shadow?: Shadow;
      overflow?: 'shrink' | 'ellipsis'; hideEmpty?: true; handle?: true }
  | { k: 'sticker'; shape: 'pill' | 'note' | 'swipeButton' | 'highlight'; text?: TextLayer; fill: ColourRef; … }
  | { k: 'shape'; shape: 'rect' | 'circle' | 'rule' | 'star' | 'heart' | 'tape' | 'scribble' | 'arrow' | 'barcode' | 'sprockets'; … }
  | { k: 'counter'; style: 'k/n' | '01 / 05'; … }               // reads slide i/n or beat photo/slots
  | { k: 'texture'; kind: 'grain' | 'speckle' | 'glow' | 'shade'; alpha: number; … }
  | { k: 'group'; at: [number, number]; rot?: number; scale?: number; layers: Layer[] }
  | { k: 'plugin'; use: string; box: Box; params?: Record<string, number | string | boolean> }
);
```
Small vocabulary types:
- `ColourRef`: `'accent' | 'ink' | 'soft' | 'ground' | 'fill'` (the parent sticker's fill) `| '#hex' | { on: ColourRef, dark: hex, light: hex }` (picks by contrast, like `onColour`) `| { accentOn: ColourRef, min: number }`.
- `Box` is design units. Anchors allow `{ safe: 'top' | 'bottom' | 'reelsBottom', dy }` so text is placed relative to `SAFE_TOP`, `SAFE_BOTTOM` and `REELS_BOTTOM`, never by a magic number.
- `Enter`: `{ preset: 'fade' | 'pop' | 'popBack' | 'rise' | 'slide' | 'wipe' | 'drop' | 'type', at, dur, ease?, stagger?, from? }`. `type` hands timing to `paintText` (`t`, `start`), so the user's Motion choice still overrides it.
- `Loop`: `{ preset: 'breathe' | 'drift' | 'twinkle' | 'kenburns', amount, speed }`.
- `Cue` (beat): `{ on: 'cut' | 'accent' | 'down' | 'outro' | { beat: number }, preset: 'pop' | 'flash' | 'fadeIn' | 'hide', amount?, dur? }`.
- `When`: `{ field: 'handle', filled: true } | { slide: 'first' | 'last' } | { outro: boolean }`.
- `Template` strings for text: `"{photo} / {slots}"`, `"{i}/{n}"`, `"{field:title}"`. No other expressions.

**No expression language, no `eval`, no URLs.** Anything a closed preset cannot say goes in a plugin.

### 2.3 The plugin hook
```ts
// src/templates/plugins/index.ts (code, in the bundle, reviewed like any code)
registerPlugin('vinyl', (ctx, box, a: PluginArgs, params) => { … });   // a = t, photos, text, accent, colours, beat, slide
```
- Data refers to plugins only by name. A doc with an unknown plugin fails validation, so the template is not registered (the build fails in dev; a future remote loader would hide it).
- Budget: at most one plugin per new template by default. Each plugin is ≤150 lines, has a QA shot, and is reviewed by the Review DA. A plugin used by two templates becomes a primitive.
- Plugins get the same seeded `rand` and must not change canvas state after they return (the interpreter wraps them in `save()`/`restore()`).

### 2.4 Render cost (phones, 60 fps preview)
Today each frame re-measures text (`fitFont` loops over sizes, `fitLines` wraps) and builds gradients. The interpreter splits work in two:
1. **Compile once per doc** (module load): the layer tree becomes a flat array of closures, font strings are pre-built per role, and colour refs are bound to resolver functions. Nothing walks JSON per frame.
2. **Layout once per input change** (text, accent, type style, grid, seq): fitted font size, wrapped lines, resolved colours and gradients are cached in a `WeakMap` keyed by the input object plus a small key. A frame then only applies `enter/loop/cue` transforms and issues the draw calls.

So a data frame does the same canvas calls as the code version, minus the re-measuring: equal or cheaper. Shadows keep using `kit.softShadow` sprites, grain keeps its shared tile. Gate: `qa/factory.mjs --perf` draws 120 frames at 4× CPU throttle; p95 must be ≤ the code version (for ports) or ≤ the median of the same family (for new ones), and no frame may allocate a new gradient after the first.

Parity trap: grain and `seeded()` use a random stream. The interpreter must call it in the same order as the code it replaces, or ports will not be pixel-identical.

### 2.5 Example 1: `dumpgrid` (2-slide carousel) as data
Code today: `src/templates/dumpgrid.ts` (83 lines).
```json
{
  "schema": 1, "id": "dumpgrid", "format": "carousel", "pages": 2,
  "name": ["2-slide photo dump", "2 स्लाइड का फ़ोटो डंप"],
  "categories": ["carousel", "trending", "friends"],
  "slots": 7, "duration": 3,
  "light": { "accentNot": ["#0B0B0C"] },
  "accents": ["#FAFAF7", "#0B0B0C", "#F3E9DC", "#E6EEFF"],
  "samples": ["friends-sunset-backs", "cafe-window", "sand-feet", "mithai", "autorickshaw", "delhi-lane", "holi-colour"],
  "fields": [
    { "key": "label", "label": "Sticker", "labelHi": "स्टिकर", "value": "camera roll, sorted ♡" },
    { "key": "note", "label": "Little note", "labelHi": "छोटा नोट", "value": "swipe for more →" }
  ],
  "copy": { "hinglish": { "label": "camera roll se, chun ke ♡", "note": "aage swipe karo →" } },
  "layers": [
    { "k": "ground", "paint": "accent" },
    { "k": "photos", "slots": [0, 1, 2, 3, 4, 5, 6],
      "boxes": [[8,8,232,290],[246,8,228,138],[246,152,228,146],[480,8,232,178],[480,192,232,250],[8,304,150,138],[164,304,310,138]],
      "shape": { "round": 6 }, "treat": { "zoom": 1.02 },
      "enter": { "preset": "pop", "from": 0.94, "fade": true, "at": 0, "stagger": 0.08, "dur": 0.7 } },
    { "k": "group", "at": [124, 270], "rot": -0.06, "enter": { "preset": "popBack", "at": 0.8, "dur": 0.5 }, "when": { "field": "label", "filled": true },
      "layers": [ { "k": "sticker", "shape": "pill", "h": 32, "r": 16, "padX": 13,
        "fill": { "on": "accent", "dark": "#111111", "light": "#F5F5F5" },
        "text": { "field": "label", "role": "sans", "weight": 700, "size": [14, 8], "maxW": 200, "align": "center",
                  "colour": { "on": "fill", "dark": "#111111", "light": "#F5F5F5" } } } ] },
    { "k": "text", "field": "note", "role": "hand", "weight": 700, "size": [20, 10], "box": { "x": 176, "y": 432, "maxW": 170 },
      "colour": "#FFFFFF", "onPhoto": true, "shadow": { "blur": 8, "colour": "rgba(0,0,0,0.5)" },
      "enter": { "preset": "type", "at": 1, "dur": 0.5 } },
    { "k": "counter", "text": "1/2", "role": "mono", "weight": 700, "size": [8, 8], "box": { "x": 20, "y": 26 }, "colour": "#FFFFFF",
      "enter": { "preset": "fade", "at": 1, "dur": 0.5 } },
    { "k": "texture", "kind": "grain", "alpha": 0.06 }
  ]
}
```
Notes: about 40 lines of JSON against 83 of code. The original picks the pill colour with `accent === '#0B0B0C'`. `{ on: 'accent' }` (contrast pick) gives the same result for all 4 swatches, so it is pixel-identical, and it is also right for any future swatch. The `"1/2"` counter is a literal here because the original draws it as one. Pixel parity is plausible; `same.mjs` decides.

### 2.6 Example 2: `w2-beatdump` (Reel with a beat plan) as data
Code today: `src/templates/wave2/beatdump.ts` (86 lines).
```json
{
  "schema": 1, "id": "w2-beatdump", "format": "story",
  "name": ["Photo dump reel", "फ़ोटो डंप रील"], "categories": ["trending", "friends", "travel"],
  "slots": 8, "duration": 9.6,
  "accents": ["#D7FF3D", "#FF5A36", "#00E5FF", "#FFFFFF"],
  "samples": ["friends-citylights", "chai-hand", "goa-beach-wide", "market-spice", "road-trip-feet", "party-balloons", "sunset-tall", "friends-beach-backs"],
  "fields": [
    { "key": "title", "label": "Title", "labelHi": "शीर्षक", "value": "photo dump" },
    { "key": "sub", "label": "Small print", "labelHi": "छोटा टेक्स्ट", "value": "this month" }
  ],
  "copy": { "hinglish": { "title": "photo dump", "sub": "is mahine" }, "hindi": { "title": "फ़ोटो डंप", "sub": "इस महीने" } },
  "beat": { "cutEvery": { "short": 1, "long": 1 }, "accents": "beat", "autoPref": "whip", "stillBeat": 3,
            "choreo": [ { "on": "cut", "target": "title", "preset": "pop", "amount": 0.14, "dur": 0.16 },
                        { "on": "cut", "target": "sub", "preset": "fadeIn", "dur": 0.3 } ] },
  "music": { "vibes": ["upbeat", "dump"], "energy": [0.5, 1] },
  "layers": [
    { "k": "ground", "paint": "#000000" },
    { "k": "photo", "slot": "beat", "box": "full",
      "treat": { "kenburns": { "zoom": [1.04, 1.11], "focusY": 0.45, "driftX": 0.04, "flip": ["pass", "photoOdd"] } } },
    { "k": "texture", "kind": "shade", "from": 0.58, "alpha": [0, 0.72] },
    { "id": "title", "k": "text", "field": "title", "upper": true, "role": "display", "face": "anton", "weight": 400, "size": [46, 18],
      "box": { "x": 24, "y": { "safe": "reelsBottom", "dy": -40 }, "maxW": "reelsW" }, "colour": "accent",
      "onPhoto": true, "shade": 0.3, "enter": { "preset": "type", "clock": "segT" }, "when": { "field": "title", "filled": true } },
    { "k": "counter", "text": "{photo} / {slots}", "role": "mono", "weight": 700, "size": [14, 14],
      "box": { "x": 26, "y": { "safe": "reelsBottom", "dy": -8 } }, "colour": "rgba(255,255,255,0.88)" },
    { "id": "sub", "k": "text", "field": "sub", "upper": true, "role": "mono", "weight": 700, "size": [14, 9], "align": "right",
      "box": { "x": 296, "y": { "safe": "reelsBottom", "dy": -8 }, "maxW": 206 }, "overflow": "ellipsis",
      "colour": "rgba(255,255,255,0.88)", "when": { "field": "sub", "filled": true } },
    { "k": "texture", "kind": "grain", "alpha": 0.08 }
  ]
}
```
Notes: `slot: "beat"` reads `BeatClock.photo`; `kenburns` runs over `segT/segLen` and flips on `pass` and photo parity, as the code does. `choreo` replaces the hand-written `pop = 1 + 0.14·max(0, 1 − segT/0.16)` and the `segT/0.3` fade. `music` is C's block; the renderer ignores it. Transitions stay in `render.ts`, unchanged.

### 2.7 Extension points for siblings B and C
| Owner | Hook in the schema | Contract |
|---|---|---|
| B (Reels) | `beat.choreo: Cue[]`, `Cue.on` events, `Cue.preset` names, `layer.on` (per-layer cues), a future `timeline?: Track[]` for sections (intro / body / drop / outro) | New presets are added in the interpreter's preset table; an unknown preset fails validation. `BeatPlanSpec` stays the timing source. |
| C (music) | `music?: MusicBinding` (vibe tags, suggested tracks, energy and bpm range, beat plan hints) | Read by the music picker and the factory, never by `draw`. C defines its fields; this study only reserves the key. |
| Both | `ext.<name>` for prototypes | The validator skips `ext`; nothing ships from `ext` without moving into the schema with a `schema` bump if old builds would misread it. |

---

## 3. Authoring loop

### 3.1 Flow
| Step | Who | Output | Time target |
|---|---|---|---|
| 1. Pick | Lead, after the owner approves a scout idea | Idea card + mockup PNG (`scout/YYYY-MM`) handed to an author agent | 5 min |
| 2. Draft | Author agent (Opus) with the schema, the primitive catalogue sheet and 2 example docs | `src/templates/data/<id>.json`, plus a plugin only if needed | 10–15 min |
| 3. Render | `node qa/factory.mjs <id>` (dev server running) | Key frames, strip, per-slide PNGs, webm, contact sheets, `report.json` | 3–5 min |
| 4. Auto checks | Same command | Pass/fail per check, with the failing frame | included |
| 5. Fix loop | Author agent reads `report.json` and fixes; at most 3 rounds | Green report | 10–15 min |
| 6. Review page | Lead (script makes the HTML; published as a Claude artifact) | Shots, webm, mockup side by side, check table, approve/reject per template | 5 min |
| 7. Owner | Owner | Verdict per template | async |
| 8. Ship | Lead merges a batch to main (one push, per D-057) | Live on Pages, then OTA | – |

Agent time from idea to a checked review page: **≤45 min** (a builder-day today). One extra Review DA pass is needed only when a plugin is added.

### 3.2 Renders (`qa/factory.mjs <id> [--perf] [--copy=en,hinglish,hindi]`)
- Story: t = 0.4, 1.2, 3.2 (`STILL_TIME`), and an exported 4K image.
- Carousel: the strip at t = 3.2, each slide alone, and the default, min and max slide counts for `slides` templates (reuse `seqOfLength`).
- Reel: one frame per cut, the still moment, the end card, and a webm for Short and Long with no music (and with one fixture song when C's tooling is ready).
- Each in 3 copy sets × all 9 type styles (Original + 8 packs) × the first 2 accents. Contact sheets via the existing `qa/contact.mjs`.

### 3.3 Auto checks (most exist; they need one generic runner)
| Check | How | Exists today? |
|---|---|---|
| Schema | `validateDoc()`; unknown plugin or preset fails | New |
| Contract | Field keys, layout ids, slot count and body variants of a shipped id never change (`qa/template-contracts.json`, like `notify-known-ids.json`) | New (pattern exists) |
| Safe zones | Text boxes from `textlog.ts` vs `SAFE_TOP`/`SAFE_BOTTOM` and Reels bands | `qa/safezones.mjs` (generalise) |
| Seams | No text box crosses x = 360·k ± 8 in a carousel | New (uses the same textlog boxes) |
| Hindi in every type style | The Hindi copy set × 9 packs: no tofu (`document.fonts.check` + glyph width ≠ fallback box), no shrink below min | Partly (`qa/wave0.mjs`, `kit.shrinkLog`) |
| Contrast / halo | Sample the pixels behind each text box; ≥4.5 for body and ≥3 for large text, or the halo must be on | `qa/wave1-contrast.mjs` (generalise) |
| Text overflow | Default copy in all 3 sets must not shrink below `size.min` or ellipsize; the long test strings (`LONG_EN`, `LONG_HI`) must not overflow the box | `kit.shrinkLog` (make it engine-wide) |
| Export size / duration | 2160×3840 image, 2160×2700 slides, 1080×1920 video; video length = plan length ± 1 frame | `qa/exports.mjs`, `qa/reels-exports.mjs` |
| Determinism | Render twice, same bytes | `qa/wave0.mjs` pattern |
| Perf | §2.4 gate | `qa/editor-perf.mjs` pattern |
| Console | 0 errors | Every script |
| Fit to mockup | Side-by-side for the owner only, not a pass/fail | Review page |

### 3.4 Missing tools (to build)
1. `src/engine/doc/` (types, validator, compiler, preset table, plugin registry). Size M.
2. `qa/factory.mjs`: one runner and one report, made by folding the per-wave scripts into generic checks. Size M.
3. A primitive catalogue sheet: one generated PNG per primitive and preset with its JSON snippet, the agent's "menu". Size S.
4. `scripts/review-page.mjs`: `report.json` + shots → one HTML page for the artifact. Size S.
5. `qa/template-contracts.json` + check. Size S.
6. An author agent brief: `docs/team/templates/factory-author.md` (rules, budgets, the design bar from templates-v2, how to read the report). Size S.

---

## 4. Shipping

### 4.1 Today's path, unchanged
Data templates are JSON files imported by `src/templates/index.ts` (Vite bundles JSON), compiled at module load, and shipped exactly like code: push to main → Pages → OTA bundle on Android at the next cold start (`features/ota-updates.md`). Nothing new to secure. `qa/notify-ids.mjs` sees the same ids, so "new designs" notifications work as before.

### 4.2 Drafts and the editor
- Drafts store `tpl` id, `text` by field key, `grid` (layout id), `seq` (body ids + variant index), `reel` (`drafts/codec.ts`). A compiled doc gives the same `Template`, so old drafts open the same way.
- The risk is a **doc edit** that renames a field key, a layout id or a variant order. The contract check (3.3) blocks that. Changing a design within the same contract is fine; a draft simply shows the new look, as it does today with code.
- The editor reads only `Template`. It never sees the doc. Taps on photos come from `resetCovers`/`photoIn` records; the interpreter must draw photos through the same helpers (`photoIn`, `cover`, `tile`, `printAt`) so the tap-to-slot map stays right. Test with `qa/wave0-taps.mjs`-style checks for rotated and circular slots.

### 4.3 Remote templates (fetched as data, no app update)
Possible: the compiler is pure, `validateDoc()` is strict, and plugins are code only, so a fetched doc cannot run code. But:
| Concern | Detail |
|---|---|
| Benefit is small now | Pages is live on each visit, and OTA reaches Android at the next cold start. Remote data saves at most one cold start. |
| A second release channel | It needs its own manifest, kill switch, version gate (`schema`, plugin set, app version) and cache, the things OTA already solved. |
| Draft compatibility | A draft of a remote template must open offline and after the template is withdrawn: the doc must be stored with the draft, or kept forever in a local cache. `CantOpen('unknown-template')` would otherwise hit users. |
| Notifications | `notify-known-ids.json` is checked at build time. Remote ids skip that check unless the manifest carries it. |
| Security | Data only: no URLs, no fonts outside the role list, no images (stickers are shapes). Size limits and a parse timeout. Then it is safe enough; a signature is needed before the Play Store, like OTA. |
| When it becomes worth it | iOS (a store review per JS bundle, if OTA is not allowed there), or GitHub CI limits (D-057) if template churn becomes daily. |
Recommendation: **LATER**. Design the compiler so it could run on fetched JSON (pure, validated, no plugins from data), and nothing more.

---

## 5. Migration

### 5.1 New first, then three pilot ports
- **New templates only** go through the factory from the next scout batch on.
- **Pilot ports** prove the interpreter: `classic` (G family, hidden, low risk), `dumpgrid` (C family, on Home), `w2-beatdump` (R family). Gate: `qa/same.mjs` with A = main and B = the branch, **pixel-identical for those ids, stories included** (add an `ONLY=` and a `STRICT=1` option, since today stories may differ), plus the perf gate and the tap check. The code file is deleted only after parity passes.
- **Other existing templates**: port one only when it needs a real change anyway. Leave the 25 hidden ones as code forever. Leave festive and countdown as code.

### 5.2 Phases
| Phase | What | Size | Gate |
|---|---|---|---|
| P0 | Schema types + validator + the 2 example docs in this study as fixtures; no runtime change | S | `npm run build`; validator unit checks |
| P1 | Interpreter v1: ground, photo(s), cells, text, sticker, shape, counter, texture, group, enter/loop presets, beat `slot` + `choreo` (pop, fadeIn, flash); plugin registry. Port the 3 pilots | M | `same.mjs` identical for the 3; perf ≤ code; taps; `safezones.mjs`; `exports.mjs` |
| P2 | Factory tools: `qa/factory.mjs`, generic checks, contracts, catalogue sheet, review page, author brief. First new template from a scout idea, timed end to end | M | One idea → green report → owner review in ≤45 min agent time |
| P3 | Kit primitives for the wave-0/1 bar: `fitLines` blocks, colour roles, soft shadow, print-at, header/counter, highlight, note, `slides` (seq) | M | One new seq carousel as data that passes the design bar |
| P4 | B's timeline and C's music binding land in the schema (lead reconciles) | S–M | Their studies' AC |
| LATER | Remote docs; auto-iteration against the mockup; porting more of the code templates | L | Owner call |

### 5.3 What NOT to do
- No expression language or `eval` in JSON. Every "just one formula" request becomes a preset or a plugin.
- No mass port of 50 templates. Parity work on hidden templates gives users nothing.
- No change to the draft format, the editor, `render.ts` or `export.ts` for this. The interpreter lives under `src/engine/doc/` and only produces `Template`s (this also avoids the hot spots).
- No visual template editor app. The agent writes JSON; the owner reviews shots.
- No remote URLs, images or fonts in docs. No plugins delivered as data.
- No per-frame JSON walking, layout or gradient creation.

---

## 6. MUST / SHOULD / LATER

**MUST (5)**
1. `compileDoc()` returns a normal `Template` with the same id, fields, layouts, seq and beat. Editor, drafts, export, Home and notifications are untouched.
2. A closed vocabulary (layers, presets, colour roles) with a strict validator. Bespoke drawing only through named code plugins (≤1 per new template, Review DA checks it). No eval, no URLs.
3. Compile once, lay out once per input change, draw only per frame. Perf ≤ the code version; ports are pixel-identical in `qa/same.mjs` (strict mode, stories included).
4. `qa/factory.mjs <id>`: renders key frames, slides, webm and contact sheets, and runs safe zones, seams, Hindi × 9 type styles, contrast, overflow, export size/duration, determinism, perf and console checks into one `report.json`.
5. A contract file for shipped ids (field keys, layout ids, slot count, body variants), checked like `notify-ids`, so a doc edit can never break a saved draft.

**SHOULD**
- A primitive catalogue sheet and an author agent brief, so the agent picks from a menu.
- A review page script (shots + webm + mockup + check table) for the owner.
- Reserve `beat.choreo`, `timeline` and `music` now; B and C fill them.
- Port a Home template only when it needs a change anyway.
- Make `shrinkLog` engine-wide, so overflow is measured the same way for code and data templates.

**LATER**
- Remote docs (fetched without an app update), with a signature, a cache tied to drafts and a kill switch.
- Auto-compare against the scout mockup (layout similarity) as a hint.
- A "primitive promotion" pass: plugins used twice become primitives.

## 7. Risks
| Risk | Mitigation |
|---|---|
| The interpreter grows into a second engine (scope creep, a hidden expression language) | Closed preset table; any new preset is a small reviewed PR; plugins take the odd cases. |
| Data templates look generic ("AI slop" sameness) | The design bar from templates-v2, owner review on every template, plugins allowed for the signature bit, scout mockups as the reference. |
| Parity traps (random-stream order, canvas state leaks such as `textAlign`, font load timing) | The interpreter resets state per layer; uses the same helpers in the same order; `same.mjs` warm-up pass already handles fonts. |
| Tap map breaks for new shapes | Draw photos only through `photoIn`/`cover`/`tile`/`printAt`; a generic taps check in the factory. |
| Perf regresses on low-end phones | The §2.4 gate on every template; layout cache keyed per input. |
| Contract drift breaks drafts | MUST 5. |
| Agents overuse plugins | Budget of 1, plus Review DA; the count shows in the report. |

## 8. Open questions for the owner (each with a recommendation)
1. **Port existing templates to data?** Recommendation: no mass port. Build new templates as data, port 3 pilots to prove parity, and port others only when they need a change anyway.
2. **Fetch templates as data without an app update?** Recommendation: not now. Pages plus OTA already deliver in one cold start. Revisit for iOS, or if CI limits bite.
3. **Allow a small bespoke code part per template?** Recommendation: yes, at most one plugin per template, reviewed by the Review DA. Without it, signature ideas (the vinyl, the arch, the ticket) are impossible and templates drift to sameness.
4. **Review rhythm:** one review page per scout batch (monthly), approve/reject per template, merged in one push? Recommendation: yes. It matches the scout cycle and keeps GitHub runs low.
