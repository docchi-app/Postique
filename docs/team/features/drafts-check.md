# `qa/drafts.mjs` red again (27 Dec): what each red line was

Branch `fix/drafts-check`, from `fix/small-2` at 8b15bef. **No app fault found on the built site. No app code changed.** Only `qa/drafts.mjs`.

Built site (`vite build` + `vite preview`), after the change: **186 of 186** (the 185 of before plus one new Back check), run as two processes: AC1, MISC1, MISC2, ONE 97 of 97; AC2 to AC5 89 of 89.

| Red line | App or check | Cause | Change |
|---|---|---|---|
| 1. AC1a, b3, c pictures differ after cold start | check run on the dev server | Built site: identical, 36 of 36 | warning on a dev server |
| 2. MISC Android back | check out of date | Back is now keyboard, selected words, sheet, leave (B3, `touch-text-fixes.md`, ebdf0d40, 26 Dec) | asserts all four steps |
| 3. MISC1 timeout on `.gb` | follows from 2 | the editor was still open | none of its own |
| 4. MISC2 draft rewritten without an edit | check run on the dev server | Built site: not rewritten, 27 of 27 | warning on a dev server |
| 5. ONE timeout | check out of date | it pressed Back 3 times; 4 are needed after typing | 4 presses, also for the Creator card |

The header of `qa/drafts.mjs` already asks for a built site. With `npx vite` lines 1 and 4 stay red; lines 2, 3, 5 are fixed there too (MISC1 + ONE 34 of 34 on the dev server).

## Line 1 in detail (dev server only; traced on AC1a)
- **Reopened preview is a little softer**, not equal (less fine detail on AC1a, b3, c). Waiting 8 s does not change it. Position and crop equal.
- Not the decode size: each photo is opened at 1280 px both times.
- The live preview draws from ready-made smaller copies, and accepts any copy from the needed size up to about twice it (`covered()` in `src/engine/resize.ts`). So the copy used depends on what sizes were asked for earlier. For a 458 px spot: 640 px copy before leaving, 469 px after reopening. On the built site: 640 both times. Why the dev server asks in another order: not traced.
- From the code, a slow device could get the same small difference on the built app. Not seen, and left as it is.
- **The saved post is the same.** AC1a saved before and after reopening (on the dev server, where the preview differs): all 4 slide JPGs byte-identical. The swipe MP4 differs in bytes, but so do two saves in one session, by the same amount (PSNR about 47 dB either way, same 258 frames).

## Line 4 in detail
On the dev server only. From reading the code: `Editor.tsx` skips its first "editor state changed" report with a flag, and React's development double-run of effects gets past it, so the draft is written 500 ms after opening. The built app runs effects once.

## Not tested or not explained
- AC1b2's screenshot difference (max 244) did not appear in my runs, dev or built. Not explained.
- Saved files across a restart: only AC1a's post (Album pages). Not b3, c or a video-only post.
- Not run against the published site. No real phone, Safari or Android app.
