# Sample photo swaps (B-003)
Status: live (merged 255b678, 2026-12-14) · Tier: T1 · Branch: fix/sample-swaps
Report to: session_01DKV8riwaQ8F1ftsY3r66w8   (send_message with this id, not "@parent")

## Goal
Replace weak sample photos so each one makes its templates' default text true, shows no identifiable face or brand, and is credited to an individual photographer. Spread the friends photos.
## Non-goals
No code changes to the engine/templates beyond `samples:` arrays. No spreading of goa-beach-wide / sunset-silhouette / kulhad-chai (LATER, B-007). No new samples.py checks (LATER, B-008).

## Context to read
docs/team/START.md (standing rules), docs/team/features/sample-photos.md, scripts/samples.md (rules + steps), scripts/samples.json, `samples:` arrays in src/templates/*.ts (slot order; SampleId is generated, so tsc catches bad ids).

## Swaps
| id | Problem | Replacement (no identifiable face, no brand mark) | Used by (check text) |
|---|---|---|---|
| friends-dhaba (keep id) | US café | Indian dhaba/roadside eatery with 2+ people's hands/backs over chai or parathas: must read as friends | booth, monthrecap, gridrun, scrapbook ("we laughed so much"), dumpgrid |
| maggi-hills (keep id) | momos | instant noodles in steel/enamel bowl or paper cup, hills or roadside stall visible; NO wrapper, logo, wordmark, Nestlé red | journal ("maggi tastes better here"), bento ("little things") |
| dupatta-turned (keep id) | face half visible | full back view; no profile, cheek, ear+jaw line in ANY template crop (check rendered crop with `focus`) | cover ("Riya, unbothered."), cutouts |
| hands-linked (keep id) | brand photographer account | two linked hands from an individual photographer | booth, bestie ("you & me / since 2016"), scatter ("best days, always") |
| bottle-outdoor (keep id) | brand account (Bluewater Sweden) | unbranded bottle outdoors, individual photographer | catalogue, drop |
| biryani (keep id) | shows kofta curry + naan | a real biryani (handi/plate) | monthrecap |
| vintage-then (keep id) | green underpass with a stranger | grainy/faded group-from-behind or old-print look, reads as "years ago, same people" | split, sidebyside (pairs with friends photo) |
| NEW friends-beach-backs | spread | group of ~4 from behind near a beach | candidates: ticket ("GOA, RIYA + 3"), shoreline, flashcut ("OUR BEST SUMMER") |
| NEW friends-roadtrip | spread | friends in/around a car on a road trip, backs/hands | candidates: classic ("THE WEEKEND"), nowplaying ("Riya & the gang"), booth ("us, again") |
| NEW friends-rooftop | spread | rooftop/terrace night group, backs/silhouettes, fairy lights ok | candidates: dump ("the gang ♡"), split, sidebyside ("same people. new chapter") |
friends-sunset-backs stays in ≤3 of its current 9 templates where it fits best (e.g. shoreline coast).
Before downloading anything, fill the meaning table (AC4) and send it to the lead in your first check-in.

## Acceptance criteria
AC1 `python3 scripts/samples.py` exits 0 with no over-budget warnings; `npm run build` (tsc) passes.
AC2 Each new/replaced entry: page is unsplash.com/photos/… (not plus.), report quotes "Free to use under the Unsplash License", no Plus badge, photographer is an individual. CREDITS.md has 0 hits for Womanizer / Bluewater handles.
AC3 Each friends photo (friends-sunset-backs, friends-dhaba, 3 new) is in ≤3 templates; paste the grep count.
AC4 Meaning table for every touched template: slot → default text → photo id → one-line reason.
AC5 Before/after contact sheet per touched template at 390×844 (artifact or qa-shots/ on branch only): 0 identifiable faces; no brand marks/wordmarks at 2× zoom.
AC6 After build, dist/sw.js THUMBS has no hash missing from public/samples/thumb; no orphan files in public/samples; old files deleted in git.
AC7 Home thumbs ≤600 KB total; every touched template ≤300 KB of full images (paste numbers).
AC8 Export check per touched template: 0 user photos → "Add your photos first"; 1 user photo → no sample pixels (qa/exports.mjs or equivalent).
AC9 Text readable in every text colour over new photos, en and hi modes; Sample chip still shows.
AC10 Each `alt` accurate with no names; `fallback` category correct (friends/food/cafe/product...).
Also: `node qa/safezones.mjs` still passes (photos change luma, text placement must not).

## Files owned
scripts/samples.json, public/samples/**, src/engine/samples.data.ts, src/engine/credits.data.ts (generated), `samples:` arrays in src/templates/*.ts, public/samples/CREDITS.md.

## Defaults for open questions
- No good Unsplash match after a real search → try Pexels (licence per samples.md); still none → keep the old photo, flag it.
- Indian setting preferred for dhaba/maggi/biryani; other photos may be from any country (owner OK).
- If a ≤3 spread forces a poor meaning fit, prefer meaning and report the exception.

## Check-ins
Lead pings every ~15 min: reply in ≤3 lines (done / doing / blocked). Message the lead unasked when done, blocked or waiting.
Do not edit docs/team/INDEX.md, NOW.md or decisions.md. Do not merge to main. Push only fix/sample-swaps.

## DA outcome
MUST taken: ≤3 rule scoped to friends set; per-template meaning table; full back view checked on rendered crops; licence + individual-photographer check; brand-free noodles. SHOULD taken: biryani, bottle-outdoor, vintage-then replaced; keep ids; sw/orphan check; budget; alt/fallback; hi readability.
Moved to backlog: B-007 spread goa/sunset/kulhad; B-008 samples.py usage/dup checks; B-009 store licence-check fields in samples.json.
## Built
Replaced in place (same ids): friends-dhaba (hands passing chai glass, Mumbai), maggi-hills (masala noodles on yellow enamel plate, no hills: no brand-free hills photo exists),
dupatta-turned (full back view), hands-linked (B&W two-adult fist bump), bottle-outdoor (unbranded flask), biryani (clay handi), vintage-then (two women wading, film grain).
New: friends-beach-backs (4 women from behind), friends-roadtrip (silhouettes by hatchback), friends-citylights (hilltop dusk group; dump only), friends-two-now (two women from behind at surf; split + sidebyside).
Friends spread ≤3 each. 9 `samples:` arrays changed. Home thumbs 594 KB; max template full fetch 298/300 KB (planTiers via qa/harness tiers()).
QA: harness uses sampleImg; shots.mjs --samples/--all; safezones fixed (was broken on main). Untouched photos restored from main because samples.py re-hashes everything (B-016).
Sheets (before/after, 390x844 en+hi, export proof): https://claude.ai/artifact/6gBwK9kJN73LRskAcn8nZq
Not tested: real devices; offline fallback for new ids only by code reading.
## Review DA findings + resolution
Round 1 DO NOT MERGE: hands-linked had rakhis + 3 wrists (siblings); split/sidebyside then (2 women) vs now (5 men); beach profiles + shirt text; AC7 raw sums; sheets not 390x844/hi. All fixed in round 1 → MERGE OK.
Nits left: bestie fist looks male under riya/anu; citylights dark in dump polaroid; faint car decal; maggi lacks hills; dhaba reads as "handing chai" more than friends (no free 2+ friends chai photo exists).
