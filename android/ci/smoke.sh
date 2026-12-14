#!/usr/bin/env bash
# Emulator smoke test (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml).
# Passes when the app installs, launches, shows Home (the app logs "[postique] home ready"), and neither crashes nor hangs.
# Usage: android/ci/smoke.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-smoke-out}
PKG=app.postique
mkdir -p "$OUT"

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" || { echo "FAIL: launch"; exit 1; }

ready=0
for _ in $(seq 1 45); do
  if adb logcat -d | grep -q '\[postique\] home ready'; then ready=1; break; fi
  # Stop waiting early if the app died.
  adb shell pidof "$PKG" >/dev/null || break
  sleep 2
done
sleep 3 # let it sit on Home a moment: a late crash still counts

adb exec-out screencap -p > "$OUT/home.png"
adb logcat -d > "$OUT/logcat.txt"

status=0
if [ "$ready" != 1 ]; then echo "FAIL: Home did not render (no '[postique] home ready' in logcat)"; status=1; fi
if ! adb shell pidof "$PKG" >/dev/null; then echo "FAIL: app process is not running"; status=1; fi
# Only this app's crashes count (other system apps on the emulator image may crash too).
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then echo "FAIL: crash or ANR in logcat"; status=1; fi
# Not a failure (the emulator has no sound, fonts may be slow), but worth reading.
grep -E 'Capacitor/Console.*(Error|Uncaught)' "$OUT/logcat.txt" | head -20

[ "$status" = 0 ] && echo "PASS: app launched, Home rendered, no crash"
exit $status
