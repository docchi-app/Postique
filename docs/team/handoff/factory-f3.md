# F3 hand-off (Customer love + Before/after) · branch feat/factory-f3 (from feat/creator-r1-fix3 @ bd88484)

Done
- `cr-love` + `cr-ba` are in `JobId` / `JOB_IDS` (contract.ts, one line each; `NewJobId` / `DOC_JOB_IDS` follow). Record<JobId,…> fallout fixed minimally: strings-a (jobs, todayTitles en+hi), share/caption (lead lines en+hi), CreatorFeed (`isToday`: Today never suggests these two; the cards do show in the feed).
- JobDocs `jobs/love.json`, `jobs/ba.json` (+ `day1` on JobDoc: true starter words; `draft.ts` seeds them, no number, price, date or name). Docs: `love-feed45` (`cr-love`), `love-status916`, `ba-feed45` (`cr-ba`), `ba-reel916`.
- Customer love (owner D-093/94): auto-crop top 12% / bottom 8% always on; ONE post-wide "Hide name line" switch (Items panel, `show.hideName`, mosaic over the first bubble row); NO drag blur. New `engine/doc/chatLayouts.ts`: 1/frame card · card+words · full height; 2/frame overlapped · side by side · stacked (items layer `chat: true`, draw.ts 6 lines). Frames = card style (print, stack, deckle, scallop, ticket, tag, stamp). `chatCard` plugin (F2) is NOT used: frames do the card, so the frame pick works. Tail "Your turn?" + WhatsApp button only when the kit has a number.
- Before/after: pair layouts from F2 + BEFORE/AFTER pills on each half (shared fields `before`/`after`, Day-1 "Before"/"After", Hindi पहले/बाद में; the After pill is the one loud mark). reel916 max 2 pairs (one page), area narrowed to x 72..872 (Reels right strip). `changes` declared (sweep `own` at 1.6 s, end at 7.4 s); NO sweep move yet (F5).
- Draft: `withItems` counts pairs (photos ÷ slots per item). compile.ts/draw.ts carry `line`/`who` per item.
- Items panel (`panels/items.tsx`, `model.ts`, `strings-b3.ts`): a pair item = two thumbs labelled Before / After, each opens its own picker; reorder swaps both photos; Hide name line switch for chat docs.
- Fixtures (nothing binary committed): `qa/fixtures/photos.ts` draws at test time: fake chat screenshots (en / hinglish / hi, pure RED top 12%, pure BLUE bottom 8%, a dark name-line bar) and generated before/after pairs (ONE scene, dull + cluttered vs clean + bright). creator-docs-run uses them for the new docs.
- **Real before/after swap slot:** put `pair<N>-before.jpg` + `pair<N>-after.jpg` (N = 1, 2, …) in `qa/fixtures/ba/` (empty today). `realPairUrls(n)` in `qa/fixtures/photos.ts` reads them; wiring `baPhoto` to load them (async) is a ~10-line change when the files exist. Not wired yet because no real photos could be fetched.
- `qa/factory-f3.{mjs,html,ts}` (new): AC-N3 Day-1 truth, N5 motion None = still + t0 not empty, N6 privacy (468 draws per love doc: 3 layouts × frames × per-frame × hide on/off × 3 kits; red/blue ΔE ≤ 10 count = 0; self-tests that the fixture has the bands and the counter sees pure red), N7 pair halves + divider 4 px Paper at x 538..542 (pixel-checked at 1080).

Gates (build A = worktree of bd88484, B = this branch)
- `CREATOR=1 same.mjs`: 9 templates, 1170 draws, 0 different, 0 missing in B.
- plain same.mjs: carousels/grids/puzzles 229 identical, 0 different; stories 126 identical.
- doc-validate 53/53 (new docs validate via the existing rules). `qa/r1f2-codec.mjs` all ok.
- creator-check: 2400/2400 job combos + docs 990/990 (cr-love 68+68, cr-ba 68+66). Runtime 56 s + 61 s; the script's 60 s limit is now 120 s (AC-N1 allowed it).
- tsc -b clean, vite build ok. Rendered each new doc (K1) once and looked: card tilt, overlapped pair, tail slide, diptych with pills, reel stack. Shots stay local.

contract-ids.json (lead)
- I added ONLY the 6 new entries (jobs `cr-love`, `cr-ba`; templates `cr-love`, `cr-love-status916`, `cr-ba`, `cr-ba-reel916` with their field keys) in their own commit "contract-ids: pin cr-love + cr-ba", so tsc passes (PINNED_JOBS). Replace/drop it as you like. NOTE: `node qa/r1f2-codec.mjs --write` also rewrites the OLD pins (adds `b1.price` to the Offer entries): I did not take that.
- The jobs object order must be newin, offer, restock, love, ba, prices (live order = JobDocs first, then Price list).

Not done / for the lead
- N10 (Editor sheet UI polish at 360×640 / 390×844, keyboard): the pair row and the switch are written but NOT screenshotted in the editor. Needs a pass.
- Layout row for these two jobs: `look.tsx` only shows photo layouts (`layoutsFor`, I-4). `hasLayouts` is false for `chat`/`pair` docs, so the Layout row is hidden and the defaults draw (card; overlapped; diptych; splits). Picks stored in `draft.layout[n]` already work in the engine (qa draws them all). Needs the I-4 one-liner in look.tsx to offer `chatLayoutsFor(n)` / `pairLayoutsFor(n)`.
- Motion: no `drop` / `sweep` / `pop` poses (F5); both jobs only get the generic soft rise. creator-check says "motion frames moved 0" for these docs because of it.
- AC-F3 grep: 'cr-love'/'cr-ba' also appear in strings-a, share/caption, CreatorFeed (Record<JobId> tables), not only contract.ts.
- AC-N2 Love: the 2 layouts per count exist but are hidden until I-4. AC-N9 (evidence pack on design/factory-next4) is F6.
- Customer love `who` / `line` are optional and empty by default (nothing invented); `count` ("12 orders this week") is never prefilled.
- The Hindi greetings/labels (पहले/बाद में, "अब आपकी बारी?", "आपके प्यारे शब्द") need the Design DA's eye.
