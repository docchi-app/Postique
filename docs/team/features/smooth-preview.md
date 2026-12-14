# Smooth preview (P1a of capacitor-app)
Status: live (merged 51b9123), owner phone test pending · Tier: T2 · Branch: feat/smooth-preview
Report to: session_01DKV8rg8Y8HYnRCZycSHkqx   (use this id with send_message, not "@parent")

## Goal (2 lines)
The template preview (editor, template open, carousel swipe, filter slider) looks smooth on the owner's phone, measured by what reaches
the screen, not by rAF ticks. Owner (2026-12-14, S24 Ultra 120 Hz): "preview is jerky when a template opens and plays; must be fixed".

## Non-goals
Video export (P1b, features/webcodecs-export.md, separate builder: do not touch export.ts/ExportSheet.tsx). Native feel polish (P1c).
No visual change to any template or to saved files.

## Context to read
docs/team/START.md, architecture.md, qa.md, features/capacitor-app.md ("P0 device results"). Code: src/engine/photo.ts (applyFilter ~164),
src/engine/resize.ts (fitted ~50), src/ui/LiveCanvas.tsx, src/engine/render.ts, src/platform/measure.ts + MeasurePanel.tsx, src/ui/Editor.tsx, src/App.tsx.

## Plan DA findings (verified by lead)
1. applyFilter makes a `willReadFrequently: true` canvas (software-backed) up to 2048 px; drawn every frame into the GPU canvas → texture re-upload per photo per frame. Invisible to the CPU timer.
2. fitted() creates halving-step copies inside renderFrame when a zoom crosses a ladder step → main-thread stalls in the first second after open.
3. The panel's median/slowest-10% of rAF ticks cannot see a few 50–100 ms hitches.

## Acceptance criteria
AC1 Jank meter (native panel, and on the web only with `?perf` in the URL; otherwise zero cost on web): rolling 10 s window of frame times:
    p50/p95/p99/max, janky-frame % (gap > 1.5× refresh interval), stalls > 50 ms count, Long Animation Frames (PerformanceObserver
    'long-animation-frame' where supported) with top script attribution. "Copy report" adds a separate block for the first 2 s after the
    last template open. A thin on-screen frame-time strip (toggle in the panel) the owner can screen-record.
AC2 Filtered photos: no `willReadFrequently` canvas is drawn on the live path. Store the result as an ImageBitmap (or GPU-friendly canvas);
    filter compute does not block the main thread > 16 ms per slider step (worker/OffscreenCanvas or chunking; your call, explain).
    Filter colours pixel-identical to today (qa/same.mjs on filtered templates; tolerance ±1 per channel if a bitmap round-trip forces it, report it).
AC3 No resize() inside renderFrame on the live preview: the fitted ladder for the sizes a template's animation hits is prepared at load/idle;
    if a copy is not ready, draw the nearest ready one. Saved files keep today's quality: qa/exports.mjs passes and qa/same.mjs export
    output identical (export may still resize synchronously, it is not live).
AC4 Flags for owner A/B, switchable in the native panel (persist in localStorage, report shows them): `filterBitmap`, `ladderPrefetch`,
    `maxDpr2` (cap preview DPR at 2), `fps60` (on ≥90 Hz screens draw every 2nd rAF, time from `now` so motion speed is unchanged).
    Defaults: filterBitmap ON, ladderPrefetch ON, maxDpr2 OFF, fps60 OFF (lead decides after the owner's report).
AC5 Template-open choreography: the intro holds at t=0 until the view transition has finished and the photos/samples are decoded
    (img.decode()/createImageBitmap before the transition starts), then plays. No visual change other than the intro starting after the transition.
AC6 qa/smooth.mjs (new): Playwright Chromium, Pixel-like emulation at DPR 2.625, CPU throttle 4× (CDP Emulation.setCPUThrottlingRate),
    `--enable-gpu-rasterization --ignore-gpu-blocklist`; scenarios: open template → play 3 s; apply a filter to 6 photos and drag strength;
    carousel swipe. Output JSON with the AC1 numbers + LoAF list; run main vs branch and report before/after. Target on the branch at 4×:
    no LoAF > 50 ms in open→play; filter drag no main-thread task > 16 ms (report honestly if not reached, with the trace cause).
AC7 Web unchanged except the fixes: qa/safezones, qa/exports, qa/same (carousels, grids, puzzles identical) pass; web bundle grows < 5 kB gz.
AC8 CI android.yml green; APK artifact link in your report.

## Files owned
src/engine/photo.ts, src/engine/resize.ts, src/ui/LiveCanvas.tsx, src/engine/render.ts (only where fitted is called), src/platform/measure.ts,
src/platform/MeasurePanel.tsx, src/ui/Editor.tsx / src/App.tsx (open choreography only), qa/smooth.mjs, new worker file if needed.
Not yours: src/engine/export.ts, src/ui/ExportSheet.tsx, package.json deps (ask first).

## Defaults for open questions (proceed; flag in report)
Q1 Bitmap vs worker for filters → ImageBitmap result; compute in a worker if it is < 1 day extra, else chunked on main thread.
Q2 Ladder sizes unknown for a template → sample renderFrame's requested sizes over t=0..duration once at load (cheap dry run) or precompute from the layout's max zoom.
Q3 LoAF unsupported → omit that line.

## QA steps
qa.md gate (build, safezones, exports, same, screenshots 390/1280, Hindi, simplify + code-review). qa/smooth.mjs before/after table in the report.

## Check-ins
Reply to the lead's status ping in ≤3 lines. Message the lead unasked when done, blocked or waiting. Never edit docs/team INDEX/NOW/decisions; never merge to main.

## DA outcome
MUST taken: M1 jank meter, M2 filter bitmap + ladder prefetch + DPR/60 fps flags, M3 cloud harness; SHOULD taken: open choreography.
Moved to P1b: M4 WebCodecs. Moved to P1c: M5 feel slice, filter slider debounce, hardware back. LATER: WebGL renderer, OffscreenCanvas render worker, bottom-sheet component.

## Built
## Review DA findings + resolution
## Decisions
D-021 (P1 order: smooth preview, then video, then feel).

## Built (merged 51b9123)
- Filter worker → ImageBitmaps (+1/2, 1/4 copies seeded into the ladder); crash/timeout → sync fallback; worker refcounted and terminated when no editor is open.
- Ladder prefetch; live renderFrame never resizes. Jank meter (p50/p95/p99, janky %, stalls, LoAF). Flags: filterBitmap and ladderPrefetch ON; maxDpr2 and fps60 OFF.
- Open choreography: history entry pushed before a ≤450 ms preload; back cancels the open.
- qa/smooth (4× CPU, software raster), main → branch, p50/max: filter-drag 800/1150 → 100/150, filter-pick max 1067 → 100, open max 833 → 633. Open LoAF >50 ms is still unmet on software raster; needs the phone A/B.
- Pixels unchanged: qa/same 72/72 + 114/114, qa/filter 0 diff, qa/exports 5/5. Entry chunk +4.2 kB gz.
