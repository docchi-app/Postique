# Text styles (Phase 2)
Status: live · Tier: T2 · Merged: 893db88
## What
8 type styles + Original, each a Latin+Devanagari pair (see design-system.md), fetched on demand (spinner on chip; save waits).
Effect: None/Outline/Shadow/Glow/Label. Colour: Auto/White/Black/Accent (Auto reads `luma.ts` brightness grid, never live canvas).
Animation (video only): Original/Typewriter/Rise/Pop/Fade/Slide. Hindi clusters never split; Hindi line height 1.25×.
Templates ask `f(weight,size,ROLE)`; style answers. `paintText()` in `engine/text.ts`.
## Incidents
- Reported "flicker" was the preview's 8.5 s loop, not a bug.
- Manual colours with poor contrast now get a halo (fix in 893db88).
