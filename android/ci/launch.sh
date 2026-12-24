#!/usr/bin/env bash
# Cold start on an emulator, recorded (brand kit A8; run through emu-run.sh from .github/workflows/android.yml, job "launch").
# Keeps: launch.mp4, strip.png (first 3 s of the launch, 10 frames a second), drawer.png (the launcher icon), logcat.txt.
# Fails when: the app does not reach Home; the page never calls PQLaunch.painted() (the native frame left by its time limit);
# or the mark moves by more than 1 px while it still has its launch size, which is the hand-over from the native frame to the web page.
# Needs ffmpeg and python3 with Pillow on the host.
# Usage: android/ci/launch.sh path/to/app-debug.apk <output-dir> <api-level>
set -u
APK=${1:?apk path}
OUT=${2:?output dir}
API=${3:?api level}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT"

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell settings put global heads_up_notifications_enabled 0
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}

# The app drawer, where the launcher icon is. Not a pass/fail check: launchers differ.
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell input swipe $((W / 2)) $((H * 85 / 100)) $((W / 2)) $((H * 15 / 100)) 200; sleep 2
adb exec-out screencap -p > "$OUT/drawer.png"
adb shell input keyevent KEYCODE_HOME; sleep 2

adb shell am force-stop "$PKG"
adb logcat -c
adb shell screenrecord --time-limit 20 /sdcard/launch.mp4 &
REC=$!
sleep 2
# As the launcher starts it: Android 13+ shows the icon on its splash screen only then.
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$PKG/.MainActivity" || { echo "FAIL: launch"; exit 1; }
wait "$REC"
adb pull /sdcard/launch.mp4 "$OUT/launch.mp4" > /dev/null || { echo "FAIL: no recording"; exit 1; }
adb logcat -d > "$OUT/logcat.txt"

status=0
grep -q '\[postique\] home ready' "$OUT/logcat.txt" || { echo "FAIL: Home was not reached"; status=1; }
grep -q 'PQLaunch.*launch frame off: page painted' "$OUT/logcat.txt" || { echo "FAIL: the page did not take over the launch frame (no painted())"; status=1; }
python3 "$HERE/launch.py" "$OUT" || status=1
exit $status
