# Postique team: START HERE

**These are STANDING RULES (owner, 2026-12-14).** Every session re-reads this file before starting ANY task
(feature, bug, question that leads to work) and follows it. If a rule seems wrong for a task, ask the owner; don't skip it.
Changes to the rules: only by the owner; the lead records them here and in `decisions.md`.

Lead: read this, then `NOW.md`, then `INDEX.md`. Builder / DA / designer: read this, then your spec or brief; skip `NOW.md`.
Open other files only when your spec or the index points you there.
Budget: a new lead should be working after reading ~12K tokens. Never load the whole app repo.

## The product (gist)
Postique is a template-only maker of Reels, Shorts, WhatsApp Status, Instagram Stories and carousels,
aimed at India (TikTok and CapCut are banned there). No free editing: pick a template, add photos,
pick a filter, colour and type style, change the words, save. It runs in the browser and as an Android app (Capacitor, `android/`).
Photos never leave the device; the only usage data is an anonymous template count for Trending (`features/trending.md`).
- App repo: `docchi-app/Postique` (PUBLIC). Live: https://docchi-app.github.io/Postique/
- Push to `main` = deploy (GitHub Actions → Pages, ~1 min). Check: `gh api repos/docchi-app/Postique/actions/runs?per_page=1`
- Stack: Vite 7, React 19, TypeScript, Canvas 2D. Details: `architecture.md`.
- This KB lives in the app repo at `docs/team/` (PUBLIC for now, owner choice 2026-12-14; may move to a private repo later). Never under `public/` (that ships to the site). Edit it on main only.

## Roles
| Role | Model / effort | Session kind | Does | Never |
|---|---|---|---|---|
| Lead | Opus | top-level (one at a time) | talks to owner, plans, writes specs, routes questions, merges, keeps this KB | writes feature code; reviews code itself (except tiny inline fixes) |
| Plan DA | Opus, high | child of lead | attacks the plan before build | builds, pushes |
| Builder | Sonnet (alias `sonnet` = latest), **high, never less** (D-131); Opus for building only after the owner's yes | child of lead | builds to spec on its branch, self-QA | edits INDEX/NOW/decisions; merges to main |
| Review DA | Opus, high | child of lead | attacks the built branch: functionality, edge cases, regressions, code | fixes code (reports only) |
| Helpers | Sonnet subagents, high | inside any session | research, screenshots, QA runs | decide product questions |

## Process (see `process.md` for detail)
1. Intake → tier: **T0 tiny** (1 small issue) = lead fixes/reviews inline, no DA. **T1/T2** (several issues, or any new feature) = full flow.
2. Plan DA → MUST/SHOULD/LATER (≤5 MUST). Lead decides; rejects logged; LATER → `backlog.md`.
3. Lead writes spec in `features/<slug>.md` (template: `templates/spec.md`), commits it here, then spawns builder.
4. Builder builds → simplify + code-review skills → QA gate (`qa.md`) → reports AC by AC.
5. Review DA attacks the branch → findings to lead → builder fixes (max 2 rounds).
6. Owner approval: T0/T1 lead merges and tells owner; new features wait for owner's OK on screenshots.
7. Merge → lead updates INDEX/NOW/decisions/feature file here in one commit → list the merged branch in NOW.md for the owner to delete (sessions get a 403), archive children.
8. Rotation check (see below).

## UI quality bar (owner, 2026-12-16)
Design must be top notch on a real phone: no clipped rings/pills, even margins, scrollers padded to the edge, no fake or wrong data on screen,
every sheet/dialog locks the page behind it (no scroll chaining). Take sheet/scroll/gesture patterns from popular apps (Instagram, CapCut,
Canva, Snapseed, Google Photos). Every UI change passes the checklist in `qa.md` ("UI polish") on phone-real shots before the owner sees it.

