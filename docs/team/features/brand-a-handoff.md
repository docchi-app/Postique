# Brand builder A: handoff (part A, branch feat/brand-a2)

**Done, compiles:** `PQLaunch.mode()`; the launch frame drawn over the whole window (it was a child of the decor view, which Capacitor's SystemBars pads by the
system bars, so it sat between the bars and not on the screen); `icon_preferred` on Android 13+; each page's `painted()` asks again (a reload cannot cause a 3 s hold);
the launch job. C2's page side (c0c001f) is merged in. Earlier: A1, A4-A7, A9.
**Unproven until a launch run is green and its pictures are looked at:** A2, A3, A8, 1 px, X2, mode() on a device.
**X1, by reading only:** page 1 of the process gets `play`; `ota.ts` may then switch the bundle and reload, and that second page gets `skip`. So at most once.

**Run:** `gh api -X POST repos/docchi-app/postique/actions/workflows/android.yml/dispatches -f ref=feat/brand-a2 -f 'inputs[only]=launch'`. Two runs allowed in round 2; runs are listed at the end.
**Look at**, artifacts `launch-api24/28/30/34`: `buttons-*.png` and `gesture-*.png` (`splash` = system, `frame` = LaunchPlugin, `page` = web page), `strip.png`, `drawer.png`, `after.png`.
The job log has the measured px, `dy` and the modes. Holds: `adb shell settings put global pq_hold splash|frame|page`, debug builds only.

**CI cannot prove:** real phones, maker launchers, Samsung, WebView 140+; API 24-30 images cannot run the app (old WebView), so opening and Home only on 34.
**Left:** notification shade shot (skipped); simplify + code-review skills on the diff.

**Know**
- `native-api.mjs` reads tracked files only: `git add` new files under `android/` BEFORE `--update`. nativeApi stays 5.
- `brand/make-icons.mjs` imports `src/brand/mark.ts`.
- Gradle here: SDK from Google's command-line tools; Maven Central answers 429, use an init script pointing at maven-central.storage-download.googleapis.com.

**Runs:** see the newest `workflow_dispatch` run on this branch.
