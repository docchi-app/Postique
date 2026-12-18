# Study: Reels design (motion grammar, concepts, schema needs, phasing)

Status: study (Plan DA, 2026-12-18) · Branch: study/reels-design · Storyboard: `docs/team/mockups/reels-design/storyboard-gridrush.png` (Grid Rush, Short; on this branch)
Inputs: features/reels-v1.md, music.md, music-r1.md, b048-beat-hits.md, b050-auto-hits.md, trend-scout.md, design-system.md; app code (read only): src/templates, src/engine/beat, src/music, src/ui/reels.
Stance (D-059): we set trends, we don't copy. Worldwide taste, India fit.

---

## 0. The short version

1. **We have a good beat engine and three Reels that barely use it.** Cuts land on beats, rolls and drops (B-048/B-050). But a template only learns "which photo, how long since the cut". It never learns *where it is in the song* (intro, build, drop, break). So every Reel moves the same way at minute zero and at the drop. That is the biggest gap. It is cheap to fix.
2. **A Reel is choreography, not a slideshow.** Premium Reels have an arc: a hook in the first second, a build, one big drop moment, and an ending that loops. Ours have a flat run of cuts and a static end card. We need a small **motion grammar**: named moves (Drift, Punch, Reframe, Stutter, Split, Type-on-beat, Reveal, Drop, Hold, Loop) keyed to beats, hits and sections. Templates combine moves; they stop hand-coding them.
3. **Photo-only can feel alive.** The trick is "one photo, many shots": reframe the same photo wide → mid → close on beats (we already have face/focus detection), split it into tiles, mask it with type. Four photos then feel like twelve shots. Video clips (Part C) later slot into the same grammar as a new kind of shot.

---

## 1. Where we are

### 1.1 Today's Reels
Of ~50 templates, three are beat templates (`beat:` in the template). All other "video" templates are story animations: an intro, then a hold, 3–8 s, no beat.

| Template | What it does | Motion | Beat use | Weak spots |
|---|---|---|---|---|
| **Photo dump reel** (`w2-beatdump`, 8 slots) | One full-frame photo per beat, lime ANTON title pops on every cut, k/N counter | Slow push-in, drift flips each pass | `cutEvery 1`, accents every beat, Auto prefers Whip | Same intensity all the way. No hook beyond photo 1. No ending: just stops. Title pops 20+ times, so it stops meaning anything. |
| **Flash-cut reel** (`flashcut`, 5 slots) | One word per cut over a photo; end card with title chip | Zoom punch in/out per pass, word tilt, pulsing frame border | `cutEvery 2`, 4-beat outro, Auto prefers Flash | End card is a static hold; it breaks the loop. 5 photos repeat ~4× in Long. Words are a fixed list of 5, not tied to the song. |
| **Countdown reveal** (`countdown`, 1 slot) | 3·2·1 on beats 0–2, breath on beat 3, reveal on the next downbeat | Radial pulse, numbers, reveal zoom | `noCuts`, `outroAt 4` | Strong structure, but the reveal is at beat 4 whatever the song does. It ignores the drop, which is the one moment it should own. |

What is good and worth keeping:
- Frame math is exact (rounded from absolute times, ≤0.5 frame error).
- Hits: rolls get fast cuts, drops always cut (plan.ts `hitCuts`). Found on the phone for any song (B-050).
- 8 transitions peak on the beat; cost rule keeps it fast.
- Reels safe zones in code (`engine/beat/safe.ts`: 12% top, 22% bottom, right button strip) and checked by qa.
- Short/Long snap to whole bars. Audio is in the export with exact sync.

### 1.2 Engine gaps (why the Reels feel flat)
- **No song structure in `BeatClock`.** Maps have `sections` (intro/build/drop/drop2/break/tail, with `energy`), and B-050 finds drops on My songs. But `BeatClock` exposes only seg, beatIdx, down, accent, outro. A template cannot say "go bigger in the drop" or "breathe in the break".
- **No hit info in the clock.** A template cannot tell a roll cut from a grid cut, or that this frame is the drop.
- **Auto transitions are by index, not by meaning.** `autoFor` picks from a tempo pool at `(ci×7+3) % 4`. Only downbeats get the template's pick. The drop gets whatever the index says.
- **One transition for the whole Reel** (user choice). Real editors vary the move with the music: soft cuts in the intro, hard ones on the drop.
- **Choreography is hand-coded in each `draw()`.** Pops, pushes and pulses are re-written per template. Nothing is reusable, so an agent (study A, template factory) cannot author a Reel as data.
- **Fixed photo counts.** Long just repeats photos (OQ1 of music R1 was "OK for R1").
- **Endings.** Static end card (flashcut), hold (countdown), or nothing (beatdump). None loops.
- **Hook.** Nothing designs frame 0. Photo dump opens on photo 1 at rest; countdown opens on a "3" over dark.

