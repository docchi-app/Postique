# Handoff: template page, after builder B3 (first run in a browser), branch feat/tpl-page

## Done
- Page opened and looked at (360x640, 360x800, 390x844, 412x915, 130 % text). Fixed: picture too tall on short screens (now
  `max(200px, min(48svh, 420px, 100svh - 376px - insets))`); grey tile, cards showing through the button and a dim dip while opening;
  "See all" jumping; stories flashing empty after the card copy left; crash with the Reels dev switch (no words for Reels).
- `qa/template-page.mjs`: real touch, 25/25 at 360 and at 412 (dev server: `URL=http://localhost:5173 node qa/template-page.mjs 360`).
- Ten pictures in `qa/shots/template-page/`.

## Left (not done, no claim made)
1. Speed at 4x slower CPU: tap → sharp first slide, draw time per slide, frames over 100 ms, memory over ten pages.
2. Home pixel-equal to origin/main (top + two scrolled places, 360 and 412).
3. Spec section 9, B2 list, not yet covered by the check: all 53 both sides (name, About, facts, six others), 768x1024, offline,
   4- / 10-slide set, joins at 2.625x density, six matching section 5.
4. Recording for the owner. Then a last commit starting with `ready:` (not made: items 1 and 2 are open).

## Notes
- With `creatorR1` on, Creator's Home shows the `cr-*` job cards, which do not open the page; the shop pictures are with it off.
- Spec section 2 says 40svh under 600 px high; the CSS is now as above (lead to accept).
