# Process detail

## Tiers
| Tier | What | Plan DA | Review DA | Go-live |
|---|---|---|---|---|
| T0 | one tiny issue (copy, 1-file bug, no UX change) | no (lead inline) | no (lead inline) | lead merges, tells owner |
| T1 | several bugs / small UX batch | yes, full | yes | lead merges, tells owner |
| T2 | new feature, template family, export/sw/perf change | yes, full | yes | owner OKs screenshots first |

## Plan DA brief (≤1 page)
Goal, proposed approach, affected areas, links to KB files to read. Ask for: risks ranked, MUST (≤5) / SHOULD / LATER,
concrete fixes, ≤1,200 words, send to lead id. No branch, no push.

## Builder spec
Use `templates/spec.md`. Must have: goal, non-goals, numbered testable ACs, files owned, defaults for open
questions, QA steps, branch `feat/<slug>` or `fix/<slug>`, `Report to: <lead id>`, check-in rule.

## Builder done = 
build + tsc clean; `qa.md` gate passes; simplify + code-review skills run on the diff (security-review if it
touches network, sw.js, file input); "Built" section text sent in the report (lead pastes it into the feature file);
report AC1..n pass/fail with evidence + "not tested" list. Screenshots via an artifact or committed under `qa-shots/` only on the branch (never merged).

## Review DA brief
Branch name, spec (feature file), diff stat. Attack: does each AC really hold, edge cases (0/1/many photos, Hindi,
long text, small/huge photos, offline, slow phone, Firefox WebM, reduce-motion), regressions in other templates
(`qa/same.mjs` pixel diff), export correctness, performance, stuck states. Output: blocking / should-fix / nit, with repro steps.

## Merge
Lead: rebase check, merge to main, wait for Pages run green, quick live smoke (home loads, 0 console errors, one export).
Then in this repo, one commit: feature file Built + Status=live, INDEX row, decisions, NOW, backlog.
Archive child sessions. Branch deletion is refused from cloud sessions (403): list merged branches in NOW.md for the owner to delete (B-001).

## Rollback
Bad deploy: `git revert` the merge on main and push (redeploys). The service worker serves HTML network-first, so users get the fix on next load.

## Cost log
At the end of each feature, add a line to `costlog.md`: feature, tier, sessions used, rough tokens/$ (get_session on children), wall time.