### 1.3 Editor and save flow (as built)
Home card (Reel badge) → editor → **Look** panel: Short | Long split and a Transitions row (8 tiles + Auto) → **Music** tool: add a Postique beat or My song, section picker (drag a box on the waveform), sync switch, volume → preview plays with sound → **Save**: "with music" if the phone can encode it, else silent; My songs get "Also save a silent copy" → share to Reels/Status.

Weak spots:
- The section picker shows the waveform but **not where the cuts, the drop or the roll fall**. The user can't aim the drop.
- The default section start is the song's `hook` point (Editor.tsx snaps to it), not "a bar before the drop". When the hook is not just before the drop, a Short Reel can miss the best moment of the song.
- The Transitions row asks a technical question ("Whip or Glitch?"). Most people don't know. They do know "calm" vs "wild".
- No way to give Long more photos than Short.

---

## 2. What great looks like

### 2.1 What the top apps do (short)
- **CapCut templates.** Huge library made by creators. The template locks timing, effects and text; the user only drops in clips. Beat markers come from the song, and creators choose *which* beats get a visual hit. The famous styles ("velocity", "speed ramp") are speed curves that slow down between beats and rush into the hit. Typical template: 4–8 short, high-contrast shots.
- **Instagram Edits.** Auto beat markers on the timeline (2026), templates with preset music, text styles and timed layouts that sit on the beat; users can publish their own templates. Keyframes, freeze frame, reverse. Template gallery first in US/UK/CA/AU/NZ/IE; India not confirmed.
- **Canva.** Beat Sync trims pages to the beat (to the first beat of the nearest bar). Good for decks, weak as choreography.
- **VN, InShot.** Auto beat detection marks rhythm points; the user still places cuts by hand.
- **Snapchat templates.** Short fixed-slot templates with music; no useful 2026 detail found.

What this tells us:
1. Everyone has beat *markers*. Nobody gives a photo-only user *choreography* that reads the song's structure. That is our gap to own.
2. The editor apps leave the "which beat matters" decision to a creator. In a template-only app, **the template is the creator**: it must decide that from data (sections, hits, energy).
3. CapCut's best templates are built on video. On photos, they fall back to plain slideshows. A photo grammar that feels like video is new ground.

