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

**Run 1: 51647558131 (d798c77), RED. One run left.** Pictures looked at. Offsets are frame to page, px (left, top, right, bottom):
- API 28 buttons: the mark did not move at splash to frame, at most 1 px frame to page (measured again on the saved pictures after a fix: a Google toast was inside the measured box). `mode()` right, no 3 s hold in the later starts; the recorded start hit the 3 s limit.
- API 30 buttons and gesture: frame to page 1,1,1,1. **The held system splash is plain ink, no mark.** In the recording the mark is there from the first dark frame, so the hold itself may be the cause: not proven.
- API 34 buttons and gesture: splash to frame 0,-1,0,0; frame to page 1,1,1,1 (so page against splash is 1,0,1,1). Icon in the drawer right, Home reached.
  **Red:** the page was too late for the 3 s limit in the recorded start (`mode` came 0.7 s after it; Android says "Displayed +8.8 s") and after the activity was made again (no `mode` line before the check ended). Slow emulator or real: not known. X2 is therefore proven on 28 and 30 only.
- API 24: the emulator never booted in 30 min (no test ran). Try another image (`default` target) or `arch: x86`.
**Next:** the four points above, then run 2. In launch.sh, `expect` should wait for the `mode` line as well as for the frame going.

**Run 2: 51654595180 (ab6935b).** 24 (default, x86 and x86_64), 30, 34 green; 28 red. Held pictures looked at: mark there in all, at most 1 px a step.
- 28's red: a stale log line of the start before, read in the `frame` step; its splash picture was in time. `log()` now reads the running pid only.
- **The green "never vanishes" on 24 and 34 was empty** (it compared with the icon's zoom frame). launch.py fixed and run on the saved recordings; the CI has not run either fix.
- API 30's black splash was the old hold. The limit is 10 s now (at 3 s an empty WebView showed); brand-build.md still says 3 s: lead's call.
- Page there to frame off on 34: 0.4 to 2.7 s. Sheet: `brand-a-launch-sheet.jpg` (24, 28, 30, 34 from top; 0.5 s before the mark first moves). Final sheet NOT looked at.
