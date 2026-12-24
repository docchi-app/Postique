# Brand kit round 3b: the loader, and two small touches (24 Dec 2026)
Report to: session_01DKV8riVgfU8UeVER97FWnd. Branch `design/brand-kit`. Mockup and spec only. T1. First read `brand-kit-round3-brief.md` (owner's words, section 3 limits, working rules, 200K rule and counter command: all still apply), then the handoff.

The lead looked at round 3 frame by frame. Line and Dot stay. The loader does not: a bare square that walks round a card and parks at each corner reads like an old game or a spinner, not elegant. Two of the three ideas were never drawn.

## 1. Draw these three, look at 12-frame strips of each at phone size, keep ONE
- **A. Light on the edge.** The tapped cover stands still. A thin (1.5 to 2 px) edge of light travels smoothly round its rounded border, with no stop at the corners, fading behind itself; same colours as the opening's Line, or lime only. Build it as a turning gradient layer behind the cover inside a clipped rounded box, so only `transform` moves. Keep the speed along the edge even to the eye.
- **B. The cover comes forward.** The tapped cover glides from its place in the list to its place on the page (about 350 ms, `transform` only) and the page fades in round it. If the wait goes on, one thin line under the cover: a short light glides end to end, softly. Nothing else.
- **C.** Your own best idea from the study.
A and B can be joined (come forward, then the edge light) if it stays calm. Choose by eye, not on paper; say in one line why the others lost.
Limits again: `transform` and `opacity` only, moves on through a 2 s main-thread block and at 6x slowdown, nothing shown for short waits, no jump at hand-over. Failure and reduced motion states work.
List, export, save and the small size follow the same idea. The list has no cover yet: it must not look empty; export keeps real slide numbers.
Captions: calm size and place, change softly, one line at 320 px.

## 2. Two touches on the openings
- Dot: on the way up it crosses the first letter p of the name. Shift the path so the dot never touches a letter before it lands on the i. Keep it dipping, about midway, then the small bounce.
- The name takes half of the screen's width. Try mark and name about 15 to 20% larger, compare standing still, keep the better one. It must still match the phone's own launch frame with no jump.

Then clear leftover round 2/3 code of the walking dot, update `brand-kit.md` (Round 3 loader section) and the handoff, push, and message the lead in 8 lines or fewer.
