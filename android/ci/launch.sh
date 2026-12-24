#!/usr/bin/env bash
# Cold start on an emulator (brand kit A8; run through emu-run.sh from .github/workflows/android.yml, job "launch").
# 1. The start from the launcher icon, recorded: launch.mp4, strip.png (first 3 s, 10 frames a second), handover.png (the same from just before the opening
#    moves), drawer.png (the icon), logcat.txt.
# 2. The mark's place: the launch is held (debug build, setting pq_hold, LaunchPlugin) at the system's launch screen, the launch frame and the page's first
#    frame, each photographed (<nav>-splash.png, <nav>-frame.png, <nav>-page.png), with 3-button and, from API 29, gesture navigation. launch.py measures.
# 3. PQLaunch.mode(): play on a plain cold start; skip after the activity was destroyed in a living process, and for a notification tap.
# Fails when: the mark moves by more than 1 px between the three pictures; it vanishes and comes back in the recording; the page does not take over the
# launch frame (painted()), or later than 3 s after it was there;
# a mode is wrong; the icon's tap does not open Postique in 3 tries; Home is not reached (API 34 only: the older images have a WebView that cannot run the app).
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
# The running app's own lines: `logcat -c` can leave a line of the start before (run 51654595180, API 28), which must not count for this one.
log() {
  local pid; pid=$(adb shell pidof "$PKG" | tr -d '\r')
  [ -n "$pid" ] && adb logcat -d -v time -s PQLaunch:I | tr -d '\r' | grep -E "PQLaunch\( *$pid\):"
}
# Waits for a PQLaunch line, at most $2 seconds.
wait_log() { local i; for ((i = 0; i < $2 * 2; i++)); do log | grep -q "$1" && return 0; sleep 0.5; done; return 1; }
# As the launcher starts it; more arguments are added to the intent.
start() { adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$PKG/.MainActivity" "$@" > /dev/null || fail "am start"; }
# From the home screen at rest, as people do it.
cold() { adb shell am force-stop "$PKG"; adb shell input keyevent KEYCODE_HOME; sleep 2; adb logcat -c; start "$@"; }
# Milliseconds from the first PQLaunch line with $1 to the first with $2; empty when one is missing.
ms() {
  log | awk -v a="$1" -v b="$2" 'function t(s, p) { split(s, p, /[:.]/); return ((p[1] * 60 + p[2]) * 60 + p[3]) * 1000 + p[4] }
    !x && index($0, a) { x = t($2) } x && index($0, b) { print t($2) - x; exit }'
}
# The page took over: it said so, and not later than 3 s after it was there (its mode() call).
took_over() { # $1 = what
  local gap; gap=$(ms 'mode ' 'launch frame off')
  echo "note: $1: page there to frame off ${gap:-?} ms, painted() to frame off $(ms painted 'launch frame off') ms"
  if ! log | grep -q 'launch frame off: page painted'; then fail "$1: the page did not take over the launch frame"
  elif [ "${gap:-9999}" -gt 3000 ]; then fail "$1: the launch frame stayed over 3 s after the page was there"
  else echo "ok: $1: the page took over"; fi
}

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell settings put global heads_up_notifications_enabled 0
adb shell settings delete global pq_hold > /dev/null
adb logcat -G 8M # a long recording must not push the PQLaunch lines out
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}
echo "screen $size, $(adb shell wm density | tr -d '\r' | tail -1), WebView $(adb shell dumpsys package com.google.android.webview com.android.chrome | grep -m1 versionName | tr -d '\r ')"

