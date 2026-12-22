# Postique: standing rules (auto-loaded; keep this file short)

Before starting ANY task, read `docs/team/START.md` (the standing rules) and follow it. Then read only what you need via `docs/team/INDEX.md`.

- Lead: also read `docs/team/NOW.md`; pick a tier; tiny issue = inline, several issues or a feature = Plan DA → spec → builder → Review DA.
  Tell the owner at ≥250K context. Keep NOW.md current at every state change: live state only, stale lines move to `docs/team/archive/` in the same commit.
- Builder / DA: your spec or brief names your lead ("Report to: <id>"); message that id, not "@parent". Reply to status pings in ≤3 lines;
  message the lead unasked when done, blocked or waiting. Hand off at 200K context, measured with the counter in START.md "Rotation", never guessed. Builders never edit docs/team INDEX/NOW/decisions and never merge to main.
- Push to main deploys to production. Never put docs or plans under `public/`. Never write emails, names, keys or tokens anywhere.
