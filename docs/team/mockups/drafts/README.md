# Drafts + come-back notifications: mockups

Clickable phone mockups for `docs/team/features/drafts.md`. Branch `design/drafts` only; never merged to main.

- `index.html`: the whole review page (one file, no build step). Open it in a browser, or publish it as an Artifact with `img/` beside it.
- `img/`: `d-*.jpg` are real renders of the live templates (sample photos, no badges), `t-*.jpg` their small thumbnails,
  `editor-slide.jpg` is a crop of today's editor. Captured from the live app at 390 px with Playwright, then resized.
- Colours, radii, type and motion come from `src/styles.css` (see `docs/team/design-system.md`). Hindi uses Anek Devanagari first. Reminder copy is English only (owner decision).
- Everything shown stays on the phone. The page itself stores and uploads nothing.
- Editor screens show only today's editor plus the leave moment. They do not depend on `design/editor-v2`.
