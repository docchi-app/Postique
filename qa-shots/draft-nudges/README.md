# Draft nudges: web-layer screenshots (R2 notifications)

Made by `node qa/notify-shots.mjs` from the app build (`dist-native/`) in desktop Chromium with the fake Android shell (`qa/notify-mock.mjs`).
Pixel-class phone frame: 390x844 CSS px at 2x (780x1688 PNG), touch, dark theme as the app ships. English; the -hi files are the Hindi UI.
These show the web layer only; the real phone (alarms, the notification shade) is covered by the emulator run.

| File | Shows |
|---|---|
| `01-soft-ask.png`, `01-soft-ask-hi.png` | The soft-ask sheet over Home, right after the first draft was saved ("Continue editing" shows that draft) |
| `02-settings-notifications-on.png`, `-hi` | Settings > Notifications, both switches on, Android's permission granted |
| `03-settings-notifications-os-off.png`, `-hi` | Same screen with Android's permission off: the "Notifications are off... Open Android settings" row, switches waiting (off) |
| `04-home-new-card-badge.png` | Home scrolled so a card this phone has not seen (Birthday wish) is centred, with its "New" badge. The Festive card carries its always-on "New" badge too |
| `05-settings-main-row.png` | Settings main list: the Notifications row with "2 of 2 on" |

`04` is about 1.3 MB (a full screen of photo cards); the others are 90-240 KB.