# ---- 1. from the launcher icon ----
# The first start after an install is slow and not what people see every day: one start before the recording.
cold; wait_log 'launch frame off' 40 || fail "first start: the launch frame never went"
sleep 5; adb shell am force-stop "$PKG"
drawer() { adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell input swipe $((W / 2)) $((H * 85 / 100)) $((W / 2)) $((H * 15 / 100)) 200; sleep 2; }
# What is on screen: every label with its place, one a line.
labels() { adb shell rm -f /sdcard/ui.xml; adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; adb shell cat /sdcard/ui.xml 2> /dev/null | grep -o 'text="[^"]\+"[^>]*' | sed 's/^\(text="[^"]*"\).*\(bounds="[^"]*"\).*/\1 \2/'; }
place() { grep '^text="Postique"' | head -1 | sed 's/.*bounds=//' | grep -o '[0-9]*' | tr '\n' ' '; }
# Waits until two looks, 2 s apart, show the same drawer: apps still hide or add icons after the boot, and every icon behind moves one place
# (run 51664932573, API 30: Android Auto hid its icon between the look and the tap, and the tap opened Settings).
settled() {
  local i now was=none
  for ((i = 0; i < 8; i++)); do
    now=$(labels); [ "$now" = "$was" ] && break
    [ "$i" = 0 ] || echo "note: the drawer was still changing"
    was=$now; sleep 2
  done
  icon=$(place <<< "$now")
}
record() { # Half size: at full size the API 34 emulator's encoder stopped before the page came.
  adb shell screenrecord --time-limit 25 --size $((W / 2))x$((H / 2)) /sdcard/launch.mp4 &
  REC=$!
  sleep 2
}
# The activity the launcher started since the log was cleared, waited for at most 10 s.
opened() {
  local i c
  for ((i = 0; i < 20; i++)); do
    c=$(adb logcat -d | tr -d '\r' | grep -E 'START u0 .*category\.LAUNCHER' | grep -o 'cmp=[^ }]*' | head -1)
    [ -n "$c" ] && { echo "${c#cmp=}"; return; }
    sleep 0.5
  done
}
drawer; settled
adb exec-out screencap -p > "$OUT/drawer.png"
if [ -z "$icon" ]; then
  adb logcat -c; record
  echo "note: icon not found in the drawer, started with am start"; start
else
  # A tap that opened another app is the emulator's drawer, not Postique: told in the log and done again, 3 tries in all.
  for try in 1 2 3; do
    [ "$try" = 1 ] || { drawer; settled; adb exec-out screencap -p > "$OUT/drawer.png"; }
    record
    icon=$(labels | place) # again, right before the tap
    adb logcat -c
    app=
    if [ -n "$icon" ]; then
      read -r x1 y1 x2 y2 <<< "$icon"; adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
      app=$(opened)
    fi
    case $app in "$PKG"/*) echo "note: started by a tap on the icon at $icon(try $try)"; break ;; esac
    echo "note: WRONG APP: try $try of 3, the tap at '$icon' opened '${app:-nothing}', not Postique"
    adb exec-out screencap -p > "$OUT/wrong-app-$try.png"
    [ "$try" = 3 ] && fail "Postique never opened from the launcher"
    [ "$try" = 3 ] || { adb shell pkill -INT screenrecord; wait "$REC"; }
  done
fi
wait "$REC"
adb pull /sdcard/launch.mp4 "$OUT/launch.mp4" > /dev/null || fail "no recording"
adb exec-out screencap -p > "$OUT/after.png"
adb logcat -d > "$OUT/logcat.txt"
log
took_over "from the launcher"
log | grep -q 'mode play' || fail "cold start from the launcher: mode is not play"
[ "$API" -lt 34 ] || grep -q '\[postique\] home ready' "$OUT/logcat.txt" || fail "Home was not reached"

# ---- 2. the mark's place, held ----
shots() { # $1 = navigation
  local at
  for at in splash frame page; do
    adb shell settings put global pq_hold $at
    cold
    case $at in
      splash) wait_log "held at the system's launch screen" 20 || fail "$1: not held at the system's launch screen"; sleep 1 ;;
      frame) wait_log 'held at the launch frame: page painted' 20 || fail "$1: not held at the launch frame" ;;
      page) wait_log 'launch frame off: page painted' 20 || fail "$1: the page's first frame did not come" ;;
    esac
    sleep 1.5
    adb exec-out screencap -p > "$OUT/$1-$at.png"
    log | grep -q 'hold over' && fail "$1: the hold was over before the picture was taken"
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
python3 "$HERE/launch.py" "$OUT" "$API" || status=1

# ---- 3. mode ----
expect() { # $1 = mode, $2 = what
  local mode
  wait_log 'mode ' 30; wait_log 'launch frame off' 15
  mode=$(log | grep -o 'mode [a-z]*' | head -1) # the first page's; a reload asks again
  if [ "$mode" = "mode $1" ]; then echo "ok: $2: $1"; else fail "$2: mode is '$mode', not $1"; fi
  took_over "$2"
  log | sed 's/^/  /'
}
cold; expect play "plain cold start"; sleep 4
pid=$(adb shell pidof "$PKG" | tr -d '\r'); adb logcat -c
start -f 0x10008000 # NEW_TASK | CLEAR_TASK: the activity is destroyed and made again, the process lives
expect skip "activity made again in the same process"
[ "$pid" = "$(adb shell pidof "$PKG" | tr -d '\r')" ] || fail "that was meant to be the same process"
cold --es pq_id x; expect skip "notification tap"
exit $status
