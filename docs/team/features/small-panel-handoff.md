# The sheet picked up its hidden measuring copy (branch `fix/small-panel`)

**Cause (proven with logs in the dev build).** `Editor.tsx`: on mount the measuring layout effect queued `setMeasure(false)`, then the passive effect
`useEffect(() => setMeasure(true), fitDeps)` ran before React rendered again. Every later render saw `measure = true`, as before, so the layout effect never
re-ran and `.a-ghost` stayed; `fonts.ready` and width changes then did nothing. Closing and opening the sheet happened to clear it.
The copy sits before the real `.a-scroll`, so three lookups took it.

**Fix.** That effect is now a layout effect (it sits ahead of the measuring one, so the order is ask, then measure), and the three lookups use
`:scope > .a-scroll`. No design, text or size change.

**Check.** `qa/small-editor.mjs panel` (360 and 412): old code 22/36, new code 36/36. It covers: no copy left; (a) a tool starts at its first row,
(b) a pull on the body moves and closes the sheet, (c) the "more below" fade, each on a single post and a carousel; the half height is measured again
after a width change.

**Numbers.** `qa/editor-v2.mjs`: 8 fails before (lead's count, not re-run here), 238 ok and 0 fail after. `qa/small-editor.mjs`, all parts: 71/71 at 360 and at 412.
`tsc` and `npm run build` pass.

**Half height, px, before = after (no change anywhere).** `--a-fit` / sheet height; where fit is over the cap the sheet is the cap.

| design | 360x640 | 390x844 | 412x915 |
|---|---|---|---|
| Photo dump story | 188 / 188 | 214 / 214 | 214 / 214 |
| Closer, Scrapbook page (carousels: no copy, the cap) | 214 | 253 | 270 |
| Profile puzzle (both sides) | 188 / 188 | 214 / 214 | 214 / 214 |
| Photo booth strip, Trip ticket, You & me, Solo cover, Birthday wish, Then / now | 143 / 143 | 173 / 173 | 173 / 173 |
| Creator: Product drop story, Day in my life, Then / now | 143 / 143 | 173 / 173 | 173 / 173 |
| Photo dump reel, Flash-cut Reel, Creator Announcement | 357 / 214 | 379 / 253 | 379 / 270 |
| Birthday, Festive card (both sides): no fit set | 214 | 253 | 270 |

Also the same: Photo dump story and Announcement with font files held back 3 s (360), and Photo dump story in Hindi (192 / 192, 360).

**Not checked.** A real phone; the built site with these checks (they ran on the dev server, which runs effects twice; the build itself succeeds);
desktop; `first-photo`, `first-save`, `swp-again`, touch-mix; heights after photos are added.

# One half height per post (branch `fix/panel-height`)

**Cause.** The header was not it (58 / 60 px in every state). The measuring copy's Look **filter row** is empty when a new post is measured
(thumbnails are made later) and 88 px (136 with sub tabs) on a later measure, e.g. a cold start. Also tool-dependent: the Type tool's extra
padding reached the copy.

**Fix (no change to the visible panel).** The copy's filter row is always without thumbnails; the Type padding selector skips the copy; the header
counts as padding + a button, not its title; Creator Items (flag off in production): the picked photo's row, passing rows and the filled
thumbnail's 2 px do not count.

**Half height px at 360 / 390 / 412.** New post: live = `f30bdfeb` = now. After a cold start: live = now; `f30bdfeb` larger.

| design | new (all three) | `f30bdfeb` cold start |
|---|---|---|
| Photo dump story, Profile puzzle | 188 / 214 / 214 | 195 / 221 / 221 |
| Photo booth strip, Product drop story | 143 / 173 / 173 | 147 / 177 / 177 |
| Festive card (no fit, the cap) | 214 / 253 / 270 | same |
| Creator "Offer", Items / Look | 262, 175 / 288, 201 / 288, 201 | same; Items 320 at 360 when measured again with a photo |

**Known, as on live.** The Look filter row is a few px taller than the half, so it scrolls slightly. Creator posts with several items: the Items
count and remove rows are measured as they are at that moment (adding an item does not re-measure until Items is measured again).

**Check.** `qa/small-editor.mjs height` (W=360|390|412, built or dev): 44/44 at 360 and 390; `f30bdfeb` 30/44 at 360.
