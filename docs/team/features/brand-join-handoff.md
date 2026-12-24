# Brand join: hand-off (branch feat/brand)

Joined: brand-a2, brand-b2, brand-c2, main. Not joined: brand-c3 (glide), hide-join. Picture: `docs/team/research/brand-join.jpg`.

## Changed while joining
- `src/ui/Home.tsx`: the list loader's wait counts from when the opening is gone. Before, on a 6x slower phone, the loader card came up over the Personal/Creator tabs while Home rose. Time to Home is the same (median 4540 / 4565 ms, 5 runs each). brand-c3 may touch the same lines.
- Two unused sample icon files from Capacitor removed from `android/`; fingerprint updated, nativeApi stays 5. No Android build was made after this.
- `qa/slowcancel.mjs`: reads the percentage from the new loader, picks a song through the song sheet.
- `brand-build.md`: launch mark limit 10 s.

## For the lead to decide
- Home's list loader is below the fold at 320 x 640 and cut by the tab bar at 390 x 844.
- The mark is clearly smaller in the web maskable icon and the old Android icons (before 8) than in the adaptive icon.
- At 320 the export loader's side slide is cut hard at the sheet's edge.
- The small loader (16/24/40) and the route bar are not used anywhere in the app yet. A template opening has no brand loader until brand-c3.
- There is no og image, on main neither.

## Not proven here
Anything native (launch frame, icon on a device, Android 24, 28, 30, 34): needs the launch CI run. Real phones. Story export.
