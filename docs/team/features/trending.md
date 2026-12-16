# Automatic trending (B-035)
Status: LIVE 2026-12-16 (merged 7df2f94; Worker verified 400/401; counting on in a0e019b). Chips appear after cold-start thresholds (~1–2 weeks) · Tier: T2 · Issues: owner 2026-12-16 (D-040, D-041) · Branch: feat/trending
Report to: session_01DKV8rijNRxuo9iTK1T4AXY (lead #7)   (use this id with send_message, not "@parent")

## Goal
Trending = automatic from real use: phones send anonymous {template id, UTC day} counts on a successful save; a daily job ranks templates;
Home shows a Trending chip. No manual picking. Owner: ON by default, NO off-switch (D-041). Nothing personal leaves the phone.

## Non-goals
Device ids, per-user history, location/language targeting (LATER), manual seeding, signed trending file (LATER), Supabase (LATER).

## Design (design session session_01DKV8ri4nT2dkMWrkDATu3R, lead accepted all 5 MUST)
1 Sender src/usage/: on save success (shareOrDownload 'shared'|'downloaded'; downloadAll 'saved') queue {t,d} in localStorage pq.usage.v1; once per
  template per day, cap 10/day, queue ≤50, drop >14 days. Flush after Home renders at cold start and on hidden, only if non-empty: POST {v:1,items≤20},
  fetch keepalive, Content-Type text/plain (no preflight). Remove on 2xx/4xx; keep on offline/5xx. No cookie/id/version/locale.
2 Backend: Cloudflare Worker + D1. Table counts(day,tid,n, PK(day,tid)), UPSERT n=n+1. POST /c validates (≤2 KB, ≤20 items, tid in worker/ids.json
  = visible registry ids, day within last 14 UTC days..tomorrow) else 400; rate limit binding 30 req/10 min keyed on IP (memory only); CORS
  https://localhost + https://docchi-app.github.io. GET /x?days=28 with Bearer TRENDING_READ_KEY. Logs/observability off in wrangler.toml.
  .github/workflows/worker.yml (manual dispatch): create D1 if missing (id looked up at run time, never committed), schema, deploy, set secret.
3 Aggregation: step in pages.yml (daily ~02:17 UTC + every push, continue-on-error): fetch /x → scripts/trending.mjs (pure) → dist/trending/v1.json
  {v:1,day,items:[{id,rank}]} ranks only. Score = Σ14d min(n,clip)·2^(−age/3), clip = max(50, 3×day median). Eligible: visible, ≥20 saves/7 d over
  ≥3 days; new templates (<7 d live) boosted ÷(days/7) up to ×3. Top 5, hysteresis top 8. Cold start (<200 saves/7 d or <3 eligible) → [].
  Worker down → carry live file forward. Never blocks deploy; scheduled/docs-only runs pack no OTA bundle. Block list + trending_off dispatch switch.
4 App: "🔥 Trending" chip on ≤5 visible Home cards; missing/broken/>7 d old file → nothing, no error; New wins over Trending. Web: same-origin
  ./trending/v1.json, network-first in sw.js. No NATIVE_API change (OTA reaches nativeApi 1). SHOULD: "Trending now" row; 'trend' notification
  kind in R2 plan() after R2 ships (max 1/week, shares new-design cap, never a draft-nudge day; copy "Everyone's posting {name} this week" /
  "Tap to try it with your photos.").
5 Privacy: About text en+hi (design session's exact strings, in the session message; builder copies them), privacy page (app content, not under
  docs), D-004 amended, AC9/OTA AC4 host set = Pages + counter host only (only src/usage POSTs). Play data-safety: App interactions, collected,
  not shared, required, Analytics, encrypted, not linked to identity.

## ACs
AC1 save success queues exactly one {t,d}/template/day; cancel/failure/draft none; payload only v,t,d. AC2 offline queue survives, caps, 14-day drop.
AC3 Worker 400s/429; D1 holds only (day,tid,n); no logs. AC4 trending.mjs node tests (decay, clip, min counts, hidden, boost, hysteresis, cold start).
AC5 pages.yml carry-forward, never blocks deploy, no OTA bundle on scheduled runs. AC6 Home ≤5 chips, bad file → nothing, works on nativeApi 1.
AC7 hosts = Pages + counter only; no request with empty queue. AC8 About/Settings en+hi + privacy page. Existing qa all green.

## Owner setup (once, ~15 min) — needed before deploy
1 Cloudflare free account. 2 Workers & Pages → pick a workers.dev subdomain. 3 API token: template "Edit Cloudflare Workers" + Account › D1 › Edit.
4 GitHub repo Settings › Secrets › Actions: CF_API_TOKEN, CF_ACCOUNT_ID, TRENDING_READ_KEY (40 random chars). 5 Actions › "worker" › Run workflow.

## Risks
Manipulation (clip/min counts/ranks only/block list); GitHub disables schedules after 60 d idle (also runs on push); free tier ~50k saves/day;
ad blockers undercount; Cloudflare sees IPs in transit (wording says "doesn't store"); EU web ePrivacy (owner accepted).

## Built (builder session_01DKV8rkHDNee5wAFG2wEakP @ 9a3f908; shots design/trending @ efc49b9)
AC1–4, 6–8 PASS (qa/trending.mjs 25/25, worker 9 tests + wrangler dev smoke, scripts/trending.test.mjs 14). AC5 code done, not run in CI
(pages.yml branch dispatch would deploy to production; worker.yml only dispatchable from main + needs secrets). Android CI green except a
save (34) flake. counter URL lives in src/usage/counter.json {"url":""}: empty = dormant; set it after worker.yml prints the workers.dev address.
Worker: CF rate-limit binding only allows 10/60 s → 30/60 s + in-isolate 30/10 min map; skips uncountable records instead of 400ing the batch.
Off switch lives in the live trending file (dispatch input trending_flag keep|off|on). Known weakness: new-template ×3 boost uses first day seen
in the 28-day window. "Trending now" row and the notification not built (SHOULD → later). SITE_BASE also feeds ota.ts PAGES_BASE.

## Review DA (session_01DKV8rkADSiAEeyRDvtggZp @ 9a3f908) → fix round 1 (trending builder)
Ran test:trending 24/24, tsc, qa/trending 25/25; privacy/dormant/SITE_BASE/sw.js/New-wins all OK.
MUST 1 off switch lost when a run can't read the live file → keep it in the repo · 2 pages.yml cancel-in-progress + schedule can cancel a push run
and skip its OTA bundle → cancel only push runs · 3 Worker lets one POST count 16 backdated days → count on server UTC day, once per tid/request.
SHOULD: worker redeploy on push (new ids rejected otherwise); first-seen date from git for the boost; D1 id leaked in log + pin wrangler;
privacy link must open the system browser. LATER: About text overclaims while dormant (harmless); dormant QA check (asked anyway).
Fix round 1 @ 962ccdd: all MUST + SHOULD done (off switch in repo, cancel only push runs, server-day counting, worker redeploy on push,
first-seen.json boost, D1 id hidden + wrangler 4.174.0 pinned, DORMANT qa). Tests 25/25 node, DORMANT 3/3. Privacy link not emulator-verified.
