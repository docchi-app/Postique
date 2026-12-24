#!/usr/bin/env bash
# Cold start on an emulator (brand kit A8; run through emu-run.sh from .github/workflows/android.yml, job "launch").
# 1. The start from the launcher icon, recorded: launch.mp4, strip.png (first 3 s, 10 frames a second), drawer.png (the icon), logcat.txt.
# 2. The mark's place: the launch is held (debug build, setting pq_hold, LaunchPlugin) at the system's launch screen, the launch frame and the page's first
#    frame, each photographed (<nav>-splash.png, <nav>-frame.png, <nav>-page.png), with 3-button and, from API 29, gesture navigation. launch.py measures.
# 3. PQLaunch.mode(): play on a plain cold start; skip after the activity was destroyed in a living process, and for a notification tap.
# Fails when: the mark moves by more than 1 px between the three pictures; the page does not take over the launch frame in time (painted());
# a mode is wrong; Home is not reached (API 34 only: the older images have a WebView that cannot run the app).
# Needs ffmpeg and python3 with Pillow on the host.
# Usage: android/ci/launch.sh path/to/app-debug.apk <output-dir> <api-level>
set -u
APK=${1:?apk path}
OUT=${2:?output dir}
API=${3:?api level}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
log() { adb logcat -d -v time -s PQLaunch:I | tr -d '\r'; }
# Waits for a PQLaunch line, at most $2 seconds.
wait_log() { local i; for ((i = 0; i < $2 * 2; i++)); do log | grep -q "$1" && return 0; sleep 0.5; done; return 1; }
# As the launcher starts it; more arguments are added to the intent.
start() { adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$PKG/.MainActivity" "$@" > /dev/null || fail "am start"; }
cold() { adb shell am force-stop "$PKG"; adb logcat -c; start "$@"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell settings put global heads_up_notifications_enabled 0
adb shell settings delete global pq_hold > /dev/null
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}
echo "screen $size, $(adb shell wm density | tr -d '\r' | tail -1), WebView $(adb shell dumpsys package com.google.android.webview com.android.chrome | grep -m1 versionName | tr -d '\r ')"

# ---- 1. from the launcher icon ----
# The first start after an install is slow and not what people see every day: one start before the recording.
cold; wait_log 'launch frame off' 40 || fail "first start: the launch frame never went"
sleep 5; adb shell am force-stop "$PKG"
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell input swipe $((W / 2)) $((H * 85 / 100)) $((W / 2)) $((H * 15 / 100)) 200; sleep 2
adb exec-out screencap -p > "$OUT/drawer.png"
adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1
icon=$(adb shell cat /sdcard/ui.xml | grep -o 'text="Postique"[^>]*' | grep -o 'bounds="[^"]*"' | head -1 | grep -o '[0-9]*' | tr '\n' ' ')
adb logcat -c
adb shell screenrecord --time-limit 15 /sdcard/launch.mp4 &
REC=$!
sleep 2
if [ -n "$icon" ]; then read -r x1 y1 x2 y2 <<< "$icon"; echo "note: started by a tap on the icon"; adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
else echo "note: icon not found in the drawer, started with am start"; start; fi
wait "$REC"
adb pull /sdcard/launch.mp4 "$OUT/launch.mp4" > /dev/null || fail "no recording"
adb exec-out screencap -p > "$OUT/after.png"
adb logcat -d > "$OUT/logcat.txt"
log
log | grep -q 'launch frame off: page painted' || fail "the page did not take over the launch frame (no painted())"
log | grep -q 'mode play' || fail "cold start from the launcher: mode is not play"
[ "$API" -lt 34 ] || grep -q '\[postique\] home ready' "$OUT/logcat.txt" || fail "Home was not reached"

# ---- 2. the mark's place, held ----
shots() { # $1 = navigation
  local at
  for at in splash frame page; do
    adb shell settings put global pq_hold $at
    cold
    case $at in
      splash) sleep 4 ;;
      frame) wait_log 'held at the launch frame: page painted' 20 || fail "$1: not held at the launch frame" ;;
      page) wait_log 'launch frame off: page painted' 20 || fail "$1: the page's first frame did not come" ;;
    esac
    sleep 1.5
    adb exec-out screencap -p > "$OUT/$1-$at.png"
    log | sed "s/^/$1 $at: /"
  done
  adb shell settings delete global pq_hold > /dev/null
}
if [ "$API" -ge 29 ]; then
  N=com.android.internal.systemui.navbar
  adb shell cmd overlay enable-exclusive --category $N.gestural || fail "gesture navigation"
  sleep 4; shots gesture
  adb shell cmd overlay enable-exclusive --category $N.threebutton || fail "3-button navigation"
  sleep 4
fi
shots buttons
python3 "$HERE/launch.py" "$OUT" || status=1

# ---- 3. mode ----
expect() { # $1 = mode, $2 = what
  wait_log 'launch frame off' 15
  if log | grep -q "mode $1"; then echo "ok: $2: $1"; else fail "$2: mode is not $1"; fi
  if log | grep -q 'launch frame off: page painted'; then echo "ok: $2: no 3 s hold"; else fail "$2: the launch frame waited for its time limit"; fi
  log | sed 's/^/  /'
}
cold; expect play "plain cold start"; sleep 4
pid=$(adb shell pidof "$PKG" | tr -d '\r'); adb logcat -c
start -f 0x10008000 # NEW_TASK | CLEAR_TASK: the activity is destroyed and made again, the process lives
expect skip "activity made again in the same process"
[ "$pid" = "$(adb shell pidof "$PKG" | tr -d '\r')" ] || fail "that was meant to be the same process"
cold --es pq_id x; expect skip "notification tap"
exit $status
