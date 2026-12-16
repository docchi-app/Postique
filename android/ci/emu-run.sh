#!/usr/bin/env bash
# Runs one emulator test script (smoke.sh, save.sh, notify.sh) on a quiet emulator (run inside reactivecircus/android-emulator-runner).
# Usage: android/ci/emu-run.sh <script> <apk> <output-dir> [more arguments for the script]
#
# Why: the CI emulator's Google Play services (GMS) crash and restart a minute or two after boot. The app uses a GMS font provider, so Android kills the
# app with them ("Killing ...:app.postique/...: depends on provider com.google.android.gms/.fonts.provider.FontsProvider in dying proc
# com.google.android.gms.persistent"). That is the emulator, not the app, and it showed up as smoke "app process is not running", save "old batch
# survived the restart" and notify "tap (app killed) did not open draft".
#   1. Before the test: Play services, their service framework and the Play Store are switched off (pm disable-user). Postique needs none of them:
#      notifications are local (AlarmManager + NotificationManager), the WebView is its own package, the share sheet and MediaStore are Android itself.
#   2. The whole logcat is recorded to <output-dir>/logcat-full.txt (the scripts clear logcat before every launch, so their own copy is only the tail).
#   3. If the test fails AND that log holds the kill line above for this app, the test is run once more on a clean install, with a loud log line and a
#      GitHub warning. Any other failure (a crash, an ANR, a wrong result with no GMS kill in the log) stands and is not retried.
set -u
SCRIPT=${1:?test script}; APK=${2:?apk path}; OUT=${3:?output dir}; shift 3
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT"

# ---- 1. quiet the emulator ----
for p in com.google.android.gms com.google.android.gsf com.android.vending; do
  if adb shell pm disable-user --user 0 "$p" > /dev/null 2>&1; then echo "note: switched off $p"; else echo "note: could not switch off $p"; fi
done
off=$(adb shell pm list packages -d | tr -d '\r' | tr '\n' ' ')
case "$off" in
  *com.google.android.gms*) echo "note: Play services are off on this emulator (pm list packages -d: $off)" ;;
  *) echo "note: Play services are STILL ON (pm list packages -d: $off); a kill by them is caught below" ;;
esac
sleep 3

# ---- 2. record the whole logcat ----
adb logcat -c
adb logcat -v threadtime > "$OUT/logcat-full.txt" 2> /dev/null &
REC=$!
trap 'kill "$REC" 2> /dev/null' EXIT

kill_line() { grep -E "Killing [0-9]+:$PKG/.*depends on provider com\.google\.android\.gms" "$OUT/logcat-full.txt" | head -1; }

# ---- 3. the test, and one more go only on a proven GMS kill ----
bash "$SCRIPT" "$APK" "$OUT" "$@"
status=$?
if [ "$status" != 0 ]; then
  sleep 2 # let the recorder catch up
  k=$(kill_line)
  if [ -n "$k" ]; then
    echo "================================================================"
    echo "GMS-KILL PROVEN by logcat: the system took the app down because Google Play services died."
    echo "  $k"
    echo "The test failed ($SCRIPT, exit $status) and this is the emulator, not the app: running it ONCE more on a clean install."
    echo "The first run's files are kept in $OUT/first-run. A second failure stands."
    echo "================================================================"
    echo "::warning::$(basename "$SCRIPT"): GMS killed the app; the test was run once more (first run's logs in first-run/)"
    kill "$REC" 2> /dev/null; wait "$REC" 2> /dev/null
    mkdir -p "$OUT/first-run"
    find "$OUT" -mindepth 1 -maxdepth 1 ! -name first-run -exec mv {} "$OUT/first-run/" \;
    adb uninstall "$PKG" > /dev/null 2>&1
    adb logcat -c
    adb logcat -v threadtime > "$OUT/logcat-full.txt" 2> /dev/null &
    REC=$!
    bash "$SCRIPT" "$APK" "$OUT" "$@"
    status=$?
    if [ "$status" = 0 ]; then echo "note: passed on the second go after a proven GMS kill (see the warning above)"; else echo "note: failed again on the second go"; fi
  else
    echo "note: the test failed and logcat holds no GMS kill of $PKG: the failure stands, no retry"
  fi
fi
exit $status
