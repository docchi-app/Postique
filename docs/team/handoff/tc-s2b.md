# tc-s2b handoff (transitions-core S2b, owner clip fixes)
Branch feat/tc-s2b (from feat/creator-r1-fix3 @ 4a91f7c). Checks green: tsc, build, qa/{trans,tc-s2,hits,hits-detect,beat,wrapped12reel-plan}.mjs.
Clips (360 px, with audio) + 6 fps contact sheets: design/transitions-core s2b/ (fast-170bpm-lively-auto, twelve-frames-noCuts-dhol-lively-auto).

## Done
1. Auto = ONE type per phrase (2 bars; bar from the song's downbeats when known). `schedule()` keeps `phrasePick`; it re-picks only at the first change of a new phrase (never the previous phrase's type). Roll, own, local changes and the end card sit outside it. Creator Auto unchanged.
2. Fast gap (< 15 f = 0.5 s to the previous OR next change): Auto draws from `FAST_POOLS` (zoom/whip/cut/flash; Calm keeps its fades); window = min(len, max(2, floor(0.2 x gap)), 0.45 clamp) for any type, named ones included. `auto.ts`: FAST_GAP, FAST_SHARE, HARD, FAST_POOLS.
3. Twelve frames: the 13 changes are `own` (no painted transition over the template's animation; the deal-out is the one change into the end card). Plate wipe, bar fill, number roll and old/new words all use ONE clock `monthSwap(monthFrames) = clamp(floor(0.2 x month), 2, 6)` f from the month start (wrapped12reel.plan.ts), no private 0.34 s / 0.1 s / delay timing left. Cover holds at most 1 bar (COVER_MAX_BEATS 4). End deal-out stagger 20 -> 10 ms.
4. QA: trans.mjs `checkPhrases` (same type per phrase, new phrase differs, hard edges in fast gaps, window <= 0.2 gap), tc-s2.mjs `phrases()` + w12 own/cover/shared-clock source check. "Differs from named" now types OR drift (one type per phrase can equal a named one; Auto still drifts 1.03).

## Flags for the lead
- "Each month >= 2 beats" is NOT reachable on Short: it has 18 free beats at 124 BPM (9 s) vs 26 needed (24 for months). Short 124: cover 4 beats (was 5), months 1 beat (0.48 s); the leftover beats go to the last month. Long 124: months 2.5 beats. To honour the rule the Short length for this template would have to grow to ~12 s, or the template go Long-only. Owner call.
- Month change is `own`: the wipe STARTS on the beat (not ends on it like painted windows). Label crossfade is within the same window.
- Rule 2 applies to any type incl. a named Fade at fast gaps (window shrinks to ~2 f); only Auto's TYPE choice is restricted.
- Clips: rendered through qa harness renderFrame (the app path), Baraat sped x1.17 (170 BPM) and Dhol Bounce 124, Short, Lively, Auto, real sample photos. Render script lives in the builder scratch (not committed).
