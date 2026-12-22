# Prompt audit: CLAUDE.md and docs/team/START.md (2026-12-22, report only, nothing applied)

**Scope and assumptions.** Official guidance used: the bundled `claude-api` skill's `prompt-audit` guide, read in full. Project root: this repo. Scope: the two files
named in the request; other files were searched only to check claims. Target: the model running the audit (name left out, as the brief asks); no app prompt code in scope.
**Limits.** Git history not used as evidence: the guide needs git 2.45+, this machine has 2.43, and local history starts at 2026-12-20. Order of rules comes from the dates in
`decisions.md`. Departures from the guide: a few ordinary git commands ran before it was read, and Python ran for the brief's token counter and to build the diffs.
.env files, credential files, private keys, and a coding agent's settings and MCP files are outside this audit, so a prompt or model ID kept in one may not have been checked.

**Summary.** The biggest problem is rotation: children have a limit but no way to measure it. Next: START.md sends every reader to the lead's 35K-character NOW.md, and two facts
are out of date. Counts: Group 1 (dated text) 1, Group 2 (stale or conflicting) 7, Group 3 and 4 not applicable. Most of both files is owner context and should stay.
This audit did not run your code or prompts, so it has not measured what any change does on your project. Test each change before you rely on it.

## 1. Findings, most useful first
**F1. Rotation has no measurement for children** · START.md:64-66 · unenforceable · Group 1d "Unenforced instructions" · high · rewrite
"every CHILD session (builder, DA, designer) rotates at 200K"; the only check given is "Lead checks its size (`get_session` ...)" and "count features instead".
Why: NOW.md:212 records children guessing 40-90K too low, one reaching 331K, and `context_usage` reading 0 mid-turn. The fallback is another guess.
New text: the counter command, when to run it, stop at the limit, lead checks children between turns. The limits and the owner's FIXED RULE line are unchanged.
Benefit: replaces the guess with a number. **Wording cannot force a stop.** That needs a hook that reads the transcript after tool calls, warns near the limit and
blocks new work past it (still allowing commit, push and the hand-off message). Until then the lead's outside check is the backstop. No settings file was seen in `.claude/`.

**F2. Conflicting read order** · START.md:7 vs CLAUDE.md:5 · contradictory · Group 2 · high (conflict), assumption (direction) · rewrite
"Read this, then `NOW.md`, then `INDEX.md`." CLAUDE.md gives NOW.md to the lead only: "Lead: also read `docs/team/NOW.md`".
New text: lead reads all three; builder, DA and designer read START.md, then their brief. Benefit: a child that followed START.md no longer loads NOW.md (35,260 characters).

**F3. CLAUDE.md never states the child limit** · CLAUDE.md:6-8 · unclear · Group 1d, same pattern as F1 · medium · add
"Tell the owner at ≥250K context." is the only number in the auto-loaded file. New text: "Hand off at 200K context, measured with the counter in START.md "Rotation", never guessed."
Benefit: the limit is in context from the first turn, even if START.md is skimmed.

**F4. Product description is out of date** · START.md:13 · outdated · Group 2 "Volatile specifics" · high · rewrite
"Everything runs in the browser; nothing is uploaded." The repo has `android/`, and `src/usage/queue.ts` posts anonymous template counts (`features/trending.md`; NOW.md says
Trending is off until launch). D-004 (photos stay on the device) still holds. New text says exactly that. Benefit: no false privacy claim gets copied into app text.

**F5. "Delete branch" cannot be done** · START.md:35 · contradictory · Group 2 · high · rewrite
"→ delete branch, archive children." process.md "Merge": deletion is refused from cloud sessions (403), so list the branch in NOW.md for the owner. New text matches it.

**F6. Leftover 250K for a child** · START.md:46 · contradictory · Group 2 · high · flag (a limit, so the owner decides: Q2)
"one fix pass (fresh session past 250K)". The fix pass is child work, and D-076 (2026-12-20) set 200K for children after D-069 (2026-12-19) wrote this line.

**F7. The reading budget is not met** · START.md:8 · outdated · Group 2 "Limits that may not be real" · medium · flag
"a new lead should be working after reading ~12K tokens". START + NOW + INDEX are 48,221 characters, roughly 12-16K tokens (estimate), and NOW.md alone is 73% of that.
The fix is trimming NOW.md, which keeps old handovers although its title says "rewrite on every state change". It is out of scope here (Q3).

**F8. Fixed status pings** · START.md:58 · possibly unneeded · Group 1f · low · flag
"minimal status every 10–15 min": children already report when done, blocked or waiting, and each ping costs a turn. It is also when a lead can check a child's size, so keep it for now.

Checked and left alone: "Lead never writes feature code", the DA gates, UI bar, template process, D-057 push limits and privacy rules (owner controls); rules that appear in both files and
agree; Vite 7 and React 19 (match `package.json`); the named paths `qa.md`, `templates/spec.md`, `architecture.md` (exist).

