# B-041 Design DA audit: sheet touch scrolling, Type sheet at half, carousel slide under the header

Branch `design/b041-audit` (base main 62fe633). Method: production native build (`npm run build:native`), Playwright Chromium with
mobile emulation (hasTouch, isMobile; 390x844 en and 360x800 hi), **real touch input** through CDP `Input.dispatchTouchEvent`
(touchStart, 12 touchMoves 16 ms apart, touchEnd). No wheel, no mouse. Every gesture was traced (touch/pointer/scroll events, defaultPrevented,
cancelable) and the scroller's scrollTop/scrollLeft read before and after. Android emulator: not run (time-boxed; the Chromium
trace already pins the cause, and WebView uses the same scroll-chain code). Run it on the device for the builder's final check.

## 1. TOP: swipes in the sheets often do nothing (vertical and horizontal)

**Reproduced on the first try.** Photo dump carousel, Photos tool at half: 0 px on every swipe across the photo strip (388 px to scroll).
Type tool at half: a vertical swipe that starts on the Effect / Text colour pill rows moves the body 0 px; the same swipe started on the
gutter moves it 52 px (its full range). Each failing gesture has the same trace: `pointerdown → touchstart → touchmove → pointercancel →
touchmove (not cancelable) ×N → touchend`, with **no scroll event on any element**. The browser did take the gesture for scrolling (that is
what pointercancel and the uncancelable moves mean), but scrolled nothing. No preventDefault was involved.

**Root cause: `src/styles.css:1978-1993`.** The rule

```css
[role='dialog'], [role='dialog'] *, [role='menu'], .a-sheet, .a-sheet *, .sheet-wrap, .sheet-wrap *, .note-wrap, .note-wrap *, .pv, .pv * {
  overscroll-behavior: contain;
}
```

puts `overscroll-behavior: contain` on **every descendant** of a sheet. Any box with `overflow: hidden` (or clip) is a scroll container. That
includes the photo thumbs (`.h-thumb`, editor-v2.css:1023-1029), the type tiles, pills with rounded clipping and every ellipsis label.
Chromium and Android WebView end the scroll chain at a scroll container whose overscroll-behavior is not `auto`, even when that box
cannot be scrolled by the user. So the gesture latches to the thumbnail or pill under the finger and goes nowhere. A swipe only works
when the finger lands on a gap or a label that does not clip. That is the owner's "it works after I touch somewhere else".

Proof (A/B on the same page, same gesture, only the CSS changed):

| change | photo strip swipe |
|---|---|
| as shipped | 0 px |
| `overscroll-behavior: auto` on `.hrow` only | 0 px |
| on `.pstrip`, `.h-panel`, `.a-sheet` (non-scrollers) | 0 px |
| no mask-image on the strip | 0 px |
| `.a-scroll { touch-action: auto }` | 0 px |
| **`overscroll-behavior: auto` on `.h-thumb, .h-slot, .slot-img`** | **145 px** |
| **JS: `auto` on every overflow:hidden box in the sheet** | **145 px** |

Full gate (qa/sheet-touch.mjs, below): see "Gate numbers".

**Fix direction (builder):**
1. Delete the `*` descendant selectors in styles.css:1981-1991. Put `overscroll-behavior: contain` only on real scroll bodies:
   `.a-scroll`, each dialog/sheet/menu scroll body (`.sheet-wrap` body, `.note-wrap` body, `.pv` scroller, Settings sheet body; grep for
   `overflow-y: auto` inside overlays).
2. Horizontal rows inside a sheet (`.hrow`, `.tstyles`, `.seg-scroll`, `.filters`, `.layouts`, `.swatches`, `.type-opts`, the photo strip):
   `overscroll-behavior-x: contain; overscroll-behavior-y: auto`. The x part stops Android's back-swipe and the edge glow. The y part lets a
   vertical swipe that starts on a row hand over to the sheet body (Instagram/CapCut behaviour).
3. Never put a non-auto overscroll-behavior on a box that is not meant to be scrolled by the user. Add that as a line in qa.md "UI polish".
4. The page lock is unaffected: useScrollLock (src/ui/useScrollLock.ts) holds the body, and `.a-scroll` keeps `contain`.

**Same cause elsewhere (MUST, same fix):** the rule also covers `[role=dialog] *`, `.sheet-wrap *` (Export sheet, action sheets),
`.note-wrap *` and `.pv *` (full-screen Preview). Any swipe there that starts on a thumbnail, a clipped label or a rounded card is dead
too. Re-run the gate over those overlays after the fix.

