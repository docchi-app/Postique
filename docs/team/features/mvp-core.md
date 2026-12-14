# MVP core: templates, filters, colours, export, sharing, Hindi
Status: live · Tier: T2 · Shipped: before 2026-12-12 (pre-KB)
## Goal
Template-only story maker for India: pick a template, add photos, filter, colour, words, save. No free editing.
## What exists
40 templates (personal stories 9:16, carousels 4:5, shop). Categories: Trending, Carousels, Flashy, Friends, Travel, Birthday, For shops, Recap.
Per-template card "best for" + first-use "How to use" guide (`templates/guides.ts`). 8 filters (tap again for strength; hold = compare).
4 colours per template. Optional "Made with Postique" mark. English/Hindi (हिं toggle, remembered; `src/i18n.ts`).
Exports: see `architecture.md`. Share sheet opens WhatsApp/Instagram on phones (HTTPS). Firefox makes WebM only (warned).
Sharpness: preview at real DPR (≤3×); halving downscale `fitted()` fixed aliasing; JPG 97%; subtle grain.
## Decisions
D-001..D-006 in `decisions.md`.
## Known issues / later
Fonts from Google Fonts: first load needs internet. Video export takes real time (~7 s), tab must stay open.
