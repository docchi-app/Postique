#!/usr/bin/env bash
# Emulator smoke test (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml).
# Passes when the app installs, launches, shows Home (the app logs "[postique] home ready"), and neither crashes nor hangs.
# Then presses the Android back button: from the editor it must land on Home with the app still in the foreground, and on Home
# it must send the app to the background (not close it). The app logs "[postique] screen home|editor|save" on every change.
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

# ---- Back button ----
back_status=0
screens() { adb logcat -d | grep -c "\[postique\] screen $1"; }
# Waits (up to $3 s) until the log has more than $2 "screen $1" lines. Prints nothing; returns 0 on success.
wait_screen() { for _ in $(seq 1 "$3"); do [ "$(screens "$1")" -gt "$2" ] && return 0; sleep 1; done; return 1; }
focus_is_app() { adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' | grep -q "$PKG"; }

size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}
homes=$(screens home); editors=$(screens editor); saves=$(screens save)

# Open a template: tap where the first cards are (a miss only changes the category chip, so try a few heights).
opened=0
for pct in 45 55 40 60 35 50; do
  adb shell input tap $((W / 4)) $((H * pct / 100))
  if wait_screen editor "$editors" 4; then opened=1; break; fi
done
adb exec-out screencap -p > "$OUT/editor.png"
if [ "$opened" != 1 ]; then
  echo "FAIL: back test could not open a template (no '[postique] screen editor' in logcat)"; back_status=1
else
  # Open the Save sheet from the header button (top right), if the tap lands; then back must close it first.
  adb shell input tap $((W * 88 / 100)) $((H * 8 / 100))
  if wait_screen save "$saves" 4; then
    adb exec-out screencap -p > "$OUT/save-sheet.png"
    editors=$(screens editor)
    adb shell input keyevent KEYCODE_BACK
    if wait_screen editor "$editors" 5 && focus_is_app; then echo "ok: back closed the Save sheet and stayed in the editor"
    else echo "FAIL: back from the Save sheet did not return to the editor in the app"; back_status=1; fi
  else
    echo "WARN: could not open the Save sheet by tapping (screen geometry); sheet back is covered by qa/back.mjs"
  fi
  # Back from the editor: Home, app still in the foreground.
  homes=$(screens home)
  adb shell input keyevent KEYCODE_BACK
  # A template's how-to guide opens by itself the first time and closes first on back (it is a panel), so allow a second press.
  if ! wait_screen home "$homes" 3; then adb shell input keyevent KEYCODE_BACK; fi
  if wait_screen home "$homes" 5 && focus_is_app && adb shell pidof "$PKG" >/dev/null; then echo "ok: back from the editor returned to Home, app in the foreground"
  else echo "FAIL: back from the editor did not land on Home in the foreground app"; back_status=1; fi
  adb exec-out screencap -p > "$OUT/after-back.png"
  # Back on Home: the app goes to the background, still running.
  adb shell input keyevent KEYCODE_BACK
  sleep 3
  if adb shell pidof "$PKG" >/dev/null && ! focus_is_app; then echo "ok: back on Home sent the app to the background"
  else echo "FAIL: back on Home did not minimize the app (still focused, or the process is gone)"; back_status=1; fi
  adb exec-out screencap -p > "$OUT/after-home-back.png"
fi
adb logcat -d > "$OUT/logcat.txt"

status=0
[ "$back_status" = 0 ] || status=1
if [ "$ready" != 1 ]; then echo "FAIL: Home did not render (no '[postique] home ready' in logcat)"; status=1; fi
if ! adb shell pidof "$PKG" >/dev/null; then echo "FAIL: app process is not running"; status=1; fi
# Only this app's crashes count (other system apps on the emulator image may crash too).
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then echo "FAIL: crash or ANR in logcat"; status=1; fi
# Not a failure (the emulator has no sound, fonts may be slow), but worth reading.
grep -E 'Capacitor/Console.*(Error|Uncaught)' "$OUT/logcat.txt" | head -20

[ "$status" = 0 ] && echo "PASS: app launched, Home rendered, no crash"
exit $status
