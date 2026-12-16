# Notification shots v2 (Android 14 emulator, Pixel 5 profile, 1080x2340)

From `feat/draft-nudges` @ 8ea05f5 (small icon = the app mark in brand lime; draft lock-screen text), shot by the CI job `notify-shots`
(`android/ci/notify-shots.sh`, branch `feat/ci-shots`, run 
49837932528, sha 1228c08)
). PQ_TEST build, so a nudge arrives in seconds; Google Play services and the other Google apps' notices are off; demo status bar 9:41.

| File | What it shows |
|---|---|
| shade-draft-A / B / C | Draft nudge, wordings A, B, C (shade, phone unlocked, card expanded) |
| shade-draft-ready | All photos in: "ready to post" |
| shade-new-1 / shade-new-2plus | New designs: one template / two or more |
| lock-draft-public | Secure lock screen (PIN, private content hidden): the draft's public text "Your draft is still buffering / Tap to pick it back up." |
| lock-new-public | Same for new designs |
| statusbar-icon | The small icon in the status bar (2x zoom of the top 180 px): the white "P." mark; Android draws status-bar icons white, the lime shows in the shade and on the lock screen |

Shade shots are cropped just above the emulator's own grey "Silent / Android System" group (serial-console notice, not part of Postique).
Lock shots are made with exactly ONE Postique notification posted: Android folds four or more notifications of an app into a bare "Postique" row
(the cause of the earlier "public text missing" shots; the emoji in the public title was not the problem).
There is no "seasonal" notification in the app (D-038: no seasonal tags), so there is no seasonal shot.
The round icon next to the P in the status bar shot is the emulator's own notice.