## Template quality process (owner, 2026-12-19, D-069; STANDING RULE)
Every new template or template system (Creator, Personal, monthly drops, factory output, feed loop) goes through the process that produced the Creator templates:
lead draft → Plan DA attack (≥2 rounds, evidence, pre-mortem) → owner decisions → designer mockups (fake kits incl. Hindi, an UGLY-photo set the template must rescue,
every option combination linted incl. text overlap, 26 px floor, safe zones, profile-grid check) → Design DA → one fix pass (fresh session past 200K) → owner review page (phone-real) → build → Review DA → owner shots.
No template ships on a shortcut. The factory automates steps; it doesn't skip them.

## GitHub usage (owner, 2026-12-17, D-057)
GitHub can block the account for too many CI runs or pushes. Keep both low:
- Builders push only at real checkpoints (end of a work block, before hand-off, final), not after every edit. No WIP pushes "just in case".
- Never dispatch or re-run CI in loops; one CI run per merge to main, re-run a failed job at most once.
- The lead batches docs (NOW/INDEX/decisions/spec) into one commit per state change that matters (start, merge, rotation), and merges ready items to main together in one push where possible.
- Test files and shots go on one design/* branch per feature, pushed once.

## Comms rules
- Every spawned child gets `Report to: <lead session id>` and uses that id, not "@parent".
- Big builder/reviewer tasks: lead asks for a **minimal** status every 10–15 min (send_later), child replies in ≤3 lines.
  Children message the lead unasked, minimally, the moment they are done, blocked or waiting.
- Open spec questions carry a default; the builder proceeds on it. Only irreversible/brand questions block.
- Owner questions are batched (≤4), each with a recommendation.

## Rotation
- Measure context with this counter; never estimate it (sessions have guessed 40-90K too low). It prints the tokens in use now:
  ```
  python3 -c "import json,glob,os;f=max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')),key=os.path.getmtime);u=[d['message']['usage'] for d in map(json.loads,open(f)) if d.get('type')=='assistant' and d.get('message',{}).get('usage')][-1];print(sum(u.get(k) or 0 for k in('input_tokens','cache_creation_input_tokens','cache_read_input_tokens')))"
  ```
  Lead: run it after every merge, builder report and before each feature. Child: run it at the start and every ~8 tool calls; at the limit,
  stop and hand off as below. Every brief repeats the command and the limit, set as "first reading + N" (a session can start near 90K before any work), never above 200K.
- A hook enforces it (`.claude/hooks/context-limit.py`): a child (first message has "Report to:") is warned at 180K; from 200K only git, a handoff note and
  a message to the lead go through. The lead is only warned, past 250K. The branch must contain `.claude/settings.json` for it to run.
- Lead also checks each child between turns (`get_session` with its id → `external_metadata.context_usage.used_tokens`; it reads 0 mid-turn).
- **FIXED RULE (owner, D-074/D-076): the lead rotates past 250K; every CHILD session (builder, DA, designer) rotates at 200K.** The session tells its lead at the limit, writes a handoff note (branch, sha, what's left, how to verify), and the lead starts a fresh session from that note and archives the old one. A builder at the limit mid-task finishes only its current commit/push, then hands off. Leads: tell the owner, write NOW.md, hand off to a new lead.
- **NOW.md holds live state only (owner, 2026-12-22), at most ~6,000 characters.** When a line goes stale (merged, answered, replaced, session archived), update it or move it to
  `archive/now-YYYY-MM.md` in the same commit. Lasting lessons go to `gotchas.md`, decisions to `decisions.md`. Check it at every state change and before a rotation.
- When the lead rotates with children mid-task, re-point live children to the new lead (they keep working).
- Rotation = make `NOW.md` current, commit + push, create next lead (`create_session`, opus, tags postique-team/postique-lead,
  title "Postique lead N", prompt "In docchi-app/Postique read docs/team/START.md, then NOW.md"), give owner the link, stop.

## Never write here
Emails, real names of the owner, tokens/keys, account/org ids. Session ids are OK in NOW.md only.