**Secondary (SHOULD): the non-passive touchmove listener on the sheet body**, `src/ui/Editor.tsx:1772-1801` (`addEventListener('touchmove',
tm, { passive: false })` at :1794). It is registered on `.a-scroll`, so every touch in the body waits for the main thread before the
compositor may scroll. The desktop Chromium run shows no long tasks and no delay. On a mid-range phone, a pill tap starts a canvas
re-render (40-130 ms frames per the comments at Editor.tsx:1078/1697), so the first swipe after a tap starts late. Fix direction: make it
`{ passive: true }`. Pull-to-drag at scrollTop 0 needs no preventDefault: give `.a-scroll` `overscroll-behavior-y: none`, so a downward pull
at the top scrolls nothing and shows no glow, and move the sheet from the passive moves. The uncancelable touchmoves keep coming after
pointercancel; the trace shows them. Keep the head drag (pointer capture on `.a-head`, `touch-action: none`, editor-v2.css:518) as is: it is
only on the header.

Ruled out: useScrollLock (no touch handlers; body `position: fixed` only); setPointerCapture (only on `.a-head` and the preview canvas, not
the body); `touch-action` (`.a-scroll { pan-y }` does not reach the rows, because Blink resets the pan restriction at every overflow:auto
scroller, and `.hrow` is `pan-x pan-y`); a stale `dragging` state (none seen; `drag.current` was null after every gesture); the sheet's enter
animation (with the CSS fix, a swipe 60 ms after the tool tap scrolls 125 px).

## 2. Type sheet at half does not scroll (Animation row cut off)

