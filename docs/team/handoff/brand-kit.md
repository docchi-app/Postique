# Handoff: brand kit designer
Branch `design/brand-kit`. Spec + mockup only; no app code. Round 3b is ready for the lead's look.
- Done: loader redrawn (the tapped cover comes forward, then one lime light goes round its edge) for list, open, export, save and the small size; the dot clears every letter; mark and name 16% larger; walking dot removed; spec "Round 3 (current, with 3b)".
- In the mockup: `dotPath` (the path), `.ln` (the line), `SZ` and `--s` (opening size, keep both equal), `.edge` and `@keyframes turn` (the light), `come` (the cover coming forward), `#freeze` (2 s busy test).
- Verify: `mockups/brand-kit/index.html` `#opening` (switch, Play again, Slow motion), `#walk` (tap a template, 4 s waits), `#loaders` ("Keep the phone busy for 2 s").
- Owner should know: at the larger size the phone's first frame shows only the mark; the name fades in (Android's 192 dp circle).
- Left to check: a real phone (above all the first frame, and the light while a real page is being built).
- Lead: update the artifact.
