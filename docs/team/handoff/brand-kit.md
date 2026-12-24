# Handoff: brand kit designer, round 5 (flash on the P)
Branch `design/brand-kit`. Mockup + spec only. All six points of the round 5 brief are built; spec: "Round 5 (current)" in `features/brand-kit.md`.
Checked, desktop Chromium, 390x844, live capture: normal, 6x slower, page blocked 1.5 s from 25 ms on: flash moves and the opening ends in all three, no page errors. First frame against launch frame: 12 pixels at 3x differ by 1 step of 255, on the P's lower right corner.
Left to check: distance from the flash to the letters measured in px (only looked at) and at 320 to 430 wide; "Home is late" and reduced motion after the twin dot; Icon tab and lockup looked at in the page; the four loaders side by side; a real phone.
Known clash, not redesigned: export and save have round 2's many-coloured edge, list and open have round 3's lime light.
To look at one moment: in the console `await play({seek:1}); op.seek(1340)`. `TM` holds all times. Do not name a class `go` on the stage.
