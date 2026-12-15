# Templates v2: fewer, better, honest (program plan)
Status: step 0 running (Plan DA done) · Tier: T2 program · Report to: session_01DKV8rg8Y8HYnRCZycSHkqx

## Why (owner, 2026-12-15)
"We need to focus and design better templates for personal and influencer accounts. The design needs to be better and better organized. The text on a template should say what it's meant for. Ex: one template says '12 months of…' but has only 3 slides and no option to add slides. It's confusing. We need an engine that does trend research, understands what Gen Z / people are using, and only then designs. The goal is not 100s of templates but the best of them."

## Today
44 template files, ~80 variants with many near-duplicates (Bento 4/5/6, Mosaic 5/7, 3/4/5 prints, 2/3 bands…). 9 overlapping categories (src/ui/Home.tsx CATS), and almost everything is tagged "trending". Names and copy were written by builders, not taken from real usage.

## Owner decisions (2026-12-15)
1. Aim for ~20 templates and hide the rest (hide, don't delete).
2. Home is split into Personal and Creator.
3. Audience: Indian Gen Z and creators; example copy in English + Hinglish; Hindi stays as the UI language option.
4. The owner OKs static mockups for each wave before anything is built.

## Proposed steps
1. Audit every template: copy honesty (does the name/text match the slide count and content?), duplication, design quality, "would anyone post this". Verdict per template: keep / fix / retire.
2. Trend engine: a repeatable research session writes docs/team/research/trends-YYYY-MM.md with a source link for every claim. It covers formats, aesthetics, type/colour, copy tone (incl. Hinglish) and an occasions calendar, and gives each trend a reach × fit score. Re-run monthly. Limit: no direct IG/TikTok scraping; it uses public reports, template galleries and articles, plus examples from the owner.
3. Design bar v2 (update docs/team/templates/spec.md): purpose (who/when), an honest name, realistic example copy, add/remove slides wherever the concept is a sequence, safe zones, Hindi.
4. Organization: Personal (Photo dump, Birthday, Trip, Friends, Recap, Couple) and Creator (Product drop, Tips carousel, Before/After, Behind the scenes, Announcement, Profile grid).
5. Waves of ~8: mockups → owner OK → builder → Review DA.

## Plan DA result (session_01DKV8ri3ekQkypRaGRGwhCP, D-028)
Sequence:
0. Slice, visible in ~1 day: audit 1A (mechanical: name/copy vs real slots/pages, duplicate clusters, the 32/44 tagged "trending") → hide duplicates (`hidden` flag, files kept) down to ~25; fix names/copy to real counts; drop the "trending" chip. Owner OKs screenshots. In parallel: trend brief v1 + owner swipe file.
1. Audit 1B (keep/fix/retire, each citing a brief row) → design bar v2 in templates/spec.md + Home spec (Personal | Creator segmented control, default Personal and remembered; ≤3 chips per side or none; shared formats appear in both; carousel/grid become badges).
2. Variable slide count: its own T2 spec (slide model cover / repeatable body / end, +/− in the Editor, samples, export). Size M–L. Applies to dump, recap, tips, product and BTS carousels; not to stories or puzzles. Until then, copy names the real count.
3. Wave 1 (6–8, the Home split ships with it): an Opus design session writes REAL draw code in the qa harness; the owner approves PNGs of those renders; the builder ports and hardens; Review DA checks the design bar with before/after shots; the tester panel votes.
4. Waves 2–3; brief refreshed quarterly, occasions calendar monthly.
Design bar per template: one focal point; ≤2 typefaces; ≥3-step type scale; 8-pt grid; slide 1 works alone as the cover; the last slide has a job; works with 3 bad photos; contrast; safe zones; Hindi; default copy fits without shrinking below the minimum.
Copy rules: the name says what it is and the count; example copy reads like a real caption; Hinglish in Latin script; no claims the layout can't hold.
Trend brief AC: link + date ≤12 months for every claim; ≥40% India sources; reach × fit × freshness scores; evergreen/fad and India Y/N labels; a rejected/US-only list; ≥30-line Hinglish copy bank; 6-month occasions calendar; a format→template table for the top 10–12; ≤1-page summary; no handles or images of real people (public KB).
Audit AC: 100% of templates and variants; columns id, format, slots/pages, name, copy, mismatch, duplicate cluster, design-bar score, brief row, verdict + reason, Personal/Creator; ≤~20 keepers covering the 12 intents; a contact sheet; every retire names its replacement or "none".
Later SHOULD: a primitive kit (cover title, numbered tip, caption, date stamp, sticker); text wrap/line limits instead of shrink-only.

## Open (asked of the Plan DA)
Order of the steps, what is missing, risks, cost, how "trend research" can be trustworthy, and whether the engine needs features (variable slide count, Hinglish fonts, …) before wave 1.

## Wave 0 built (merged aa7e191, 2026-12-15)
feat/wave0 @ fcdcc09: w0-wrapped (5), w0-dump (4), w0-tips (5) lead Home; 2-slide dump + product carousel kept. Text tab "Example words" English | Hinglish | My words (typed words kept); per-slide field groups; Tips @handle empty → hidden. Hardening: any accent readable (hero ≥4.5), Dump endLight watermark, CD hub face bias, exact rotated/circle taps, off-screen slide culling, cached shadow sprites (kit.softShadow). QA: qa/wave0*.mjs (see qa.md). Review DA session_01DKV8riBWGjAt7EACoXT1tL: no MUST; SHOULD docs-out / keep typed words / hero contrast fixed. Perf: dump swipe p50 50 ms (4× CPU headless) = shoreline; later B-021, B-025. Not tested: phone swipe feel, native save order on device.
