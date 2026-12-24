# Handoff: brand kit designer, round 4 (one opening)
Branch `design/brand-kit`. Mockup + spec only, no app code. Brief: `features/brand-kit-round4-brief.md`. Stopped at the 200K limit.
**State: the opening is designed and works as a prototype. It is NOT in the mockup page yet, the spec has no Round 4 section, and nothing was measured on the slow setting.**

## The opening kept: "the dot becomes the button"
The lime dot ends as Home's lime "Start with your photos" button (same colour, our main action). Home rises behind it. 1.76 s by the time table (limit 1.8, aim 1.5-1.7: try to trim).
| ms | What moves |
|---|---|
| 0-120 | launch frame: mark only, 135 px tall, centred (owner's first brief). The chip grows from its corner |
| 120-550 | the mark shrinks and slides left and IS the p (stroke widths match when squeezed to the letter's size); the letters slide out from behind it; the dot hops round the bowl, over the letters, onto the i. Curve (.6,0,.12,1) |
| 550-880 | name still (62% of the width, 268 at most). Home late = wait here |
| 880-1150 | letters slide in behind the stem of the i, the stem goes up into the dot, the dot grows back to chip size. Curve (.55,0,.75,.35) |
| 1150-1220 | breath |
| 1220-1340 | dip 15 px, a hair flatter |
| 1340-1700 | springs up as a 4:5 slide, widens into the button; Home's parts rise from +50 ms, the two columns at two speeds |
| 1700-1790 | lime fades off the real button, so its words appear |

Why the others lost, from strips at 390 wide:
- Round window: any app could have it, and the lime tint makes Home look dirty on the way.
- 4:5 window: same tint, hard edges cut Home's cards, reads as a crop.
- Dot flies off, cards rise: clean, but the dot leaves and nothing is left of it.

## Prototype: `mockups/brand-kit/round4-wip/` (delete the folder once it is in the page)
`op.js` + `op2.js` replace the block from `/* opening: one mover` to `/* captions and waits */` in `index.html`; the new CSS is in `build.py`. `TM` holds all times. `MODE` card / round / slide / fly; keep only `card`. `op.seek(ms)` shows one moment.
Strips: `python3 build.py OUT`, copy `strip.js` to OUT, then `node strip.js card out.png 0,120,240,... 390 844 8 0.4`. Pictures stay in the scratchpad.

## Left to do
1. Look closely at: dot against the growing letters at 240 ms; the q and s meeting at 1000 ms; the button covering "Personal" for a moment on its way; the grey look of cards at 1520-1560 (fade shorter or later); the last frames for a small settle.
2. `play()` today only builds and lets it run. Add: part two starts at 880 ms or when Home is ready, whichever is later (give both parts one start time); tap = skip to Home; remove the splash at the end; replay; half speed; "slow phone" switch (Home late + page kept busy); reduced motion (name with dot, still, short fade); the launch frame button.
3. With orange chosen the dot must turn lime on the way: a point for lime.
4. Page: opening first and big, a full-screen button would help on a phone; take Line and Dot off with their code (`dotPath`, `.ln`, `opk`); fix the Choices text and keep only the brief's three questions.
5. Check 320, 360, 390, 430 and 412x915; Home's layout against the real one (real start buttons: corners 20, 94 tall, top bar 60 tall; the app is dark only); first frame = launch frame; no jump at 1700 ms; 2 s block in both parts; 6x slowdown with dropped frames counted.
6. `brand-kit.md`: Round 4 section (time table, curves, build notes: measure the real button, plain fade if it is not on screen), mark Line and Dot replaced.
7. New from the lead, not started: the live mockup artifact is newer than `index.html`. It has a third opening, "Through the P", with text in OPS, Choices and Questions. Bring it from the live page into the file unchanged BEFORE adding round 4, as a second choice beside it (Line and Dot still go). Do not publish. `build.py` cuts out the whole opening block, so do not let it drop "Through the P".
