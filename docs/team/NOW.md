# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8riwaQ8F1ftsY3r66w8 (lead #1, since 2026-12-12) · Context ≈ 215K at last check (rotation due soon)
App main: 255b678 (live, Pages green)

## Active
- capacitor-app (T2): owner answered (Android first, no Play yet, Sentry yes, domain later). P0 builder session_01DKV8rg32ExJWnUrdegBGQ9 on feat/cap-p0 (14:27Z). Next: Review DA → send APK + checklist to owner → read the owner's report → go/no-go → P1 spec.

## Live children
- session_01DKV8rg32ExJWnUrdegBGQ9 builder capacitor P0, branch feat/cap-p0

## Waiting on owner
- B-001 delete old feature branches? (default if silent: keep)

## Next up
1. Whatever feature/bug the owner asks next (start with tier + Plan DA per START.md).
2. Backlog candidates: B-002 caption-only safe-zone fix, B-016/B-017 tooling bugs, B-018 sample nits.

## Gotchas for next lead
- Pushing to Postique main deploys to production immediately.
- Local clone of the app: /home/user/postique (clone fresh if missing). Previous scratch test scripts are not saved; use qa/*.mjs.
- create_session makes children (parent = caller); see team-process "Open".
