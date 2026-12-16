> SUPERSEDED by ../../shade-v2/ (true 1080x2340, new icon, working lock-screen draft text). These are 1080x1920 and show the old icon.

# Notification shots on an Android emulator

Real Android 14 (API 34 emulator, Google APIs image, 1080x2340 at 440 dpi, demo status bar 9:41). Made by the CI job `notify-shots`
(`android/ci/notify-shots.sh`, branch `feat/ci-shots`, run 49798725325 on sha 099d158). The PQ_TEST build is used so a draft nudge
arrives in seconds. Google Play services are off and the other apps' notices are switched off, so the shade holds only Postique.
The grey "Android System" group under the card is the emulator's own (serial console, keyboard); a phone does not have it.

| File | What it shows |
|---|---|
| shade-draft-A / B / C | Draft nudge, wordings A, B, C (shade, phone unlocked, card expanded) |
| shade-draft-ready | All photos in: "ready to post" |
| shade-new-1 | New design, one template |
| shade-new-2plus | New designs, two or more |
| lock-draft-public | Lock screen with a PIN, private notifications hidden: the draft's PUBLIC version |
| lock-new-public | Same for new designs |

Open finding: on the lock screen the draft's public version shows only the app name "Postique" (no title, no text), while the new-designs
public version shows "New designs just dropped / Tap to see them." The draft's public title is "Your draft is still buffering 👀"; the emoji
is the one visible difference between the two public versions. Repeating the shot (same result) rules out a timing effect.
