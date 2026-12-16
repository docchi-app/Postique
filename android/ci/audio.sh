#!/usr/bin/env bash
# Spike S2: music in the saved Reel, on the emulator's WebView (run inside reactivecircus/android-emulator-runner, see .github/workflows/audio-spike.yml).
# Drives qa/audio-sync.mjs against the app's WebView over the DevTools socket (the APK built with PQ_TEST=1 has window.__pqTest.audioSync):
# the app exports clips with a white flash on every beat and a click track as music, this machine pulls the MP4s and measures them with ffmpeg.
# Needs node 22 (global WebSocket) and ffmpeg/ffprobe on this machine.
# Usage: android/ci/audio.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-audio-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
mkdir -p "$OUT"

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
{
  echo "release $(adb shell getprop ro.build.version.release | tr -d '\r') sdk $(adb shell getprop ro.build.version.sdk | tr -d '\r') abi $(adb shell getprop ro.product.cpu.abi | tr -d '\r')"
  adb shell dumpsys webviewupdate | tr -d '\r' | grep -iE 'current webview|package:|version' | head -6
  for p in com.google.android.webview com.android.webview com.android.chrome; do adb shell dumpsys package $p 2> /dev/null | tr -d '\r' | grep -m1 "versionName" | sed "s/^/$p /"; done
  adb shell getprop ro.product.cpu.abilist | tr -d '\r'
} > "$OUT/device.txt" 2>&1
cat "$OUT/device.txt"

adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }
for _ in $(seq 1 60); do
  adb logcat -d | grep -q '\[postique\] home ready' && break
  adb shell pidof "$PKG" > /dev/null || { echo "FAIL: app died"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
  sleep 2
done
pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
adb forward --remove-all > /dev/null 2>&1
adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" || { echo "FAIL: forward"; exit 1; }
for _ in $(seq 1 60); do
  [ "$(node "$HERE/cdp.mjs" "$PORT" 'typeof window.__pqTest' 2> /dev/null)" = '"object"' ] && break
  sleep 1
done

CDP="http://127.0.0.1:$PORT" OUT="$OUT" node "$HERE/../../qa/audio-sync.mjs"
status=$?
adb logcat -d > "$OUT/logcat.txt"
grep -E 'Capacitor/Console.*(postique\] (video|the music|WebCodecs)|AudioEncoder|aac)' "$OUT/logcat.txt" | cut -c1-300 | head -20
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG"; then echo "FAIL: crash in logcat"; status=1; fi
exit $status
