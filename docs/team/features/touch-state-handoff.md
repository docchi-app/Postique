# Touch state (builder A2): handoff
Branch `fix/touch-state`. Spec: touch-text-fixes.md (A1 to A3). **Fix built; gate not finished.** Delete this file when A is done.

## Built (LiveCanvas, WordBox, WordTools; Editor.tsx NOT changed)
- `useAbandon` (WordBox.tsx): a new first finger anywhere, window blur, app hidden and unmount end what is open. Used by the picture, the word handles and the two sliders (a lost end left the slider "held", so later sizes were worked out from old words; by reading).
- LiveCanvas `finish()`: cancels every open gesture, refs cleared first; also on a lost capture of an owning finger. Safe captures; `end` in `finally`; a second finger no longer takes over a busy first one; the swipe belongs to one finger id.
- A lost end, whatever lost it, no longer survives the next touch. The phone's cause is still NOT proven.

## The three suspects
- Refused capture: the path is real (a throw after `pinch.current` was set); it needs a finger already gone, so an earlier lost end. Fixed; check part `cap`. Not seen red on main yet.
- `drag.move` throwing before `drag.end`: order confirmed by reading; no input found that makes it throw. Fixed with `finally`; no test.
- `touch-action`: rejected by reading (computed from React state each render; `none` and `pan-y` both deliver a sideways drag).

## qa/touch-mix.mjs (header lists options; `npm ci`, `npx vite --port 5199`, `URL=http://localhost:5199/ node qa/touch-mix.mjs`)
- On the branch, 360: `owner,cap` 8/8 and `ends,draft` 60/60 (run before the last waiting changes in `tool`, `pick`, `swipes`: rerun).
- `mix` at STEPS=100: 3/4 seeds pass; seed 2 failed `swipe 1->3` (15 steps, last: swipe/sheet). OPEN. Earlier mix failures were swipes begun while the sheet or strip still moved (one traced: finger off the picture; one with all events delivered). Not proven for this one. `SEED`, `STEPS` rerun it; it depends on load.
- Too slow for the spec: owner+cap 20 s, ends+draft 155 s, mix 100 steps 150 s per width. 300 steps under 3 min does not fit with a full alive test each step on 4 cores: ask the lead.

## Left
1. Red on main (second worktree, own port). 2. Settle the seed 2 swipe. 3. 412x915. 4. 5 steady runs. 5. word-turn, word-drag, word-size, word-slides, photo-pan, back, undo, build (`tsc -b` passed after the app change). 6. Not tried: Hindi (paused), a phone, a real app switch.
