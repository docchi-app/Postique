# Handoff: brand kit designer
Branch `design/brand-kit`. Spec + mockup only; no app code. Round 2 is ready for the owner's look.
- Done: holographic opening (foil card, logo lands on Home), four loaders made of real slides, small loader, drawn layouts in the app screens, spec section "Round 2", Choices tab.
- Verify: open `mockups/brand-kit/index.html` with `#opening` (Play again, Slow motion, Hold it and turn it), `#walk` (4 s waits), `#loaders`, `#choices`.
- In the file: `Foil` draws the card, `play` runs the opening, `LAY`, `SC` and `more` draw the layouts, `STAGE` builds the loaders.
- Needs a phone or a build: smoothness, tilt, launch frame to first frame, themed icon.
- Left: the owner's answers to the questions in the Choices tab.

## Not started: second opening, "Dot and flash" (owner's addition, as an extra design)
Owner: "We can have a animated dot on the i. Like it comes from above the P symbol and then it lands where it is now and it flashes the camera flash a small one."
- Opening section gets a switch, Hologram / Dot and flash. One shown at a time, each with replay and slow motion.
- The 4:5 accent dot comes from above the mark, travels down and lands as the dot of the i. Weight, no bounce. One small burst of light from the dot lights the letters near it for a moment: not a white-out, never repeated, no camera drawing. No flash in reduced motion.
- Same first frame, similar total time, same hand-over to Home. Overrides the no-glow rule for that moment only.
- Where: `play` and its inner `land()` in the mockup. Today `land()` flies the chip from the mark to the dot of the i. Here the dot is already on the i, so start the chip's flight from the dot's place in the lockup, and settle whether the mark shows a chip at all.
- Then: frame strip every 80 ms, first-frame pixel check, 390 / 320 / 1280, reduced motion, spec, Choices.
