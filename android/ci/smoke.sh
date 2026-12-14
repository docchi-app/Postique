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
status=0
# Only the app's console lines are read (a full logcat dump every second would slow the emulator down further).
screens() { adb logcat -d -s Capacitor/Console:I | grep -c "\[postique\] screen $1"; }
# Waits up to $3 s for more than $2 "screen $1" log lines.
wait_screen() { for _ in $(seq 1 "$3"); do [ "$(screens "$1")" -gt "$2" ] && return 0; sleep 1; done; return 1; }
# Presses back and waits up to $2 s for the app to log "screen $1".
back_to() { local n; n=$(screens "$1"); adb shell input keyevent KEYCODE_BACK; wait_screen "$1" "$n" "$2"; }
# Prints "x y", the centre of the first UI node whose text, description or class is $1 (nothing if there is none).
find_node() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1 || return 0
  python3 - "$OUT/ui.xml" "$1" <<'PY'
import re, sys, xml.etree.ElementTree as ET
for n in ET.parse(sys.argv[1]).iter('node'):
    if sys.argv[2] in (n.get('text'), n.get('content-desc'), n.get('class')):
        b = list(map(int, re.findall(r'\d+', n.get('bounds'))))
        print((b[0] + b[2]) // 2, (b[1] + b[3]) // 2)
        break
PY
}
keyboard_up() { adb shell dumpsys input_method | grep -q 'mInputShown=true'; }
focus_is_app() { adb shell "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'" | grep -q "$PKG"; }

size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}
editors=$(screens editor); saves=$(screens save)

# Open a template: tap where the first cards are (a miss only changes the category chip, so try a few heights).
opened=0
for pct in 45 55 40 60 35 50; do
  adb shell input tap $((W / 4)) $((H * pct / 100))
  # The editor can be slow to appear on the emulator. Wait long enough that a late open is not tapped again (that would hit a photo slot).
  if wait_screen editor "$editors" 12; then opened=1; break; fi
done
sleep 2 # let the editor settle before the next tap
adb exec-out screencap -p > "$OUT/editor.png"
if [ "$opened" != 1 ]; then
  echo "FAIL: back test could not open a template (no '[postique] screen editor' in logcat)"; status=1
else
  # Open the Save sheet from the header button (top right), if the tap lands; then back must close it first.
  adb shell input tap $((W * 88 / 100)) $((H * 8 / 100))
  if wait_screen save "$saves" 4; then
    adb exec-out screencap -p > "$OUT/save-sheet.png"
    if back_to editor 20 && focus_is_app; then echo "ok: back closed the Save sheet and stayed in the editor"
    else echo "FAIL: back from the Save sheet did not return to the editor in the app"; status=1; fi
  else
    echo "WARN: could not open the Save sheet by tapping (screen geometry); sheet back is covered by qa/back.mjs"
  fi
  # On-screen keyboard: back must hide the keyboard only (Android's default), not leave the editor.
  adb shell input swipe $((W / 2)) $((H * 75 / 100)) $((W / 2)) $((H * 35 / 100)) 300; sleep 1
  pos=$(find_node Text); [ -n "$pos" ] && { adb shell input tap $pos; sleep 2; pos=$(find_node android.widget.EditText); }
  [ -n "$pos" ] && { adb shell input tap $pos; sleep 3; }
  if keyboard_up; then
    adb exec-out screencap -p > "$OUT/keyboard.png"
    homes=$(screens home)
    adb shell input keyevent KEYCODE_BACK; sleep 4
    if ! keyboard_up && focus_is_app && [ "$(screens home)" = "$homes" ]; then echo "ok: back hid the on-screen keyboard and stayed in the editor"
    else echo "FAIL: back with the keyboard open did not just hide the keyboard"; status=1; fi
  else
    echo "WARN: could not bring up the keyboard by tapping (screen geometry); keyboard back not checked"
  fi
  # Back from the editor: Home, app still in the foreground.
  # A template's how-to guide opens by itself the first time and closes first on back (it is a panel), so allow a second press.
  # The CI emulator is slow (a back press can take ten seconds to show), hence the long waits.
  if (back_to home 12 || back_to home 20) && focus_is_app && adb shell pidof "$PKG" >/dev/null; then echo "ok: back from the editor returned to Home, app in the foreground"
  else echo "FAIL: back from the editor did not land on Home in the foreground app"; status=1; fi
  adb exec-out screencap -p > "$OUT/after-back.png"
  # Back on Home: the app goes to the background, still running.
  adb shell input keyevent KEYCODE_BACK
  for _ in $(seq 1 15); do focus_is_app || break; sleep 1; done
  if adb shell pidof "$PKG" >/dev/null && ! focus_is_app; then echo "ok: back on Home sent the app to the background"
  else echo "FAIL: back on Home did not minimize the app (still focused, or the process is gone)"; status=1; fi
  adb exec-out screencap -p > "$OUT/after-home-back.png"
fi
adb logcat -d > "$OUT/logcat.txt"

if [ "$ready" != 1 ]; then echo "FAIL: Home did not render (no '[postique] home ready' in logcat)"; status=1; fi
if ! adb shell pidof "$PKG" >/dev/null; then echo "FAIL: app process is not running"; status=1; fi
# Only this app's crashes count (other system apps on the emulator image may crash too).
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then echo "FAIL: crash or ANR in logcat"; status=1; fi
# Not a failure (the emulator has no sound, fonts may be slow), but worth reading.
grep -E 'Capacitor/Console.*(Error|Uncaught)' "$OUT/logcat.txt" | head -20

[ "$status" = 0 ] && echo "PASS: app launched, Home rendered, no crash"
exit $status
