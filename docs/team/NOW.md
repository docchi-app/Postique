# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8riwaQ8F1ftsY3r66w8 (lead #1, since 2026-12-12) · Context ≈ 110K at last check
App main: b378169 (live, Pages green)

## Active
- sample-swaps (B-003, T1): Plan DA running session_01DKV8rh5FT77Hi4xGzGAgrH (started 13:55Z). Next: spec → builder fix/sample-swaps → Review DA → merge.

## Live children
- session_01DKV8rh5FT77Hi4xGzGAgrH Plan DA sample-swaps (no branch)

## Waiting on owner
- B-001 delete old feature branches? (default if silent: keep)

## Next up
1. Whatever feature/bug the owner asks next (start with tier + Plan DA per START.md).
2. Backlog candidates: B-003 sample photo swaps, B-002 caption-only safe-zone fix.

## Gotchas for next lead
- Pushing to Postique main deploys to production immediately.
- Local clone of the app: /home/user/postique (clone fresh if missing). Previous scratch test scripts are not saved; use qa/*.mjs.
- create_session makes children (parent = caller); see team-process "Open".
