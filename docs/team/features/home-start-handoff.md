# Home start: handoff
Branch `fix/home-start`. One change in `src/engine/samples.ts`; measuring script `qa/home-start.mjs`.

## Cause
Home names the sample photos of every card at launch. Each got its own canvas with the cartoon stand-in painted in it, for all 49 cards,
and every one not loaded yet was painted again when the fonts arrived. In a profile of main (6x CPU) that was about 2.5 s of the 6 s of script.
Each new carousel brought its own set of photos, so the start grew with every batch.

## Fix
A sample's canvas is made and painted when something first reads `img.el`. A photo that arrives before that goes straight in, with no cartoon first.
No template, drawing, export or save code changed.

## Numbers (browser, 412x915, 6x CPU, clean profile, median of 5, ms)
| | 28907b45 | main 265fc75 | branch |
|---|---|---|---|
| four longest frame waits, summed | 4064 | 7043 | 2427 |
| cards on screen have a picture | 4152 | 7062 | 2297 |
| longest task | 1437 | 1903 | 1294 |
| blocking time in 8 s | 4702 | 5768 | 3938 |
| tap sent as Home appears: wait | 2966 | 4708 | 3246 |
| the same tap, answered at (from navigation) | 5305 | 8398 | 4145 |

## Checks
tsc, build, check.mjs, app-saves (just-one-photo, sea-line), trending-ids, notify-ids: pass. Home at rest: main and branch differ no more than main and main.
Slow scroll to the bottom: all 49 cards, none blank. Fast scroll (feed.mjs, 4x, 3 runs), main / branch: picture within 2 frames on both,
p50 50 / 50 ms, p95 100 / 83, longest frame 350 / 350, stalls over 50 ms 47 / 57 (more on the branch; 3 runs do not settle whether that is noise).

## Tried and dropped
Painting the carousel papers later (1.5 s after the fonts): no measurable gain in 3 runs, so not in the branch.

## Left on the table
- Cards on screen still paint the stand-ins of slides that are out of view (about 1 s at 6x). Skipping those means changing `cover()`, which saves share.
- `planBreaks` dry runs for the first cards: about 0.6 s at 6x.

## Second round, 26 Dec (live, d5a08b55)
The carousel papers are painted in a worker (`src/templates/wave5/paper.worker.ts`, `papertile.ts`), so they no longer hold up the page.
home-start.mjs, 6x CPU, median of 5, main before → after, ms: blocking time 7447 → 1228; longest task 2153 → 441; Home shown 3922 → 2507; quiet at 9853 → 2522; tap answered after 2224 → 295.
This is a much bigger gain than "painting the papers later" above: there the same work still ran on the page.

## Check again
`DIRS="main=/path/to/main/dist,branch=dist" node qa/home-start.mjs` with nothing else running (about 20 s a run per build).
