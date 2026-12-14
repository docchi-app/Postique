# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8riwaQ8F1ftsY3r66w8 (lead #1, since 2026-12-12) · Context ≈ 215K at last check (rotation due soon)
App main: b378169 (live, Pages green)

## Active
- capacitor-app (T2): owner answered (Android first, no Play yet, Sentry yes, domain later). P0 builder session_01DKV8rg32ExJWnUrdegBGQ9 on feat/cap-p0 (14:27Z). Next: Review DA → send APK + checklist to owner → read the owner's report → go/no-go → P1 spec.
- sample-swaps (B-003, T1): builder DONE (fix/sample-swaps @54329a2, sheets https://claude.ai/artifact/6gBwK9kJN73LRskAcn8nZq). Review DA session_01DKV8rjEk2LgcoaBzorAj8m running (14:28Z). Builder idle, waiting for findings. Then merge → tell owner.

## Live children
- session_01DKV8rjEk2LgcoaBzorAj8m Review DA sample-swaps
- session_01DKV8rg32ExJWnUrdegBGQ9 builder capacitor P0, branch feat/cap-p0
- session_01DKV8rigVnUfA49nmYXxZpb builder sample-swaps, branch fix/sample-swaps

## Waiting on owner
- B-001 delete old feature branches? (default if silent: keep)

## Next up
1. Whatever feature/bug the owner asks next (start with tier + Plan DA per START.md).
2. Backlog candidates: B-003 sample photo swaps, B-002 caption-only safe-zone fix.

## Gotchas for next lead
- Pushing to Postique main deploys to production immediately.
- Local clone of the app: /home/user/postique (clone fresh if missing). Previous scratch test scripts are not saved; use qa/*.mjs.
- create_session makes children (parent = caller); see team-process "Open".