### 2.2 Rules of a premium Reel template
- **Hook in the first second.** Frame 0 is already moving and already says something: the best photo mid-punch, or a big line of type. No fade from black, no logo. The first change comes within 1 beat. Creators count the first 1–1.5 s, before Instagram shows the caption.
- **An arc, not a flat run.** Hook → build (cuts get denser) → **one drop moment** (the biggest visual event, on the song's drop) → release. Short has one arc. Long has two, or one arc plus a break.
- **Choose the beats.** Not every beat gets a cut. Holds make the hits hit. A rule of thumb: at most 1 major event per beat, 1 big event per bar, 1 drop per Reel.
- **Accents ≠ cuts.** Punches, flashes and type stamps can land on beats *inside* a shot. That keeps a shot alive without burning photos.
- **Speed ramps on photos.** Ease the drift slow after a cut and rush it into the next beat ("velocity" on a still).
- **Kinetic type on beats.** One word per beat or per bar. Type that stamps, slams or counts. Fewer words than beats.
- **Loop ending.** The last bar leads back into frame 0 (same photo, same scale, or a motion that continues). Instagram replays; a seamless loop earns replays. A static end card kills the loop.
- **Safe zones.** Our bands (12% top, 22% bottom, right strip) fit organic Reels. Long captions grow upward; keep key type between ~15% and ~65% of the height. Meta's ad guide reserves ~35% at the bottom; we don't design for ads.
- **Length.** Short 8–10 s for loops and hooks; Long 15–20 s for stories (trips, recaps, rankings). Already in the engine.

---

## 3. Postique Reels design language

### 3.1 Principles
1. **Read the song, then move.** Every move is keyed to the music: a beat, a bar, a phrase (4 bars), a hit (roll, accent, drop) or a section (intro, build, drop, break).
2. **One drop per Reel.** The drop is sacred: the biggest move, the brightest colour, the boldest type. Nothing else competes.
3. **Never still.** Between events a base layer always moves (Drift). No frame is static for more than 1.5 s, except a deliberate Hold that is followed by a hit.
4. **Fewer events, bigger hits.** Event density follows energy. Calm sections: events on bars. Builds: on beats. Rolls: on hits.
5. **Loop by default.** Short loops. Long may end on a card, but the card still moves and its last beat hands back to frame 0.
6. **Own look per Reel.** The black + ANTON + lime house style is fine for one Reel. A family of six needs six looks (our 8 type styles, own palettes).

### 3.2 Anchors (when a move happens)
`beat` · `half` (½ beat) · `bar` (downbeat) · `phrase` (every 4 bars) · `hit.roll` · `hit.accent` · `hit.drop` · `section.start` (by role: intro/build/drop/break/outro) · `start` (frame 0) · `end` (the loop seam).
With no music: the 0.8 s grid gives beat/bar/phrase; there are no hits; the arc is faked by position (build = bars 2–3, drop = the last-but-one bar of Short).

### 3.3 The motion grammar (12 moves)

**Base layer (always on)**
| Move | What it does | Params |
|---|---|---|
| **Drift** | Slow push/pan on the current shot; direction flips each pass | speed, direction, ramp (`flat` or `velocity`: slow after the cut, rushes into the next anchor) |
| **Breathe** | Section mood: grain, vignette, colour temperature, saturation, follow `energy` | per-section look (e.g. intro duotone → drop full colour) |

**Events (on an anchor)**
| Move | What it does | Typical anchor |
|---|---|---|
| **Cut** | Next shot (photo or reframe), with the transition the policy picks | beat / bar / hit.roll |
| **Punch** | Scale snap +8–15% in 2 frames, eases back over the beat. Same shot | beat inside a held shot |
| **Reframe** | Same photo, new crop: wide → mid → close (focus/face point). Reads as a new shot | beat; the "one photo, many shots" move |
| **Stutter** | Repeat the last 2–3 shots (A B A B) or a 3-frame echo trail | hit.roll |
| **Flashframe** | 1–2 frames of white, accent colour, or negative | hit.accent, before a drop |
| **Split** | Layout change on the beat: 1 → 2 → 4 → 9 tiles, or tiles collapse to one | bar, section.start |
| **Reveal** | A mask opens the next shot: shutter, type-as-mask, shape wipe | bar, section.start |
| **Type-on-beat** | Words from a field land one per anchor: stamp, slam, count-up, flip | beat or bar |

**Structure (shape the arc)**
| Move | What it does |
|---|---|
| **Hold** | No events for N beats; only Drift. Used before a drop ("the breath") |
| **Drop** | A bundle on `hit.drop` (or the drop section start): Flashframe → Split or Reveal → Type slam → a cut density step up. The template names which bundle |
| **Loop** | The last bar mirrors bar 0 (same shot and scale at the seam). The audio section ends on a bar line |

Transitions (the existing 8) become the *how* of a Cut. A **policy** picks them by section: intro = Fade/Slide/Cut, build = Cut/Zoom, roll = Cut/Glitch, drop = the template's signature (Flash/Zoom/Whip), break = Fade. The user control becomes an **Energy** choice (Calm | Normal | Wild) that shifts the policy one step, instead of a single effect for the whole Reel (owner question 2).

### 3.4 Short vs Long
- **Short (8–10 s, ~4–6 bars): one arc.** Bar 1 hook (best photo, title), bars 2–3 build (cuts every beat or half bar), Hold 1 beat, **Drop** on bar 4 or 5, last bar loops back. The section picker's default start is **1–2 bars before the song's drop**, so the drop lands at 2–5 s. Today it starts at the hook point.
- **Long (15–20 s, ~8–11 bars): two arcs or arc + break.** Arc 1 (story set-up), Drop, then a break section (Breathe, Reframes, held type), then drop 2 or a moving end card that loops. Long asks for more photos (e.g. 5–8 Short, 8–15 Long). Before a photo repeats, it is Reframed.
- With no music, the same arcs run on the 0.8 s grid.

### 3.5 Photo-only, alive
- **Reframe before repeat.** 4 photos × 3 crops = 12 shots. Focus detection already gives the crop point.
- **Depth.** Three layers move at different speeds: a blurred, darker copy of the photo as background; the photo card; the type. Light parallax on Drift.
- **Layout is motion.** Split and Reveal change the frame's geometry on the beat; that reads as editing, not a slideshow.
- **Texture follows energy.** Grain, light leaks, halftone, chromatic fringe rise in builds and peak on the drop.
- **Type carries the rhythm** when the photo holds.

### 3.6 When clips arrive (Part C)
- A clip is another kind of **shot**. Every move still works: Cut, Punch, Split, Reveal, Type.
- New moves only clips can do: **Ramp** (real time remap, slow → fast into the beat), **Freeze** (freeze the clip on a hit, with a Flashframe), **Rewind** (reverse on a roll), **Loop-a-moment** (a 0.3 s stutter of the clip itself).
- The template says which slots prefer clips (`prefers: 'clip'`, e.g. the drop slot) and the trim window snaps so the clip's start lands on its cut. Later: align the clip's motion peak with the beat (LATER).
- Clips are muted by default in beat Reels; the song carries the Reel.
- Photo concepts below keep working with mixed slots; no separate clip family is needed at first.

---

## 4. Concept directions (8, original)

Choreography uses Short bars (B1…B5) at a typical 100–130 BPM. "Drop" means `hit.drop` if the song has one, else the arc's position.

### 4.1 Platform Board
- **Pitch:** an Indian railway departure board, split-flap letters, that announces your moments.
- **Choreography:** B1 letters flip in on beats ("NOW ARRIVING"), photo 1 in a board window. B2–B3 each beat flips one row: destination = place/word, photo in the window Reframes. Roll: the whole board flutters (Stutter on letters). **Drop:** the board splits open (Reveal), full-bleed photo, title stamped as a platform sign. B5 board flips back to row 1 (Loop).
- **Photos:** 4–6 Short, 8–10 Long. **Type:** Tech (Unbounded/Rajdhani) in a mono flap; Hinglish works ("Goa Express · Platform 2"). **Music:** Desi/Punjabi pop, EDM. **Long:** arc 2 = "Departures", the return trip.
- **Why ours:** an everyday Indian object as a beat instrument; flap = natural Type-on-beat.

### 4.2 Three Shots
- **Pitch:** every photo becomes a mini edit: wide, closer, face. Cinematic with only 4 photos.
- **Choreography:** each photo gets 3 beats: Reframe wide → mid → close (focus point), Punch on the close. Cut on the bar with Whip. Build halves the rhythm (2 crops per photo). **Drop:** Split into a 3-up of the same photo's crops, then collapse to the face, Flashframe. Loop: last close crop = first wide crop's centre.
- **Photos:** 3–4 Short, 6 Long. **Type:** Editorial (Instrument Serif), one line per bar, lower third. **Music:** any; best lo-fi and pop. **Long:** adds a break where each face is held 1 bar with a caption.
- **Why ours:** sells the grammar's key idea; nothing in app galleries does this on stills.

### 4.3 Grid Rush
- **Pitch:** the screen fills up with your photos on the beat, then the drop blows one up.
- **Choreography:** B1 one tile. Each beat adds tiles: 2, 4, 6, 9 (Split). Each tile Punches as it lands. Roll: tiles shuffle positions (Stutter). **Drop:** grid collapses into the hero photo full-bleed with an accent-colour flash and the title slammed. Release: Drift on the hero. Loop: the hero shrinks back into tile 1.
- **Photos:** 6–9 Short, 9–12 Long. **Type:** Poster (Anton/Khand). **Music:** EDM, Punjabi. **Long:** second build fills a 3×4 grid, second drop on a new hero.
- **Why ours:** the "photo dump" upgraded with a real arc.

### 4.4 Word Window
- **Pitch:** your words fill the screen; your photos live inside the letters.
- **Choreography:** one word per beat, full width, photo seen through the letters (type-as-mask). Words change on beats, photos change on bars. Hold 1 beat before the drop with an empty frame and the last word small. **Drop:** the word scales past the screen until the photo is full-bleed (Reveal). Loop: the photo shrinks back into the first word.
- **Photos:** 3–5. **Type:** Poster or Rounded (Baloo 2), Hinglish-first ("yeh trip, ekdum, legendary"). **Music:** pop, Punjabi. **Long:** two sentences, two drops.
- **Why ours:** kinetic Hinglish type as the main visual, not a caption.

### 4.5 Contact Sheet
- **Pitch:** a photographer's contact sheet: the beat picks the keepers.
- **Choreography:** B1 a film contact sheet (strips of all photos), grease-pencil circle draws on beat 1. Each beat: the loupe jumps to a frame (Reframe into the sheet) and a red ✕ or ✓ stamps. **Drop:** the chosen frame fills the screen (Reveal through the circle), frame number stamped. Loop: pull back out to the sheet.
- **Photos:** 6–12. **Type:** Clean (Inter Tight) + Handwritten marks (Caveat/Kalam). **Music:** lo-fi, indie pop. **Long:** two rounds of picking.
- **Why ours:** editorial, photographic; a premium look that is not desi kitsch.

### 4.6 Passport Stamp (trip)
- **Pitch:** a passport page that fills with stamps on the beat; each stamp opens a place.
- **Choreography:** stamps slam on bars (city name, date) with a Punch and a small paper shake. Photos peel in under each stamp (Reveal). Roll: a burst of small stamps. **Drop:** the page flips (whip) to a full-bleed photo with a route line drawing across. Loop: back to the first stamp.
- **Photos:** 4–6 Short, 8–10 Long. **Type:** Classic (Playfair italic) + Tech for dates. **Music:** Desi pop, lo-fi travel. **Long:** one stamp per photo, two pages.
- **Why ours:** a trip recap with a physical object; better than our static trip story.

### 4.7 Mood Swing
- **Pitch:** your Reel changes mood with the song: black-and-white calm, then full colour on the drop.
- **Choreography:** intro in duotone (one ink + paper), slow Drift, cuts on bars, a single line of type. Build: colour bleeds in from the edges per beat (Breathe), cuts on beats. **Drop:** full colour, saturation peak, Flashframe, cuts on beats with Zoom. Break (Long): back to duotone. Loop: colour drains on the last bar.
- **Photos:** 5–8. **Type:** Editorial serif, small and quiet. **Music:** lo-fi, devotional, any song with a clear drop. **Long:** two colour arcs.
- **Why ours:** the arc made visible; teaches users what "drop" means without words.

### 4.8 Top 5 Rank
- **Pitch:** a countdown of your top 5 (food, outfits, moments) where #1 lands on the drop.
- **Choreography:** each rank holds 1 bar: giant numeral stamps on the downbeat, photo Reframes on beats 2–4, label types on. #3–#2 get faster (half-bar). Hold 1 beat on a black frame with "#1?". **Drop:** #1 full-bleed with Split confetti tiles and title slam. Loop: "#5" fades in.
- **Photos:** 5. **Type:** Poster numerals + Clean labels. **Music:** EDM, Punjabi. **Long:** 1 bar per rank + a 2-bar #1.
- **Why ours:** rankings are a top creator format; ours is a choreographed reveal, not a list.

Also considered: Echo Trail (every photo leaves 3 trailing copies, seamless loop), Chai Bill (a kirana bill prints line by line on the beat). Good for the scout's ledger.

---

## 5. Schema needs for study A (template factory)

Goal: an agent can author a Reel as data that compiles to today's `BeatTiming` and draws with a library of moves. No bespoke `draw()` per Reel; escape hatches allowed.

### 5.1 What must be data
1. **Meta:** id, names (en/hi), categories, format `reel`, lengths offered, preview still (`stillBeat`), Reel safe-zone preset.
2. **Slots:** min/max photos per length (e.g. Short 4–6, Long 8–12), roles (`hero`, `any`, `drop`), `prefers: photo|clip` (Part C), reuse policy (`reframe-then-repeat`).
3. **Arc per length:** an ordered list of **parts** with a role (`hook`, `build`, `hold`, `drop`, `break`, `outro`), a length in bars or `fill`, and how they bind to the song: `align: 'drop'` means "this part starts on the song's drop if the window has one". Without music, parts fall on bars by order.
4. **Base layer per part:** Drift (speed, ramp), Breathe (look per part: palette, grain, saturation).
5. **Cues:** rules of the form *anchor → move(params)*, scoped to parts. E.g. `{ in: 'build', on: 'beat', do: 'cut', shot: 'next' }`, `{ in: 'drop', on: 'hit.drop', do: 'bundle', name: 'collapse' }`, `{ on: 'hit.roll', do: 'stutter', n: 2 }`. Priorities and a min gap (≥ 9 frames, today's MIN_SEG_FRAMES).
6. **Shots:** how a cue picks the next shot: `next`, `reframe` (wide/mid/close of the current photo), `tile k of n`, `hero`.
7. **Layouts:** named geometries (`full`, `grid2`, `grid4`, `grid9`, `window` (a rect), `mask: text|shape`) the Split/Reveal moves animate between.
8. **Type tracks:** field key → split rule (`word`, `line`, `char`), anchor (`beat`/`bar`), move (`stamp`, `slam`, `flip`, `count`), style slot (uses the user's type style), safe region name (`center`, `lower`, `upper`), max size. Hinglish/Hindi samples per field.
9. **Transition policy:** per part role → allowed set + signature for the drop; the Energy setting (Calm/Normal/Wild) shifts it.
10. **Ending:** `loop` (seam rule: which shot and scale at frame 0 and the last frame) or `card` (moving card + loop hand-off).
11. **Palette and texture:** accents list, per-part Breathe values.

### 5.2 What the engine must give the data (small engine work)
- `BeatClock` gains: `part` (role + index + progress 0–1), `energy` (section energy or a no-music default per part), `hit` (kind of the latest hit and seconds since), `phrase`, `bar`, `toNext` (seconds to the next anchor, for velocity ramps).
- `compilePlan` gains an arc step: maps parts to bars and binds `align: 'drop'` to the song's drop (map `sections`/hits, B-050 hits for My songs).
- A move library (`src/engine/beat/moves/`): pure functions `(ctx, clock, params, shots) → draw`, deterministic, no `ctx.filter`, same cost rule as transitions (≤1 live render + cached bitmaps).

### 5.3 Lints the factory should run (so agents can't ship a bad Reel)
- Frame 0 is not static and has a subject or type (hook rule).
- No stretch > 1.5 s without an event, except a Hold ≤ 2 beats followed by a hit.
- Exactly one drop bundle per arc; nothing bigger than it.
- Type in its safe region on every accent frame (qa/safezones.mjs already does this).
- Loop seam difference below a threshold (pixel diff of the first and last frame).
- Segment ≥ 9 frames; same input → same pixels.

### 5.4 A sketch (for discussion, not final)
```json
{
  "id": "w3-gridrush", "format": "reel", "lengths": ["short", "long"],
  "slots": { "short": [6, 9], "long": [9, 12], "reuse": "reframe-then-repeat" },
  "arc": {
    "short": [
      { "role": "hook",  "bars": 1 },
      { "role": "build", "bars": 2 },
      { "role": "hold",  "beats": 1 },
      { "role": "drop",  "bars": "fill", "align": "drop" },
      { "role": "outro", "bars": 1, "ending": "loop" }
    ]
  },
  "base": { "drift": { "speed": 0.06, "ramp": "velocity" } },
  "cues": [
    { "in": "build", "on": "beat",     "do": "split", "layout": "grid+", "punch": 0.1 },
    { "on": "hit.roll",                "do": "stutter", "n": 2 },
    { "in": "drop",  "on": "part.start","do": "bundle", "name": "collapse-to-hero" },
    { "in": "drop",  "on": "beat",     "do": "punch", "amt": 0.08 }
  ],
  "type": [ { "field": "title", "in": "drop", "on": "part.start", "move": "slam", "region": "center" } ],
  "transitions": { "hook": ["cut"], "build": ["cut", "zoom"], "drop": "flash" },
  "ending": { "kind": "loop", "seam": "hero-to-tile-1" }
}
```

---

## 6. Phasing

### MUST (5)
1. **Song structure in the clock (S).** `BeatClock` gets part/section role, energy, last hit kind, bar/phrase, time to next anchor. Maps already have sections; B-050 gives drops for My songs. Unlocks everything else.
2. **Drop-aware section start (S).** Short's default start = 1–2 bars before the song's drop; the section picker shows cut ticks and a drop marker. Every Reel gets better at once, with no new template.
3. **Move library v1 (M).** Drift (with velocity ramp), Punch, Reframe, Stutter, Flashframe, Split, Reveal (shutter + type mask), Type-on-beat, Hold, Drop bundle, Loop. Rewrite `w2-beatdump` on it as the proof (same look, plus an arc and a loop).
4. **Arc + loop + hook rules (S/M).** Arc parts in `BeatPlanSpec`, loop ending, and the lints in §5.3 in qa. Transition policy by part (replaces index-based Auto).
5. **Wave V1 = 6 Reels on the grammar (L).** Recommended: Grid Rush, Three Shots, Word Window, Platform Board, Mood Swing, Top 5 Rank. Each with its own look. Owner approves rendered webm first (reels-v1 process).

### SHOULD
- Data-described Reels with study A (the §5 schema), so wave V2 can be agent-authored. (M, after MUST 3.)
- Photos per length (Short/Long min–max) in the draft and editor. (S/M)
- Energy control (Calm | Normal | Wild) replacing the Transitions row, the row kept under "More". (S)
- Depth layer (blurred background copy + parallax) as a shared base. (S)
- Upgrade flashcut and countdown: countdown's reveal on the drop; flashcut loop ending. (S)

### LATER
- Part C clip moves: Ramp (time remap), Freeze, Rewind, Loop-a-moment; `prefers: clip` slots; motion-peak alignment.
- Contact Sheet and Passport Stamp (more layout code); Echo Trail, Chai Bill.
- User-placed accent ("hit here") on the section picker.
- Trending music (tempo-only) using the same arcs with approximate timing.

---

## 7. Owner questions (each with a recommendation)

1. **Short Reels loop instead of ending on a card?** A loop earns replays; a card states the title. **Recommend:** Short loops (title shows during the drop); Long may end on a moving card that hands back to frame 0.
2. **Replace "pick one transition" with an Energy choice (Calm | Normal | Wild)?** The template then picks the move per moment (soft in the intro, signature on the drop). **Recommend:** yes; keep the 8 tiles under "More" for people who want them.
3. **Start Short Reels just before the song's drop by default?** The best moment lands at 2–5 s instead of never. **Recommend:** yes, 1 bar before the drop for Short, the song's start of build for Long; the user can still drag the box.
4. **Wave V1 picks and looks.** **Recommend:** Grid Rush, Three Shots, Word Window, Platform Board, Mood Swing, Top 5 Rank, each with its own palette and type style (not all black + lime + ANTON). Contact Sheet and Passport Stamp go to wave V2.

---

## Sources
- CapCut beat sync guide: https://www.capcut.com/resource/how-to-sync-music-to-video-beats-in-capcut
- CapCut speed ramp templates: https://www.capcut.com/resource/best-speed-ramp-capcut-templates
- CapCut remix template format (4–8 shots): https://www.capcut.com/resource/how-to-make-x-remix-trend-capcut-template
- Edits beat markers (2026): https://beebom.com/instagram-edits-adds-beat-markers-editing-feature · https://hypebeast.com/2026/6/instagram-edits-app-adds-beat-markers-and-ai-tools
- Edits templates and features: https://www.inro.social/blog/edits-new-meta-app · https://www.fonearena.com/blog/?p=470794
- Canva Beat Sync: https://www.canva.com/en_in/help/syncing-audio-with-video/
- VN / InShot auto beat (secondhand): https://spliceapp.com/blog/best-apps-for-beat-driven-edits
- Hooks and loops (creator blogs, numbers unverified): https://postiz.com/blog/why-your-reels-arent-going-viral-hook-framework · https://www.opus.pro/blog/ideal-instagram-reels-length
- Reels safe zones (Meta ad guidance via third parties): https://www.socialync.io/tools/safe-zones/instagram-reels · https://www.hopperhq.com/blog/instagram-reel-size/
