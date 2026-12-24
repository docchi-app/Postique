# Brand kit round 4: ONE opening, a banger (24 Dec 2026)
Report to: session_01DKV8riVgfU8UeVER97FWnd. Branch `design/brand-kit`. Mockup and spec only, NO app code. T1.
Read first: the Round 3 section of `brand-kit.md`, then `brand-kit-round3-brief.md` (owner's words, limits, working rules).

Owner's words: "Check these 2 take the design inspiration from these and make a banger of one." They sent two screen recordings of app openings. Recordings stay private; this is what they show (principles only, never copy the look, colours or shapes).

## The two openings, measured frame by frame
**1, flat strong colour, about 2.6 s then the app.**
| About | What moves |
|---|---|
| 0-130 ms | the one-letter mark pops up from about 80% size, then holds about 450 ms |
| 580-850 ms | the mark shrinks and slides left; the words come out of it, so the mark BECOMES the first letter of the name |
| 850-1400 ms | the name holds, still |
| 1400-1750 ms | the name folds back in from the right, letters eaten by the edge, down to one small dot that was in the mark all along |
| 1750-2000 ms | the dot sits still in the middle: a held breath |
| 2000-2350 ms | it sinks, slowly then faster (the wind-up) |
| 2350-2700 ms | it shoots up, growing as it goes, off the top |
| after | the round shape opens the app: a mask, app inside, straight into Home |

**2, white, about 1.0 s.**
| About | What moves |
|---|---|
| 0-150 ms | mark pops in with a small overshoot |
| 150-450 ms | it sinks a little (wind-up), a hair smaller |
| 450-700 ms | it flies up and fades near the top |
| 550-950 ms | the home tiles rise in its wake, two columns at slightly different speeds, chips on top, then the bottom bar. No gap between logo leaving and Home arriving |

**Why they work:** one object carries the eye from first frame to Home and never cuts; every big move has a wind-up; there is stillness between moves; flat colours; the last move OPENS the app instead of fading to it.

## Make one opening for Postique
Direction (better it if you can, by eye): our dot on the i is the hero.
1. Starts on the phone's own launch frame (mark only, no jump).
2. The mark becomes the name in one move; the name does not just fade in.
3. A short still moment to read "Postique".
4. The name folds into the lime dot of the i. The dot holds one breath, dips, then springs up.
5. The dot OPENS into Home. Try at least: (a) round window, (b) the dot becomes a 4:5 slide, our own shape, that grows to the full screen, (c) it flies off and Home's cards rise in its wake at two speeds. They may be joined. Home shown must be our real Home layout, and hand over with no jump.
Draw the options, look at 16-frame strips at phone size, keep ONE. One line each on why the others lost. The owner wants one, not a choice.

Limits
- Owner found round 2 "too much", so: flat, one moving thing at a time, no glow, no hologram, no flash, no trails, no particles.
- Length: aim 1.5 to 1.7 s in all, never above 1.8 s. Cold start only; a tap skips to Home. Home loads underneath during it. If Home is late, wait in the still moment (name), never in the middle of a move.
- Slow phones: `transform` and `opacity` only. An animated `clip-path` or mask repaints: build the opening window with scaled layers (for example a clipped box scaled up with its content scaled the other way, or a scaled ground with a hole). Prove it runs on through a 2 s main-thread block and at 6x slowdown; count dropped frames.
- Reduced motion: name with its dot, still, short fade.
- 320, 360, 390, 430 wide and a tall 412x915; light and dark Home if the app has both.
- Icon, loader and captions of round 3 stay as they are.

## Page
Same mockup file. The new opening goes first, big, with replay, half speed and a "slow phone" switch. Take round 3's Line and Dot off the page (they stay in git history). Keep it short: opening, icon, loader, captions. Update `brand-kit.md` (Round 4 section with a time table, curves, build notes; mark Line and Dot replaced) and the owner's questions: keep only (1) the opening, yes or change; (2) lime or orange; (3) replace old icon, opening files, Home logo and notification icon.
Do not publish the artifact; the lead does. Pictures and frame strips go to the scratchpad only; send the lead nothing but text.

## Working rules
Context limit 200K: run the counter in `docs/team/START.md` "Rotation" at start and every 5-8 tool calls; hand off before 200K, never guess. Commit with `[skip ci]`, push to `design/brand-kit` only. Plain words, no names, keys or emails. When done, message the lead in 8 lines or fewer: what it does, length, measured frames on the slow setting, weak points.