## 2. Proposed diffs (not applied)
F1's lines are adjacent, so they form one hunk.
```diff
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -7,3 +7,3 @@
 - Builder / DA: your spec or brief names your lead ("Report to: <id>"); message that id, not "@parent". Reply to status pings in ≤3 lines;
-  message the lead unasked when done, blocked or waiting. Builders never edit docs/team INDEX/NOW/decisions and never merge to main.
+  message the lead unasked when done, blocked or waiting. Hand off at 200K context, measured with the counter in START.md "Rotation", never guessed. Builders never edit docs/team INDEX/NOW/decisions and never merge to main.
 - Push to main deploys to production. Never put docs or plans under `public/`. Never write emails, names, keys or tokens anywhere.
```
~~~diff
--- a/docs/team/START.md
+++ b/docs/team/START.md
@@ -6,3 +6,4 @@
 
-Read this, then `NOW.md`, then `INDEX.md`. Open other files only when the index points you there.
+Lead: read this, then `NOW.md`, then `INDEX.md`. Builder / DA / designer: read this, then your spec or brief; skip `NOW.md`.
+Open other files only when your spec or the index points you there.
 Budget: a new lead should be working after reading ~12K tokens. Never load the whole app repo.
@@ -12,3 +13,4 @@
 aimed at India (TikTok and CapCut are banned there). No free editing: pick a template, add photos,
-pick a filter, colour and type style, change the words, save. Everything runs in the browser; nothing is uploaded.
+pick a filter, colour and type style, change the words, save. It runs in the browser and as an Android app (Capacitor, `android/`).
+Photos never leave the device; the only usage data is an anonymous template count for Trending (`features/trending.md`).
 - App repo: `docchi-app/Postique` (PUBLIC). Live: https://docchi-app.github.io/Postique/
@@ -34,3 +36,3 @@
 6. Owner approval: T0/T1 lead merges and tells owner; new features wait for owner's OK on screenshots.
-7. Merge → lead updates INDEX/NOW/decisions/feature file here in one commit → delete branch, archive children.
+7. Merge → lead updates INDEX/NOW/decisions/feature file here in one commit → list the merged branch in NOW.md for the owner to delete (sessions get a 403), archive children.
 8. Rotation check (see below).
@@ -63,4 +65,9 @@
 ## Rotation
-- Lead checks its size (`get_session`, no id → `external_metadata.context_usage.used_tokens`) after every merge,
-  builder report and before each feature. If 0 or unchanged across checks, treat as unknown and count features instead.
+- Measure context with this counter; never estimate it (sessions have guessed 40-90K too low). It prints the tokens in use now:
+  ```
+  python3 -c "import json,glob,os;f=max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')),key=os.path.getmtime);u=[d['message']['usage'] for d in map(json.loads,open(f)) if d.get('type')=='assistant' and d.get('message',{}).get('usage')][-1];print(sum(u.get(k) or 0 for k in('input_tokens','cache_creation_input_tokens','cache_read_input_tokens')))"
+  ```
+  Lead: run it after every merge, builder report and before each feature. Child: run it at the start and every ~8 tool calls; at the limit,
+  stop and hand off as below. Every brief repeats the command and the limit.
+- Lead also checks each child between turns (`get_session` with its id → `external_metadata.context_usage.used_tokens`; it reads 0 mid-turn).
 - **FIXED RULE (owner, D-074/D-076): the lead rotates past 250K; every CHILD session (builder, DA, designer) rotates at 200K.** The session tells its lead at the limit, writes a handoff note (branch, sha, what's left, how to verify), and the lead starts a fresh session from that note and archives the old one. A builder at the limit mid-task finishes only its current commit/push, then hands off. Leads: tell the owner, write NOW.md, hand off to a new lead.
~~~

## 3. Size
| File | Characters now (measured) | After diff (measured) | Tokens now → after (estimate, 3-4 characters per token) |
|---|---|---|---|
| CLAUDE.md | 839 | 930 | ~210-280 → ~230-310 |
| START.md | 6,501 | 7,426 | ~1,600-2,200 → ~1,900-2,500 |

- **Both files get larger, about 250-340 tokens more per session (estimate).** The lead saves nothing at start.
- A child that today follows START.md and opens NOW.md and INDEX.md would skip 41,720 characters, roughly 10-14K tokens (estimate). A child that already follows CLAUDE.md saves
  nothing. How many do which was not measured.
- Measured in this audit session: 89,534 tokens at the first reply, before any tool call. Other sessions may differ. If children start similarly, 200K leaves about 110K for work.

## 4. Questions for the owner
1. **Add a hook that enforces the 200K limit?** Recommend yes, as a small separate task: warn at 180K, block new work at 200K except commit, push and the hand-off message.
2. **Change "fresh session past 250K" (START.md:46) to 200K for child sessions?** Recommend yes; D-076 is newer.
3. **Trim NOW.md to live state and move old handovers to an archive file?** Recommend yes; it is the largest reading cost found for leads.
4. **Set limits in briefs as "first count + N" as well as the 200K cap?** Recommend yes; this audit's 90K wrap-up mark was used up at the first reply.