**Same root cause as #1.** Geometry is fine: at half the Type body overflows by 52 px (`.a-scroll` 558-780 at 390x844; scrollHeight 274,
clientHeight 222) and scrolled to the end, the Animation row ends inside the body, above the tool bar (sweep: no "last row cut" anywhere).
The Type body at half is almost all pill rows and tiles, which kill every swipe (#1). Only the 16 px gutter or the row labels work.
With the CSS fix, every start point scrolls the full 52 px.

SHOULD (design): at half, the Animation row peeks only ~10 px under Text colour (qa-shots/b041/sweep/390-en-carousel-type-half.png), so
nothing says "scroll". Either size the Type half detent to end mid-row (≥ 40 % of the next row showing, Google Photos/Snapseed style) or
fit all four rows (the sheet needs +52 px at 390, `--a-half-x` like the Reel's Look tool, Editor.tsx:2066).

## 3. Carousel slide under the header ("Sample photos" chip clipped)

**Reproduced at every tool × detent, 390 and 360, en and hi (40/40 carousel sheets in the sweep; story and reel are clean).**
Measured at 390x844: header 0-56, `.v2-prev` (the clip box) 56-431, `.preview` 34-431, chip 44-64. The chip is mostly above the clip,
and the slide sits flush under the header with no gap.

Root causes:
- `src/ui/Editor.tsx:1054` `cropU = 27` design units and `src/ui/editor-v2.css:238-243` (`.v2-prev.crop { height: var(--ph); overflow:
  hidden }`, `.v2-prev.crop .preview { margin-top: calc(var(--ct) * -1) }`). The crop cuts the empty band above the slide (22.5 px at
  390, 20.8 px at 360).
- `src/styles.css:1846-1853` `.sample-chip { top: 10px }` is measured from the top of `.preview`, which is inside that cut band. So the
  chip is cut by the crop's own clip, right under the header.
- `.v2-fit.top` picks up the Home header's global `.top` rule (`src/styles.css:231-239`: `padding: 0 16px`, `height: 60px`,
  `position: sticky`, `z-index: 5`). The class name collides. The fix note at editor-v2.css:224 only undoes `align-items`. The measured
  result: the 8 px `padding-top` of `.v2-fit` (editor-v2.css:215) is not there (picture top = header bottom = 56).

Fix direction: rename `.v2-fit.top` (e.g. `.v2-fit.hug`) so the global `.top` never reaches the stage, and restore the 8 px gap. Place
the chip from the crop, not the preview: in crop mode use `top: calc(var(--ct) + 8px)`, or move the chip out of `.preview` into `.v2-prev`
at `top: 8px`. Check the 360/hi chip (24 px tall) clears the slide's DEC '26 / 01/04 labels.

## 4. Sweep (C): every sheet × detent × template, 390/360, en + hi

qa/sheet-sweep.mjs: carousel, reel and story × Photos, Words, Look, Colour, Type × half, full × 390x844 en, 360x800 en, 360x800 hi and
390x844 hi = 120 sheets. Report: `qa-shots/b041/sweep/report.txt`; shots: `qa-shots/b041/sweep/`.
- Last row reachable when scrolled to the end: **120/120 OK.** Every "can't reach" is touch (#1), not geometry.
- Body never under the tool bar: 120/120 OK.
- Picture/chip under the header: 40 fails, all carousel (#3).
- No clipped text found inside the sheet bodies.

Further findings (beyond the 3):
- **MUST**: the same overscroll trap in every other overlay (`[role=dialog] *`, `.sheet-wrap *`, `.note-wrap *`, `.pv *`). Same fix as #1.
- **MUST**: qa/audit-ui.mjs's `chain()` (wheel only) and the old scroll-lock QA (qa/scroll-lock.mjs) could not catch this. Wheel events
  chain differently from touch. Make qa/sheet-touch.mjs the gate for any sheet/scroller change (qa.md "UI polish").
- SHOULD: the passive touchmove listener (see #1, Editor.tsx:1794).
- SHOULD: the slide-chip row under the carousel: chip "4" is cut by the pinned "+" at 390 (see 390-en-carousel-type-half.png). The row
  needs its end padding or a fade before "+" (qa.md: "a peek of the next, no overflow past the screen").
- SHOULD: Type at half shows a ~10 px sliver of the Animation row (see #2).
- LATER: the gate runs desktop Chromium. Add one Android-emulator pass (`adb shell input swipe`) over the photo strip and the Type sheet
  to the release checklist.

## 5. Acceptance gate for the builder: `qa/sheet-touch.mjs`

```
PQ_COMMIT_TIME=1 npm run build:native && node qa/sheet-touch.mjs qa-shots/b041/touch     # CFG=a,b  TPL=carousel,story,reel  MIN=24
FIX=1 FIX_CSS='<css>' node qa/sheet-touch.mjs <dir>                                       # try a CSS fix without a rebuild
```

For every template (carousel, reel, story) × tool × detent (half, full), with real CDP touch:
- **first swipe right after the tool tap / detent change** (60 ms, sheet still animating) must scroll the body;
- a vertical swipe **from the middle of every visible row** (pill rows, tile rows, segmented rows) and from the gutter must scroll the body;
- a **second swipe during the momentum** of a flick must move it;
- **every horizontal scroller** in the sheet: the first swipe, and a swipe 30 ms after tapping a pill in that row, must scroll it.
Pass = moved > MIN px (24), or the scroller was already within MIN of its end. Exit 1 on any fail; per-swipe report and shots of failing
sheets. Extend the template list to the other overlays (Export sheet, Settings sheets, Preview) once their scrollers are wired in.

## Gate numbers

qa/sheet-touch.mjs, CFG=a,b (390x844 en, 360x800 hi) × carousel, reel, story, 239 real-touch swipes:

| build | ok | FAIL |
|---|---|---|
| main as shipped (`qa-shots/b041/touch-main/report.txt`, shots of failing sheets) | 179 | **59** |
| + candidate CSS (`.a-sheet .a-scroll * { overscroll-behavior: auto }` and `overscroll-behavior-x: contain` on the row scrollers), injected with FIX=1 (`qa-shots/b041/touch-fix/report.txt`) | 224 | **14** |

The 59 baseline fails: photo strip at half (all swipes), Type at half from any pill/tile row (both widths, all templates), Look's
rl-tiles and subs rows, filters after a tap. With the CSS: all of those pass.

The 14 that remain fall in three cases that repeat per template: "first swipe 60 ms after the detent change" (Words full), "first swipe 60 ms
after opening" (Type half, from the tiles) and "filters row right after a tap" (Look full). **None reproduces in isolation**: with the same
CSS, a swipe 60/150/250/400 ms after the half→full tap scrolls 125 px every time, and a swipe 30 ms after a filter tap scrolls 145 px. So
they depend on the gate's sequence (state left by the previous tool or detent), not on timing alone. The builder must either get them to 0
after the real fix (the passive-listener change may clear them) or show they are harness state, by running each in a fresh page. Do not
lower MIN or drop scenarios to get green.
