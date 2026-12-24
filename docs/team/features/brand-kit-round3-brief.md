# Brand kit round 3: brief for the designer (24 Dec 2026)
Report to: session_01DKV8riVgfU8UeVER97FWnd. Branch `design/brand-kit`. Mockup and spec only: no app code (D-113). Tier T2.

## The owner's words on round 2 (these win over brand-kit-brief.md and round 2)
> both hologram and dot are too much.
> With hologram I meant a bright holographic line will pass from the apps name from top left to bottom right.
> For dot I wanted it to ease in from left top and then take a dip in the middle and the bounce to its place.
> the template opening is also too much. On slow phone it will look bad. We need a elegant style loader to show when opening a template page.
> This is just a average design from you. Take design and motion inspiration from web and product designers and make it.

Earlier, still in force: round 1's walk loader "has nothing in it". So: not empty, not busy.
In short: far fewer things moving, each one moving beautifully.

## 1. Study first, then draw
Look on the web (WebSearch / WebFetch) at how product and motion designers do app openings and loading states: named studios and designers, design system motion pages, write-ups with real durations and curves. If pages are blocked, say so; never invent a source.
Write a short section "Round 3: what I studied" in `brand-kit.md`: 6 to 10 references with links, and for each ONE thing taken from it (timing, curve, restraint, order). Principles only; never copy anyone's design, mark or artwork.

## 2. Two openings, one switch
Everything else on the screen stays still: plain ground, mark and name. No card, foil, tilt, sparkles or falling pieces.
- **Line** (replaces Hologram): the name stands there; ONE thin bright holographic line passes diagonally across the NAME, from top left to bottom right, once. The colour lives in the line and only where it touches the letters; the letters are plain before and after.
- **Dot** (replaces Dot and flash): the i has no dot. The dot eases in from the top left of the screen, dips in the middle of its path (a real curve that goes down and comes up again), then bounces to rest on the i. One continuous path, speed carried through the dip, a small settling bounce. He did not mention the small camera flash this time: leave it OUT, and note in the spec that it can come back as one faint blink on landing.
Aim at 1.2 s or less in all, then Home. Reduced motion: name standing still, short fade.

## 3. The loader for opening a template page
The wait after tapping a template, until its page can be used. Must be elegant, light, and right on a SLOW phone:
- One idea, one moving element at a time. No stack of real slides, no moving photos, no per-frame painting.
- Move only `transform` and `opacity`, so it runs apart from the busy main thread. No canvas loop, blur, filter, mask, big shadow, layout change. While the page is being built the main thread can be stuck for whole seconds: the loader must keep moving and look calm even then. Prove it: block the main thread for 2 s in the mockup and show it keeps moving; test at 6x CPU slowdown.
- Short waits show nothing (keep round 2's delay rule), it never flashes in and out, and it hands over to the page without a jump.
- It should clearly belong to Postique (the mark, the dot of the i, or the template's own shape) and still say something: use the brief's captions word for word. No spinner, dots in a row, shimmer or sparkles.
- Sketch at least three ideas privately, look at frame strips of each, show the owner only the best ONE.
Then bring the list, export and save waits into the same quieter family with the same limits. Keep real progress where the app knows it. Do not add new waits.

## Bar
He has called two rounds "mediocre" and "average". Before you report, look at frame strips (about 12 frames) of every motion at phone size, and at the screens standing still. Judge spacing, type size, balance, curve and ending. Redo what looks ordinary, crowded or cheap.
Keep the page easy for him: opening first, big Play again, the switch, one motion at a time, never two samples side by side, plain words. Round 2's openings and loaders leave the page (git keeps them). Icon and palette stay as they are. No photos of Indian faces. Self-contained html, no outside links loaded, nothing secret.
Add a "Round 3" section to `brand-kit.md` (timings, curves, sizes, what a build needs) and mark round 2 as replaced. Refresh `docs/team/handoff/brand-kit.md`.

## Working rules
Read `docs/team/START.md`, this file, then only the parts of `brand-kit.md` and `mockups/brand-kit/index.html` you need (narrow reads). Commit and push to `design/brand-kit` often, `[skip ci]` in messages. No pictures or videos on code branches. Do not touch INDEX/NOW/decisions, main, or the artifact (the lead updates it). No PR.
Hand off at 200K context. Run this at the start and every 5 to 8 tool calls; stop at first reading + 95K, never above 200K, with everything pushed and the handoff written:
`python3 -c "import json,glob,os;f=max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')),key=os.path.getmtime);u=[d['message']['usage'] for d in map(json.loads,open(f)) if d.get('type')=='assistant' and d.get('message',{}).get('usage')][-1];print(sum(u.get(k) or 0 for k in('input_tokens','cache_creation_input_tokens','cache_read_input_tokens')))"`
When done, blocked or waiting, message the lead in 10 lines or fewer: commit, what was built, what you checked, what you could not check.
